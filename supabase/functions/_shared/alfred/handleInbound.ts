// Núcleo compartilhado de mensagens recebidas em canais externos
// (WhatsApp hoje, Telegram/SMS depois). Responsável por:
// - deduplicar mensagens reenviadas pelo provedor
// - transcrever áudio
// - manter memória de conversa por canal
// - chamar o Whaile com o snapshot real do usuário
// - transformar operações em link de confirmação (assinatura fora do canal)

import { buildServerSnapshot } from "./serverSnapshot.ts";
import type { InboundMessage, WhatsAppProvider } from "../whatsapp/provider.ts";
import { audioFormat } from "../audioFormat.ts";
import { transcribeAudioFile } from "../transcribeAudio.ts";

const APP_URL = Deno.env.get("SITE_URL") || "https://whaile.com.br";
const RATE_LIMIT_PER_MINUTE = 20;
const CONFIRMATION_LINK_PATTERN = /https?:\/\/[^\s]+\/confirmar\/[0-9a-f-]{36}(?:\?token=[^\s]+)?/gi;
// O modelo às vezes imita o formato da mensagem de confirmação (título, "confirme
// e assine", "o link vale por 15 minutos") sem emitir o JSON canônico. Nesse caso
// o texto sai sem link nenhum. Detectamos esse molde órfão para recriar a operação
// e, se ainda assim faltar, removemos o texto enganoso antes de enviar.
const LINK_BOILERPLATE_PATTERN =
  /(confirme e assine|o link vale por|link de confirma|assine com seguran|\/confirmar\/|\[link[^\]]*\])/i;
const LINK_BOILERPLATE_LINE =
  /^\s*(?:\*+)?\s*(?:confirme e assine.*|.*o link vale por.*|.*link de confirma.*|.*assine com seguran.*|\[link[^\]]*\]|https?:\/\/\S*\/confirmar\/\S*)\s*(?:\*+)?\s*$/i;

