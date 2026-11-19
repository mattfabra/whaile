/**
 * Player de PCM em streaming.
 *
 * O TTS do gateway devolve PCM cru (24kHz, 16-bit, mono) em chunks via SSE.
 * Em vez de esperar o arquivo inteiro e tocar um <audio> por trecho (o que
 * gerava micro-pausas entre as frases), aqui cada chunk vira um AudioBuffer
 * agendado no mesmo playhead de um único AudioContext — o resultado é uma
 * fala contínua que começa a tocar no primeiro chunk.
 */
let sharedCtx: AudioContext | null = null;
export function closeVoiceAudioContext(): void {
  const ctx = sharedCtx;
  sharedCtx = null;
  if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
}

/**
 * Um único AudioContext para toda a sessão, destravado no clique do usuário.
 * Criar um contexto novo fora de um gesto (ex.: no meio da conversa, dentro de
 * um iframe) faz o navegador entregá-lo suspenso — o áudio é agendado, o estado
 * vira "falando", mas nada sai no alto-falante.
 */
export function getVoiceAudioContext(sampleRate = 24000): AudioContext {
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new AudioContext({ sampleRate });
  }
  return sharedCtx;
}

/** Chame dentro de um handler de clique/toque antes de qualquer reprodução. */
export async function unlockVoiceAudio(sampleRate = 24000): Promise<void> {
  const ctx = getVoiceAudioContext(sampleRate);
  if (ctx.state === "suspended") await ctx.resume().catch(() => {});
  try {
    // Um buffer silencioso garante que o dispositivo de saída realmente inicie.
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => { source.disconnect(); source.buffer = null; };
    source.start(0);
  } catch {
    /* noop */
  }
}

/** Amostras abaixo disso são consideradas silêncio nas emendas entre blocos. */
const SILENCE_THRESHOLD = 0.004;

export class PcmStreamPlayer {
  private ctx: AudioContext;
  private playhead = 0;
  private pending = new Uint8Array(0);
  private sources = new Set<AudioBufferSourceNode>();
  private stopped = false;

  /** Corta o silêncio inicial do bloco atual (emenda entre frases). */
  private trimLeading = true;
  /** Segura o final do bloco para poder aparar o silêncio de fecho. */
  private tail: Float32Array | null = null;
  private holdSamples: number;

  constructor(private sampleRate = 24000) {
    this.ctx = getVoiceAudioContext(sampleRate);
    this.holdSamples = Math.floor(sampleRate * 0.25);
  }

  async resume(): Promise<void> {
    if (this.ctx.state === "suspended") {
      await this.ctx.resume().catch(() => {});
    }
    if (this.ctx.state !== "running") {
      console.warn("[voice] AudioContext não está rodando:", this.ctx.state);
    }
  }

  /** Instante (em segundos do contexto) em que o áudio já agendado termina. */
  get endsAt(): number {
    return Math.max(this.playhead, this.ctx.currentTime);
  }

  /** Tempo restante de áudio agendado, em milissegundos. */
  get remainingMs(): number {
    return Math.max(0, (this.playhead - this.ctx.currentTime) * 1000);
  }

  get isStopped(): boolean {
    return this.stopped;
  }

  /** Marca o início de um novo bloco de fala (uma requisição de TTS). */
  beginBlock(): void {
    this.trimLeading = true;
    this.pending = new Uint8Array(0);
  }

  /** Fecha o bloco atual, aparando o silêncio final antes de agendá-lo. */
  endBlock(): void {
    const tail = this.tail;
    this.tail = null;
    if (!tail || this.stopped) return;
    let end = tail.length;
    while (end > 0 && Math.abs(tail[end - 1]) < SILENCE_THRESHOLD) end--;
    // Deixa ~30ms de respiro para o corte não soar abrupto.
    end = Math.min(tail.length, end + Math.floor(this.sampleRate * 0.03));
    if (end > 0) this.schedule(tail.subarray(0, end));
  }

  private schedule(floats: Float32Array): void {
    if (this.stopped || floats.length === 0) return;
    const buffer = this.ctx.createBuffer(1, floats.length, this.sampleRate);
    buffer.copyToChannel(floats instanceof Float32Array ? floats.slice() : floats, 0);

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);

