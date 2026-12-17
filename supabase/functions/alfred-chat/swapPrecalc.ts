// Cálculo determinístico de swap com valor em reais.
// O modelo NÃO faz conta: o servidor busca preço e quote reais da Jupiter
// no momento da mensagem e entrega os números prontos para o prompt.

const MINTS: Record<string, { mint: string; decimals: number }> = {
  SOL: { mint: "So11111111111111111111111111111111111111112", decimals: 9 },
  BTC: { mint: "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh", decimals: 8 },
  CBBTC: { mint: "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij", decimals: 8 },
  ETH: { mint: "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs", decimals: 8 },
  USDT: { mint: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", decimals: 6 },
  USDC: { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals: 6 },
  BONK: { mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", decimals: 5 },
  JUP: { mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", decimals: 6 },
  // Moedas curadas do swap (espelham src/config/swapTokenCatalog.ts)
  XRP: { mint: "6UpQcMAb5xMzxc7ZfPaVMgx3KqsvKZdT5U718BzD5We2", decimals: 6 },
  ONDO: { mint: "ondohH8Vssxiqcy5u6Efi4AYN17KZrzQtv2a91dnrgW", decimals: 8 },
  LINK: { mint: "LinkhB3afbBKb2EQQu7s7umdZceV3wcvAUJhQAfQ23L", decimals: 9 },
  AVAX: { mint: "KgV1GvrHQmRBY8sHQQeUKwTm2r2h8t4C8qt12Cw1HVE", decimals: 8 },
  AAVE: { mint: "AavE1kKKnesPw4MuRJmJ9jZs9QzEE8CPxQ3ViczUDfc1", decimals: 8 },
  UNI: { mint: "uniHfuPhEQSrtpzXpJZDCSq53yaejKKpNhFUiKoHKHV", decimals: 8 },
  TRX: { mint: "GbbesPbaYh5uiAZSYNXTc7w9jty1rpg3P9L4JeN4LkKc", decimals: 6 },
  SUI: { mint: "suifhC9gU1VbJAPYPTBkHJyyyStKGLLYPVDTmPoqbvA", decimals: 8 },
  ENA: { mint: "72QvBVwpxqmheEPfaCwWSWqEFsUy3rhWt6JhQBMNTwD1", decimals: 9 },
  RENDER: { mint: "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof", decimals: 8 },
  XMR: { mint: "WXMRyRZhsa19ety5erZhHg4N3xj3EVN92u94422teJp", decimals: 12 },
  HYPE: { mint: "98sMhvDwXj1RQi5c5Mndm3vPe9cBqPrbLaufMXFNMh5g", decimals: 9 },
  ZEC: { mint: "A7bdiYdS5GjqGFtxf17ppRHtDKPkkRqbKtR27dxvQXaS", decimals: 8 },
  WNEAR: { mint: "3ZLekZYq2qkZiSpnSvabjit34tUkjSwD1JFuW9as9wBG", decimals: 9 },
  TTWOX: { mint: "XssvmC28hqLgtT5kf8R8eAv3mejy4XftJ6MXB8QywTa", decimals: 8 },
};

const ALIASES: Record<string, string> = {
  BTC: "BTC", BITCOIN: "BTC", WBTC: "BTC", BIT: "BTC",
  CBBTC: "CBBTC",
  ETH: "ETH", ETHEREUM: "ETH", WETH: "ETH", ETHER: "ETH",
  SOL: "SOL", SOLANA: "SOL",
  USDT: "USDT", TETHER: "USDT",
  USDC: "USDC",
  BONK: "BONK", JUP: "JUP", JUPITER: "JUP",
  XRP: "XRP", RIPPLE: "XRP", WXRP: "XRP",
  ONDO: "ONDO",
  LINK: "LINK", CHAINLINK: "LINK",
  AVAX: "AVAX", AVALANCHE: "AVAX",
  AAVE: "AAVE",
  UNI: "UNI", UNISWAP: "UNI",
  TRX: "TRX", TRON: "TRX",
  SUI: "SUI",
  ENA: "ENA", ETHENA: "ENA",
  RENDER: "RENDER", RNDR: "RENDER",
  XMR: "XMR", MONERO: "XMR", WXMR: "XMR",
  HYPE: "HYPE", HYPERLIQUID: "HYPE",
  ZEC: "ZEC", ZCASH: "ZEC",
  NEAR: "WNEAR", WNEAR: "WNEAR",
  TTWO: "TTWOX", TTWOX: "TTWOX",
};

const DISPLAY: Record<string, string> = { CBBTC: "cbBTC", WNEAR: "wNEAR", TTWOX: "TTWOx" };

export interface SwapPrecalc {
  brl: number;
  from: string;
  to: string;
  fromAmount: number;
  toAmount: number;
  fromPriceBrl: number;
  usdBrl: number;
}

const parseNum = (s: string): number => {
  let v = s.trim();
  if (v.includes(",") && v.includes(".")) v = v.replace(/\./g, "").replace(",", ".");
  else v = v.replace(",", ".");
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Detecta "swap/troca R$ 10 de BTC para USDT" e variações. */
export function parseBrlSwap(message: string): { brl: number; from: string; to: string } | null {
  const m = String(message || "").toLowerCase();
  if (!/(swap|troc|convert|vend|compr)/.test(m)) return null;
  const re = /(?:r\$\s*(\d+(?:[.,]\d+)*)|(\d+(?:[.,]\d+)*)\s*(?:reais|real|brl))\s+(?:de|em)\s+([a-z]{2,10})\s+(?:para|pra|por|em|->|to)\s+([a-z]{2,10})/i;
  const hit = m.match(re);
  if (!hit) return null;
  const brl = parseNum(hit[1] || hit[2]);
  const from = ALIASES[hit[3].toUpperCase()];
  const to = ALIASES[hit[4].toUpperCase()];
  if (!(brl > 0) || !from || !to || from === to) return null;
  return { brl, from, to };
}

async function jupFetch(path: string): Promise<any> {
  for (const base of ["https://lite-api.jup.ag", "https://api.jup.ag"]) {
    try {
      const res = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(4000) });
      if (res.ok) return await res.json();
    } catch { /* tenta a próxima */ }
  }
  return null;
}

/**
 * Converte BRL→token de origem com preço Jupiter ao vivo e pega o quote real
 * da Jupiter para a saída. Retorna null se qualquer dado faltar ou se a
 * checagem de sanidade falhar (nunca devolve número suspeito).
 */
export async function precalcBrlSwap(message: string, usdBrl: number): Promise<SwapPrecalc | { error: string } | null> {
  const parsed = parseBrlSwap(message);
  if (!parsed) return null;
  if (!(usdBrl > 3 && usdBrl < 15)) return { error: "cotação USD/BRL indisponível agora" };
  const from = MINTS[parsed.from];
  const to = MINTS[parsed.to];

  const priceJson = await jupFetch(`/price/v3?ids=${from.mint},${to.mint}`);
  const root = priceJson?.data && typeof priceJson.data === "object" ? priceJson.data : priceJson;
  const fromUsd = Number(root?.[from.mint]?.usdPrice ?? root?.[from.mint]?.price ?? 0);
  const toUsd = Number(root?.[to.mint]?.usdPrice ?? root?.[to.mint]?.price ?? 0);
  if (!(fromUsd > 0) || !(toUsd > 0)) return { error: "preço ao vivo indisponível agora" };

  const usdTarget = parsed.brl / usdBrl;
  const fromAmount = usdTarget / fromUsd;
  const raw = Math.floor(fromAmount * 10 ** from.decimals);
  if (raw <= 0) return { error: "valor pequeno demais para essa moeda" };

  const quote = await jupFetch(
    `/swap/v1/quote?inputMint=${from.mint}&outputMint=${to.mint}&amount=${raw}&slippageBps=50`,
  );
  const outRaw = Number(quote?.outAmount || 0);
  if (!(outRaw > 0)) return { error: "a Jupiter não devolveu cotação para esse par agora" };
  const toAmount = outRaw / 10 ** to.decimals;

  // Sanidade: prova inversa do valor de entrada e valor de saída vs. pedido.
  const backBrl = fromAmount * fromUsd * usdBrl;
  const outBrl = toAmount * toUsd * usdBrl;
  if (Math.abs(backBrl - parsed.brl) / parsed.brl > 0.02) return { error: "conversão não fechou" };
  if (Math.abs(outBrl - parsed.brl) / parsed.brl > 0.15) return { error: "estimativa de saída fora do esperado" };

  return {
    brl: parsed.brl,
    from: DISPLAY[parsed.from] || parsed.from,
    to: DISPLAY[parsed.to] || parsed.to,
    fromAmount,
    toAmount,
    fromPriceBrl: fromUsd * usdBrl,
    usdBrl,
  };
}

const fmtTok = (n: number) => (n >= 1 ? n.toFixed(4) : n.toPrecision(4).replace(/e.*$/, "")).replace(/\.?0+$/, "") || "0";
const fmtTokFixed = (n: number) => (n >= 1 ? n.toFixed(6) : n.toFixed(Math.max(8, -Math.floor(Math.log10(n)) + 4)));
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function precalcPromptBlock(r: SwapPrecalc | { error: string } | null): string {
  if (!r) return "";
  if ("error" in r) {
    return `\n\nCÁLCULO DO SWAP EM REAIS: FALHOU (${r.error}).\n` +
      `NÃO faça a conta de cabeça e NÃO emita JSON de swap. Diga ao usuário, em uma frase, que não conseguiu a cotação ao vivo agora e peça para tentar de novo em instantes ou informar a quantidade direto na moeda.`;
  }
  return `\n\nCÁLCULO DO SWAP EM REAIS (FEITO PELO SISTEMA COM PREÇO E QUOTE REAIS DA JUPITER AGORA — USE EXATAMENTE ESTES NÚMEROS, NÃO RECALCULE):\n` +
    `- Valor de referência: ${brl(r.brl)}\n` +
    `- Cotação: ${brl(r.fromPriceBrl)}/${r.from} (USD/BRL ${r.usdBrl.toFixed(4)})\n` +
    `- Quantidade de origem: ${fmtTokFixed(r.fromAmount)} ${r.from} (~${fmtTok(r.fromAmount)})\n` +
    `- Saída estimada pela Jupiter: ~${fmtTokFixed(r.toAmount)} ${r.to}\n` +
    `Regras: NÃO faça nenhuma divisão ou multiplicação. Mostre esses valores e emita o JSON de swap com fromToken="${r.from}", fromAmount="${fmtTokFixed(r.fromAmount)}", toToken="${r.to}", estimatedReceive="~${fmtTokFixed(r.toAmount)} ${r.to}", totalBRL="${brl(r.brl)}".`;
}