function stripOrphanLinkBoilerplate(text: string): string {
  return text
    .split("\n")
    .filter((line) => !LINK_BOILERPLATE_LINE.test(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export interface InboundProfile {
  user_id: string;
  wallet_address?: string | null;
  display_name?: string | null;
  username?: string | null;
  whatsapp_number?: string | null;
  whatsapp_messages_consent_at?: string | null;
  whatsapp_messages_opted_out_at?: string | null;
  preferred_language?: string | null;
}

// deno-lint-ignore no-explicit-any
type Admin = any;

export async function isDuplicate(admin: Admin, providerMessageId: string): Promise<boolean> {
  if (!providerMessageId) return false;
  const { data } = await admin
    .from("conversation_messages")
    .select("id")
    .eq("provider_message_id", providerMessageId)
    .maybeSingle();
  return Boolean(data);
}

export async function transcribeAudio(bytes: Uint8Array, mime: string): Promise<string> {
  const startedAt = Date.now();
  try {
    const format = audioFormat(mime);
    console.info("[handleInbound] transcription start", {
      mime: format.mime,
      extension: format.extension,
      bytes: bytes.byteLength,
    });
    const result = await transcribeAudioFile(
      new Blob([bytes as BlobPart], { type: format.mime }),
      `audio.${format.extension}`,
      format.mime,
    );
    console.info("[handleInbound] transcription response", {
      ok: result.ok,
      durationMs: Date.now() - startedAt,
    });
    if (!result.ok) {
      console.error("[handleInbound] transcrição falhou:", result.status, result.error);
      return "";
    }
    console.info("[handleInbound] transcription complete", {
      provider: result.provider,
      hasText: Boolean(result.text.trim()),
      durationMs: Date.now() - startedAt,
    });
    return result.text.trim();
  } catch (e) {
    console.error("[handleInbound] transcrição erro:", {
      errorType: e instanceof Error ? e.name : "UnknownError",
      durationMs: Date.now() - startedAt,
    });
    return "";
  }
}

async function getOrCreateSession(admin: Admin, userId: string, channel: string, wallet?: string | null) {
  const { data: existing } = await admin
    .from("conversation_sessions")
    .select("id, updated_at")
    .eq("user_id", userId)
    .eq("channel", channel)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Sessão "viva" por 12h; depois disso começamos uma nova conversa.
  if (existing && Date.now() - new Date(existing.updated_at).getTime() < 12 * 60 * 60 * 1000) {
    return existing.id as string;
  }

  const { data: created } = await admin
    .from("conversation_sessions")
    .insert({ user_id: userId, channel, wallet_address: wallet || null })
    .select("id")
    .single();

  return (created?.id as string) || null;
}

async function loadHistory(admin: Admin, sessionId: string, limit = 10) {
  const { data } = await admin
    .from("conversation_messages")
    .select("role, content, created_at, metadata")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(Math.max(2, Math.min(limit, 20)));

  return (data || [])
    .reverse()
    .map((m: any) => {
      const banker =
        m?.metadata?.banker && typeof m.metadata.banker === "object"
          ? m.metadata.banker
          : undefined;
      return {
        role: m.role === "assistant" ? "assistant" : "user",
        // Links são credenciais de uso único. Nunca entram novamente no contexto
        // do modelo, evitando que uma nova operação reutilize um link consumido.
        content: String(m.content || "").replace(CONFIRMATION_LINK_PATTERN, "[link de confirmação removido]"),
        ...(banker ? { bankerContext: banker } : {}),
      };
    });
}

async function isRateLimited(admin: Admin, sessionId: string): Promise<boolean> {
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await admin
    .from("conversation_messages")
    .select("id", { count: "exact", head: true })
    .eq("session_id", sessionId)
    .eq("role", "user")
    .gte("created_at", since);
  return (count || 0) >= RATE_LIMIT_PER_MINUTE;
}

async function saveMessage(
  admin: Admin,
  sessionId: string,
  role: "user" | "assistant",
  content: string,
  providerMessageId?: string,
  metadata?: Record<string, unknown>
): Promise<boolean> {
  try {
    const { error } = await admin.from("conversation_messages").insert({
      session_id: sessionId,
      role,
      content,
      provider_message_id: providerMessageId || null,
      metadata: metadata || null,
    });
    if (error) {
      if (error.code === "23505" && providerMessageId) {
        console.log("[handleInbound] mensagem já reservada:", providerMessageId);
      } else {
        console.error("[handleInbound] saveMessage erro:", error);
      }
      return false;
    }
    await admin
      .from("conversation_sessions")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", sessionId);
    return true;
  } catch (e) {
    console.error("[handleInbound] saveMessage erro:", e);
    return false;
  }
}

async function callAlfred(payload: Record<string, unknown>): Promise<string> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const key = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

  const res = await fetch(`${supabaseUrl}/functions/v1/alfred-chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      "x-internal-secret": Deno.env.get("INTERNAL_SECRET") ?? "",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok || !res.body) {
    console.error("[handleInbound] alfred-chat erro:", res.status);
    return "";
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.startsWith("data: ")) continue;
      const json = line.slice(6).trim();
      if (json === "[DONE]") continue;
      try {
        const parsed = JSON.parse(json);
        if (parsed.fullText) fullText = parsed.fullText;
      } catch { /* chunk parcial */ }
    }
  }

  return fullText;
}

const OPERATION_LABELS: Record<string, string> = {
  swap: "Troca de tokens",
  comprar: "Compra",
  vender: "Venda",
  enviar: "Envio de tokens",
  liquidez: "Depósito em liquidez",
  liquidez_resgate: "Resgate de liquidez",
  staking: "Staking de SOL",
  staking_resgate: "Resgate de staking",
  renda_real: "Investimento em renda real",
  renda_real_resgate: "Resgate de renda real",
  emprestar: "Empréstimo (depósito)",
  emprestar_resgate: "Resgate do empréstimo",
  pegar_emprestado: "Pegar emprestado",
  pagar_emprestimo: "Pagamento de empréstimo",
};

export function extractConfirmation(text: string): { json: any; clean: string } {
  if (!text.includes("confirmation_required")) return { json: null, clean: text };
  const match = text.match(/\{[\s\S]*"type"\s*:\s*"confirmation_required"[\s\S]*\}/);
  if (!match) return { json: null, clean: text };
  try {
    const parsed = JSON.parse(match[0]);
    const clean = text.replace(match[0], "").replace(/```json|```/g, "").trim();
    return { json: parsed, clean };
  } catch {
    return { json: null, clean: text.replace(match[0], "").trim() };
  }
}

export function extractPriceAlert(text: string): { json: any; clean: string } {
  if (!text.includes("price_alert")) return { json: null, clean: text };
  const match = text.match(/\{[\s\S]*"type"\s*:\s*"price_alert"[\s\S]*?\}/);
  if (!match) return { json: null, clean: text };
  try {
    const parsed = JSON.parse(match[0]);
    return { json: parsed, clean: text.replace(match[0], "").replace(/```json|```/g, "").trim() };
  } catch {
    return { json: null, clean: text.replace(match[0], "").trim() };
  }
}

async function createPriceAlert(admin: Admin, profile: InboundProfile, alert: any, channel: string): Promise<string> {
  const symbol = String(alert.token || alert.token_symbol || "").toUpperCase();
  const target = Number(alert.targetPrice ?? alert.target_price);
  const direction = String(alert.direction || "above").toLowerCase() === "below" ? "below" : "above";
  const currency = String(alert.currency || "BRL").toUpperCase() === "USD" ? "USD" : "BRL";

  if (!symbol || !Number.isFinite(target) || target <= 0) return "";

  const { error } = await admin.from("price_alerts").insert({
    user_id: profile.user_id,
    token_symbol: symbol,
    direction,
    target_price: target,
    currency,
    channel,
    status: "active",
  });

  if (error) {
    console.error("[handleInbound] price_alert erro:", error);
    return "";
  }

  const price = currency === "USD"
    ? `US$ ${target.toFixed(2)}`
    : target.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return `Alerta criado: te aviso aqui assim que ${symbol} ficar ${direction === "below" ? "abaixo" : "acima"} de ${price}.`;
}

// ---------- Novos blocos JSON do Whaile (QR, fundos, aportes recorrentes) ----------

export function extractTypedJson(text: string, type: string): { json: any; clean: string } {
  if (!text.includes(`"${type}"`)) return { json: null, clean: text };
  const match = text.match(new RegExp(`\\{[\\s\\S]*"type"\\s*:\\s*"${type}"[\\s\\S]*?\\}`));
  if (!match) return { json: null, clean: text };
  try {
    const parsed = JSON.parse(match[0]);
    return { json: parsed, clean: text.replace(match[0], "").replace(/```json|```/g, "").trim() };
  } catch {
    return { json: null, clean: text.replace(match[0], "").trim() };
  }
}

export function qrCodeUrl(address: string): string {
  const data = encodeURIComponent(`solana:${address}`);
  return `https://api.qrserver.com/v1/create-qr-code/?size=480x480&margin=16&data=${data}`;
}

export function withdrawUrl(token?: string): string {
  const params = new URLSearchParams({ action: "withdraw" });
  const t = String(token ?? "SOL").toUpperCase();
  params.set("token", t === "USDC" ? "USDC" : t === "USDT" ? "USDT" : "SOL");
  return `${APP_URL}/?${params.toString()}`;
}

export function addFundsUrl(amountBRL?: number, token?: string): string {
  const params = new URLSearchParams({ action: "add-funds" });
  if (amountBRL && Number.isFinite(amountBRL) && amountBRL > 0) params.set("amount", String(Math.round(amountBRL)));
  if (token) params.set("token", String(token).toUpperCase() === "USDC" ? "USDC" : "SOL");
  return `${APP_URL}/?${params.toString()}`;
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function computeNextRun(frequency: string, dayOfMonth?: number, dayOfWeek?: number): Date {
  // Horário de referência: 12:00 UTC (09:00 em São Paulo)
  const now = new Date();
  if (frequency === "weekly") {
    const target = Math.min(Math.max(Number(dayOfWeek ?? 1), 0), 6);
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12, 0, 0));
    let delta = (target - next.getUTCDay() + 7) % 7;
    if (delta === 0 && next.getTime() <= now.getTime()) delta = 7;
    next.setUTCDate(next.getUTCDate() + delta);
    return next;
  }
  const day = Math.min(Math.max(Number(dayOfMonth ?? 5), 1), 28);
  let next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), day, 12, 0, 0));
  if (next.getTime() <= now.getTime()) {
    next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, day, 12, 0, 0));
  }
  return next;
}

