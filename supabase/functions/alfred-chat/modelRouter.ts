// Escolhe o modelo Claude por mensagem. Operações e respostas diretas ficam
// no Haiku (latência); análises profundas de longo prazo vão para o Sonnet.
// WhatsApp/Telegram sempre usam Haiku: o canal só envia depois do SSE completo.
export const FAST_MODEL = "claude-haiku-4-5";
export const DEEP_MODEL = "claude-sonnet-4-5";

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Verbos de operação: sempre Haiku, mesmo se aparecerem palavras de análise.
const OPERATION = /\b(swap|troca[r]?|trocar|converter|comprar\s+\d|vender\s+\d|stak|staking|emprest|lending|liquidez|sacar|saque|resgat|deposit|aportar\s+\d|transfer|enviar|mandar\s+\d)/;

const DEEP = [
  /longo prazo/, /vale a pena/, /comprar agora ou esperar/, /agora ou esperar/,
  /futuro d[oa]s?\b/, /visao dos analistas/, /o que esperar d/, /perspectiva/,
  /\bvs\.?\b/, /\bversus\b/, /qual (e )?melhor para o ciclo/, /\bciclo\b/,
  /\btese\b/, /cenario macro/, /macroeconom/, /analise (d[oa]|aprofundada|fundamentalista)/,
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

const BALANCE = /\b(saldo|meu portfolio|minha carteira|meus ativos|quanto (eu )?tenho|minhas posic)/;

// Comandos operacionais e consultas de saldo respondem direto, sem busca web.
export function isDirectCommand(message: string): boolean {
  const q = norm(message || "");
  return OPERATION.test(q) || BALANCE.test(q);
}
