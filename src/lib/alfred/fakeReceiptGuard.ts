/**
 * The Whaile chat model must never claim an operation was executed by text.
 * Real execution only happens after the confirmation modal and an on-chain
 * signature (Privy or external wallet); genuine receipts are produced by the
 * executor, never by the model's streamed answer.
 */
const RECEIPT_PATTERNS: RegExp[] = [
  /\b(swap|troca|compra|venda|opera[cç][aã]o|transa[cç][aã]o|dep[oó]sito|resgate|investimento|aplica[cç][aã]o)\s+(foi\s+)?(confirmad[oa]|realizad[oa]|conclu[ií]d[oa]|executad[oa]|efetuad[oa]|feit[oa])\b/i,
  /\b(j[aá]\s+)?(aparece|est[aá]|caiu|chegou)\s+(na|em)\s+sua\s+carteira\b/i,
  /\b(executei|realizei|conclu[ií]|efetuei|fiz)\s+(o|a|sua|seu)\s+(swap|troca|compra|venda|opera[cç][aã]o|dep[oó]sito|resgate)\b/i,
  /\bcomprovante\s+digital\b/i,
];

export function looksLikeFakeReceipt(text: string): boolean {
  if (!text) return false;
  return RECEIPT_PATTERNS.some((re) => re.test(text));
}

export const FAKE_RECEIPT_REPLACEMENT =
  "Nenhuma operação foi executada. Uma troca só acontece depois que a janela de confirmação abre e você assina na sua carteira. Peça a operação de novo que eu preparo a confirmação para você assinar.";