async function createScheduledInvestment(
  admin: Admin,
  profile: InboundProfile,
  payload: any,
  channel: string
): Promise<string> {
  const amount = Number(payload.amountBRL ?? payload.amount_brl);
  const frequency = String(payload.frequency || "monthly") === "weekly" ? "weekly" : "monthly";
  const operation = payload.operation || {};

  if (!Number.isFinite(amount) || amount <= 0) return "";
  if (!operation?.type || operation.type !== "confirmation_required") return "";

  const nextRun = computeNextRun(frequency, payload.dayOfMonth, payload.dayOfWeek);

  const { error } = await admin.from("scheduled_investments").insert({
    user_id: profile.user_id,
    wallet_address: profile.wallet_address || null,
    channel,
    product: String(operation.operation || "swap"),
    label: String(payload.label || operation.summary || "Aporte recorrente"),
    amount_brl: amount,
    frequency,
    day_of_month: frequency === "monthly" ? Math.min(Math.max(Number(payload.dayOfMonth ?? 5), 1), 28) : null,
    day_of_week: frequency === "weekly" ? Math.min(Math.max(Number(payload.dayOfWeek ?? 1), 0), 6) : null,
    operation_data: operation,
    next_run_at: nextRun.toISOString(),
    status: "active",
  });

  if (error) {
    console.error("[handleInbound] scheduled_investment erro:", error);
    return "";
  }

  const quando = frequency === "weekly"
    ? `toda semana`
    : `todo dia ${Math.min(Math.max(Number(payload.dayOfMonth ?? 5), 1), 28)}`;

  return [
    `Combinado: ${quando} eu te mando o link de ${brl(amount)} em ${payload.label || operation.summary || "seu investimento"}.`,
    `Primeiro em ${nextRun.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}. Você confirma e assina na hora — nada sai da carteira sem a sua assinatura.`,
    `Para parar, é só me dizer "cancela o aporte recorrente".`,
  ].join("\n");
}