    if (this.playhead === 0) {
      // Um pequeno avanço evita que os primeiros milissegundos sejam cortados
      // enquanto o dispositivo de saída ainda está iniciando.
      this.playhead = this.ctx.currentTime + 0.06;
    } else {
      this.playhead = Math.max(this.playhead, this.ctx.currentTime);
    }

    source.start(this.playhead);
    this.playhead += buffer.duration;

    this.sources.add(source);
    source.onended = () => { this.sources.delete(source); source.disconnect(); source.buffer = null; source.onended = null; };
  }

  push(incoming: Uint8Array): void {
    if (this.stopped || incoming.length === 0) return;

    const bytes = new Uint8Array(this.pending.length + incoming.length);
    bytes.set(this.pending);
    bytes.set(incoming, this.pending.length);

    // PCM 16-bit: só podemos consumir um número par de bytes.
    const usable = bytes.length - (bytes.length % 2);
    this.pending = bytes.slice(usable);
    if (usable === 0) return;

    const samples = new Int16Array(bytes.buffer.slice(0, usable));
    let floats = new Float32Array(samples.length);
    for (let i = 0; i < samples.length; i++) floats[i] = samples[i] / 32768;

    // Emenda entre frases: descarta o silêncio de abertura do bloco.
    if (this.trimLeading) {
      let start = 0;
      while (start < floats.length && Math.abs(floats[start]) < SILENCE_THRESHOLD) start++;
      if (start >= floats.length) return; // bloco ainda todo em silêncio
      this.trimLeading = false;
      floats = floats.slice(Math.max(0, start - Math.floor(this.sampleRate * 0.01)));
    }

    // Mantém uma cauda em espera para poder aparar o silêncio final do bloco.
    const prev = this.tail;
    const merged = new Float32Array((prev?.length ?? 0) + floats.length);
    if (prev) merged.set(prev);
    merged.set(floats, prev?.length ?? 0);

    if (merged.length <= this.holdSamples) {
      this.tail = merged;
      return;
    }
    const cut = merged.length - this.holdSamples;
    this.schedule(merged.subarray(0, cut));
    this.tail = merged.slice(cut);
  }


  /** Espera todo o áudio já agendado terminar de tocar. */
  async waitUntilDrained(): Promise<void> {
    while (!this.stopped && this.remainingMs > 20) {
      await new Promise((r) => setTimeout(r, Math.min(200, this.remainingMs)));
    }
  }

  /** Corta a fala imediatamente (usado no barge-in). */
  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const source of this.sources) {
      try {
        source.onended = null;
        source.stop();
        source.disconnect();
        source.buffer = null;
      } catch {
        /* noop */
      }
    }
    this.sources.clear();
    this.pending = new Uint8Array(0);
    this.tail = null;

    // O contexto é compartilhado e destravado no gesto do usuário — mantê-lo
    // vivo é o que garante que o próximo turno volte a tocar.

  }
}

/**
 * Lê o stream SSE do endpoint de TTS e empurra cada chunk de áudio no player.
 * Resolve quando o servidor termina de enviar o áudio.
 */
export async function pipeSseSpeech(
  response: Response,
  player: PcmStreamPlayer,
  shouldAbort: () => boolean
): Promise<number> {
  const body = response.body;
  if (!body) return 0;

  player.beginBlock();
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let audioChunks = 0;


  const consumeEvent = (event: string) => {
    for (const line of event.split("\n")) {
      if (!line.startsWith("data:")) continue;
      const raw = line.slice(5).trim();
      if (!raw || raw === "[DONE]") continue;
      let payload: { type?: string; audio?: string };
      try {
        payload = JSON.parse(raw);
      } catch {
        continue;
      }
      if (payload.type !== "speech.audio.delta" || !payload.audio) continue;
      const binary = atob(payload.audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      player.push(bytes);
      audioChunks += 1;
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (shouldAbort()) {
        await reader.cancel().catch(() => {});
        return audioChunks;
      }

      // SSE permite CRLF. Normalizar é essencial: dividir apenas por "\n\n"
      // fazia o navegador acumular o stream inteiro sem reconhecer eventos.
      buffer += value.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      const events = buffer.split("\n\n");
      buffer = events.pop() ?? "";
      for (const event of events) consumeEvent(event);
    }
    if (buffer.trim()) consumeEvent(buffer);
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock?.();
    player.endBlock();
  }
  return audioChunks;
}

