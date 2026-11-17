export type ExchangeIntent = { kind: "balances"; provider?: "coinbase" | "binance" } | { kind: "buy"; provider: "coinbase" | "binance"; asset: string; amount: string; quote: "USD" | "USDC" | "USDT" | "BRL" } | { kind: "clarify" };
// Only explicit exchange names enter the isolated flow. Existing Solana requests pass unchanged.
export function parseExchangeIntent(text: string): ExchangeIntent | null {
  const lower = text.toLowerCase();
  const mentions = /\b(coinbase|binance|corretoras?)\b/.test(lower);
  if (!mentions) return null;
  const provider = /\bcoinbase\b/.test(lower) ? "coinbase" : /\bbinance\b/.test(lower) ? "binance" : undefined;
  if (/\b(saque|sacar|saques|transferir|transfira|retirar|envie|enviar|venda|vender|troque|trocar)\b/.test(lower)) return { kind: "clarify" };
  if (/\b(saldo|saldos|carteira)\b/.test(lower) && !/\b(compre|comprar|compra|venda|vender|troque|trocar)\b/.test(lower)) return { kind: "balances", provider };
  if (!/\b(compre|comprar|compra)\b/.test(lower)) return null;
  const asset = text.match(/\b(?:compre|comprar|compra(?:r)?(?: de)?)\s+([A-Za-z0-9]{2,12})\b/i)?.[1]?.toUpperCase();
  const budget = text.match(/\b(?:com|por|usando)\s+(\d+(?:[.,]\d{1,8})?)\s*(USDC|USDT|USD|BRL)\b/i);
  if (!provider || !asset || !budget) return { kind: "clarify" };
  return { kind: "buy", provider, asset, amount: budget[1].replace(",", "."), quote: budget[2].toUpperCase() as "USD" | "USDC" | "USDT" | "BRL" };
}