async function cancelScheduledInvestments(admin: Admin, userId: string): Promise<number> {
  const { data } = await admin
    .from("scheduled_investments")
    .update({ status: "cancelled" })
    .eq("user_id", userId)
    .eq("status", "active")
    .select("id");
  return (data || []).length;
}

export function cleanForWhatsApp(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\*\*(.*?)\*\*/g, "*$1*")
    .replace(/#{1,6}\s/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1: $2")
    .replace(/([.!?\]])[ \t]+•[ \t]+/g, "$1\n\n• ")
    .replace(/\n[ \t]*•[ \t]+/g, "\n\n• ")
    .replace(/([^\n])\n(💬[ \t]*Em resumo)/g, "$1\n\n$2")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function createConfirmationLink(
  admin: Admin,
  profile: InboundProfile,
  confirmation: any
): Promise<{ url: string; label: string; summary: string } | null> {
  try {
    const operationType = String(confirmation.operation || "swap");
    const rawToken = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
    const confirmationTokenHash = await sha256Hex(rawToken);
    const { data: pendingOp, error } = await admin
      .from("pending_operations")
      .insert({
        wallet_address: profile.wallet_address || "",
        whatsapp_number: profile.whatsapp_number || "",
        user_id: profile.user_id,
        operation_type: operationType,
        // Preserve the complete canonical payload. Legacy links stored only
        // `details`, which lost the operation/summary needed by the executor.
        operation_data: confirmation,
        confirmation_token_hash: confirmationTokenHash,
        status: "pending",
        expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      })
      .select("id")
      .single();

    if (error || !pendingOp) {
      console.error("[handleInbound] pending_operation erro:", error);
      return null;
    }

    // Só envie um link depois de confirmar que o par id + hash acabou de ser
    // persistido. Isso impede links órfãos em caso de falha ou resposta anômala.
    const { data: persisted, error: verifyError } = await admin
      .from("pending_operations")
      .select("id")
      .eq("id", pendingOp.id)
      .eq("confirmation_token_hash", confirmationTokenHash)
      .eq("status", "pending")
      .maybeSingle();

    if (verifyError || !persisted) {
      console.error("[handleInbound] pending_operation não persistida:", verifyError, pendingOp.id);
      return null;
    }

    await admin.from("audit_log").insert({
      user_id: profile.user_id,
      event_type: "external_channel_operation_created",
      severity: "info",
      source: "whatsapp",
      metadata: { operation_type: operationType, pending_operation_id: pendingOp.id },
    }).then(() => {}, () => {});

    return {
      url: `${APP_URL}/confirmar/${pendingOp.id}?token=${encodeURIComponent(rawToken)}`,
      label: OPERATION_LABELS[operationType] || "Operação",
      summary: String(confirmation.summary || ""),
    };
  } catch (e) {
    console.error("[handleInbound] createConfirmationLink erro:", e);
    return null;
  }
}

