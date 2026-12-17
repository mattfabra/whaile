// Escolhe o modelo Claude por mensagem. Operações e respostas diretas ficam
// no Haiku (latência); análises profundas de longo prazo vão para o Sonnet.
// WhatsApp/Telegram sempre usam Haiku: o canal só envia depois do SSE completo.
export const FAST_MODEL = "claude-haiku-5-5";
export const DEEP_MODEL = "claude-sonnet-5-5";

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Verbos de operação (PT+EN): sempre Haiku, mesmo se aparecerem palavras de análise.
const OPERATION = /\b(swap|troca[r]?|trocar|converter|comprar\s+\d|vender\s+\d|buy\s+\d|sell\s+\d|stak|staking|unstake|emprest|lending|lend|borrow|liquidez|liquidity|sacar|saque|withdraw|resgat|redeem|deposit|aportar\s+\d|transfer|enviar|send|mandar\s+\d)/;

const DEEP = [
  /longo prazo/, /long term/, /vale a pena/, /worth (it|buying)/, /comprar agora ou esperar/, /buy now or wait/, /agora ou esperar/,
  /futuro d[oa]s?\b/, /visao dos analistas/, /o que esperar d/, /what to expect/, /perspectiva/, /outlook/,
  /\bvs\.?\b/, /\bversus\b/, /qual (e )?melhor para o ciclo/, /best for (the )?cycle/, /\bciclo\b/,
  /\btese\b/, /\bthesis\b/, /cenario macro/, /macroeconom/, /analise (d[oa]|aprofundada|fundamentalista)/, /deep analysis/, /fundamental analysis/,
];

export function isMessagingChannel(channel?: string | null): boolean {
  return channel === "whatsapp" || channel === "telegram";
}

export function isDeepAnalysis(message: string): boolean {
  const q = norm(message || "");
  if (!q.trim()) return false;
  if (OPERATION.test(q)) return false;
  return DEEP.some((r) => r.test(q));
}

export function pickClaudeModel(
  message: string,
  voiceMode?: boolean,
  channel?: string | null,
): string {
  if (voiceMode) return FAST_MODEL;
  if (isMessagingChannel(channel)) return FAST_MODEL;
  return isDeepAnalysis(message) ? DEEP_MODEL : FAST_MODEL;
}

const BALANCE = /\b(saldo|meu portfolio|minha carteira|meus ativos|quanto (eu )?tenho|minhas posic|my (portfolio|wallet|balance|holdings)|how much (do )?i have|what do i (hold|own))/;

// Comandos operacionais e consultas de saldo respondem direto, sem busca web.
export function isDirectCommand(message: string): boolean {
  const q = norm(message || "");
  return OPERATION.test(q) || BALANCE.test(q);
}

export type ClaudeEffort = "low" | "medium" | "high";

// Esforço de raciocínio por rota: baixo em rotinas, voz e WhatsApp/Telegram
// (latência), médio nas demais respostas do Haiku e alto na análise profunda.
export function pickClaudeEffort(
  model: string,
  opts?: { voiceMode?: boolean; channel?: string | null; routine?: boolean },
): ClaudeEffort {
  if (model === DEEP_MODEL) return "high";
  if (opts?.voiceMode || isMessagingChannel(opts?.channel) || opts?.routine) return "low";
  return "medium";
}

// O raciocínio entra no limite de saída e o mesmo texto ocupa ~30% mais tokens
// nos modelos 5.5; os tetos deixam folga para a resposta não ser cortada.
export function pickMaxTokens(model: string, channel?: string | null): number {
  if (isMessagingChannel(channel)) return 1600;
  return model === DEEP_MODEL ? 16000 : 8000;
}