export async function handleInbound(params: {
  admin: Admin;
  provider: WhatsAppProvider;
  inbound: InboundMessage;
  profile: InboundProfile;
  channel?: string;
}): Promise<void> {
  const { admin, provider, inbound, profile } = params;
  const channel = params.channel || "whatsapp";

  // A carteira (RPC/preços) é o passo mais lento: começa já, em paralelo
  // com sessão, limite, áudio e histórico.
  const snapshotPromise = buildServerSnapshot(admin, profile.wallet_address).catch((e: unknown) => {
    console.error("[handleInbound] snapshot erro:", e);
    return undefined;
  });

  const sessionId = await getOrCreateSession(admin, profile.user_id, channel, profile.wallet_address);
  if (!sessionId) {
    await provider.sendText(inbound.phone, "Tive um problema por aqui. Pode repetir em instantes?");
    return;
  }

  if (await isRateLimited(admin, sessionId)) {
    console.warn("[handleInbound] rate limit:", profile.user_id);
    return;
  }

  // Texto: direto ou transcrito do áudio
  let userText = inbound.text?.trim() || "";
  let viaAudio = false;

  if (!userText && inbound.audio) {
    const downloadStartedAt = Date.now();
    console.info('[handleInbound] audio download start');
    const media = await provider.downloadMedia(inbound.audio.ref);
    console.info('[handleInbound] audio download complete', { success: Boolean(media), bytes: media?.bytes.byteLength || 0, mime: media ? audioFormat(media.mime).mime : null, durationMs: Date.now() - downloadStartedAt });
    if (media) {
      userText = await transcribeAudio(media.bytes, media.mime || "audio/ogg");
      viaAudio = true;
    }
    if (!userText) {
      await provider.sendText(
        inbound.phone,
        "Não consegui entender o áudio. Pode mandar de novo ou escrever?"
      );
      return;
    }
  }

  if (!userText) return;

  // Opt-out de avisos proativos: "parar" (e sinônimos curtos)
  const normalizedStop = userText
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase();
  if (
    /^(parar|pare|stop|cancelar avisos|cancela avisos|desligar avisos|nao quero mais avisos|stop alerts|unsubscribe|opt out|opt-out)$/.test(
      normalizedStop,
    )
  ) {
    await admin
      .from("profiles")
      .update({ whatsapp_messages_opted_out_at: new Date().toISOString() })
      .eq("user_id", profile.user_id);
    const stopLang = profile.preferred_language === "en" ? "en" : "pt";
    await provider.sendText(
      inbound.phone,
      stopLang === "en"
        ? "Done — I stopped proactive whaile alerts on this WhatsApp. Replies when you message still work. To turn alerts back on, authorize in Settings or by accepting the Terms."
        : "Pronto — parei os avisos proativos da whaile neste WhatsApp. Operações e respostas quando você escrever continuam normais. Se quiser de novo, autorize nas Configurações ou no aceite dos Termos.",
    );
    return;
  }

  const reserved = await saveMessage(admin, sessionId, "user", userText, inbound.providerMessageId, {
    channel,
    via: viaAudio ? "audio" : "text",
  });
  // A constraint única de provider_message_id transforma a gravação acima em
  // uma reserva atômica. Só uma entrega do webhook pode criar a operação/link.
  if (!reserved) return;

  const t0 = Date.now();
  // WhatsApp/Telegram: histórico curto — o modelo só responde depois do SSE
  // completo, e respostas longas do passado incham o prompt.
  const historyLimit = channel === "whatsapp" || channel === "telegram" ? 6 : 10;
  const [history, snapshot] = await Promise.all([loadHistory(admin, sessionId, historyLimit), snapshotPromise]);
  console.log("[handleInbound] contexto pronto em", Date.now() - t0, "ms");

  const preferredLanguage = profile.preferred_language === "en" ? "en" : "pt";
  const histForAlfred = history.slice(0, -1);
  const recentBankerAlerts = histForAlfred
    .map((m: { bankerContext?: Record<string, unknown> }) => m.bankerContext)
    .filter((b): b is Record<string, unknown> => !!b && typeof b === "object" && typeof b.alertId === "string")
    .slice(-5);
  const activeBankerAlert = recentBankerAlerts.length === 1 ? recentBankerAlerts[0] : undefined;
  let reply = await callAlfred({
    message: userText,
    walletAddress: profile.wallet_address || undefined,
    userId: profile.user_id,
    channel,
    preferredLanguage,
    conversationHistory: histForAlfred,
    userAssets: snapshot,
    userProfile: {
      userName: profile.display_name || profile.username || "Usuário",
      userLevel: "iniciante",
    },
    activeBankerAlert,
    recentBankerAlerts,
  });

  if (!reply) {
    await provider.sendText(
      inbound.phone,
      preferredLanguage === "en"
        ? "I'm having trouble fetching your data right now. Please try again in a moment."
        : "Estou com dificuldade de acessar os dados agora. Tenta de novo em alguns instantes."
    );
    return;
  }

  let { json: alertJson, clean: withoutAlert } = extractPriceAlert(reply);
  let { json: confirmation, clean } = extractConfirmation(withoutAlert);

  // Recuperação defensiva: versões anteriores deixavam links de uso único no
  // histórico. Se o modelo tentar repetir um deles sem gerar o JSON canônico,
  // refazemos somente a interpretação do pedido atual e criamos uma operação nova.
  if (!confirmation && LINK_BOILERPLATE_PATTERN.test(reply)) {
    console.warn("[handleInbound] molde de link sem operação; recriando", { userId: profile.user_id, channel });
    const retryReply = await callAlfred({
      message: [
        `Pedido atual do usuário: ${userText}`,
        "A resposta anterior imitou o formato do link de confirmação sem criar a operação e foi descartada.",
        "Interprete novamente apenas este pedido e, se for uma operação, retorne somente o JSON confirmation_required canônico, sem URL e sem repetir o texto do link.",
      ].join("\n"),
      walletAddress: profile.wallet_address || undefined,
      userId: profile.user_id,
      channel,
      preferredLanguage,
      conversationHistory: [],
      userAssets: snapshot,
      userProfile: {
        userName: profile.display_name || profile.username || "Usuário",
        userLevel: "iniciante",
      },
    });
    if (retryReply) {
      reply = retryReply;
      ({ json: alertJson, clean: withoutAlert } = extractPriceAlert(reply));
      ({ json: confirmation, clean } = extractConfirmation(withoutAlert));
    }
  }

  // O modelo nunca é uma fonte válida de links de confirmação. Apenas o link
  // recém-criado e verificado abaixo pode sair para o usuário.
  let outbound = cleanForWhatsApp(clean.replace(CONFIRMATION_LINK_PATTERN, ""));

  if (alertJson) {
    const confirmText = await createPriceAlert(admin, profile, alertJson, channel);
    outbound = confirmText ? `${outbound}\n\n${confirmText}`.trim() : outbound;
  }

  // Receber cripto: endereço + QR code
  let qrImage: string | null = null;
  {
    const { json, clean: rest } = extractTypedJson(outbound, "receive_address");
    if (json) {
      outbound = rest;
      if (profile.wallet_address) {
        qrImage = qrCodeUrl(profile.wallet_address);
        outbound = [
          outbound,
          "",
          "*Seu endereço na rede Solana*",
          profile.wallet_address,
          "",
          "Envie só tokens da rede Solana para este endereço. Segue o QR code abaixo.",
        ].filter((l) => l !== "").join("\n");
      } else {
        outbound = `${outbound}\n\nVocê ainda não tem carteira Whaile ativa. Me diga "quero criar minha conta" que eu te ajudo.`.trim();
      }
    }
  }

  // Adicionar fundos (onramp)
  {
    const { json, clean: rest } = extractTypedJson(outbound, "add_funds");
    if (json) {
      const url = addFundsUrl(Number(json.amountBRL ?? json.amount_brl), json.token);
      outbound = [
        rest,
        "",
        "*Adicionar fundos*",
        json.amountBRL ? `Valor sugerido: ${brl(Number(json.amountBRL))}` : "",
        "Você conclui o pagamento na Whaile, com Pix ou cartão:",
        url,
      ].filter((l) => l !== "").join("\n");
    }
  }

  // Sacar em reais (offramp)
  {
    const { json, clean: rest } = extractTypedJson(outbound, "withdraw_funds");
    if (json) {
      const url = withdrawUrl(json.token);
      outbound = [
        rest,
        "",
        "*Sacar em reais*",
        "Você conclui a venda e informa a conta de recebimento na Whaile:",
        url,
      ].filter((l) => l !== "").join("\n");
    }
  }

  // Cancelar aportes recorrentes
  {
    const { json, clean: rest } = extractTypedJson(outbound, "cancel_scheduled_investment");
    if (json) {
      const count = await cancelScheduledInvestments(admin, profile.user_id);
      outbound = `${rest}\n\n${count > 0 ? `Pronto, cancelei ${count === 1 ? "seu aporte recorrente" : `seus ${count} aportes recorrentes`}.` : "Você não tem nenhum aporte recorrente ativo no momento."}`.trim();
    }
  }

  // Monitor de mercado (quedas/altas fortes) pedido em linguagem natural
  {
    const { json, clean: rest } = extractTypedJson(outbound, "market_monitor");
    if (json) {
      const enabled = json.enabled !== false;
      const raw = Number(json.threshold);
      const threshold = Number.isFinite(raw) ? Math.min(Math.max(raw, 3), 20) : 5;
      const { error } = await admin.from("alfred_preferences").upsert(
        { user_id: profile.user_id, market_alerts_enabled: enabled, market_alerts_threshold: threshold, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
      outbound = error
        ? `${rest}\n\nNão consegui ajustar o monitor agora. Tente de novo em instantes.`.trim()
        : `${rest}\n\n${enabled ? `Monitor ligado: aviso quando BTC, ETH ou SOL se moverem ${threshold}% ou mais, com contexto do seu aporte recorrente e link para revisar na whaile.` : "Monitor de mercado desligado."}`.trim();
    }
  }

  // Aportes recorrentes
  {
    const { json, clean: rest } = extractTypedJson(outbound, "schedule_investment");
    if (json) {
      const confirmText = await createScheduledInvestment(admin, profile, json, channel);
      outbound = confirmText
        ? `${rest}\n\n${confirmText}`.trim()
        : `${rest}\n\nNão consegui agendar esse aporte agora. Pode repetir o valor e o dia?`.trim();
    }
  }




  if (confirmation) {
    // O corpo vindo do modelo nunca deve conter o molde do link: só o bloco
    // abaixo, com a URL recém-criada e verificada, pode falar de confirmação.
    outbound = stripOrphanLinkBoilerplate(outbound);
    const link = await createConfirmationLink(admin, profile, confirmation);
    if (link) {
      const summary = link.summary || confirmation.summary || "";
      outbound = [
        outbound,
        "",
        `*${link.label}*`,
        summary ? summary : "",
        "",
        "Confirme e assine com segurança na Whaile:",
        link.url,
        "",
        "O link vale por 15 minutos e só pode ser usado uma vez.",
      ]
        .filter((l) => l !== "")
        .join("\n");
    } else {
      outbound += "\n\nNão consegui gerar o link de confirmação agora. Pode tentar de novo?";
    }
  } else if (LINK_BOILERPLATE_PATTERN.test(outbound)) {
    // Rede de segurança: se mesmo após a nova tentativa o texto ainda prometer um
    // link que não existe, removemos a promessa em vez de enviar uma mensagem
    // truncada e pedimos a confirmação do pedido.
    console.warn("[handleInbound] molde de link órfão removido", { userId: profile.user_id, channel });
    outbound = stripOrphanLinkBoilerplate(outbound);
    outbound = `${outbound}\n\nPara eu gerar o link de assinatura, me confirma a operação: o que você quer fazer e o valor.`.trim();
  }

  if (viaAudio) {
    outbound = `Entendi: "${userText}"\n\n${outbound}`;
  }

  await saveMessage(admin, sessionId, "assistant", outbound, undefined, { channel });
  await provider.sendText(inbound.phone, outbound);
  if (qrImage) {
    await provider.sendImage(inbound.phone, qrImage, "Escaneie para enviar cripto para a sua carteira Whaile.");
  }
}
