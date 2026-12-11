import { USDC_MINT } from "@/components/earn/rwa/investBalance";

const SOL_MINT = "So11111111111111111111111111111111111111112";
/** Reserva mínima de SOL para taxas quando a origem é SOL (mesma ordem do executor). */
export const THEME_BASKET_SOL_FEE_BUFFER = 0.01;

export interface SpendOption {
  symbol: string;
  mint: string;
  balance: number;
}

type WalletToken = { mint: string; amount: number; symbol?: string };

/** Saldo spendável por mint (SPL) ou SOL nativo. */
export function spendableBalance(
  symbol: string,
  mint: string | undefined,
  solBalance: number,
  tokens: ReadonlyArray<WalletToken>,
): number {
  const sym = String(symbol || "").toUpperCase();
  if (sym === "SOL" || mint === SOL_MINT) {
    return Number.isFinite(solBalance) && solBalance > 0 ? solBalance : 0;
  }
  if (mint) {
    return tokens.reduce(
      (sum, t) =>
        t.mint === mint && Number.isFinite(t.amount) && t.amount > 0 ? sum + t.amount : sum,
      0,
    );
  }
  if (sym === "USDC") {
    return tokens.reduce(
      (sum, t) =>
        t.mint === USDC_MINT && Number.isFinite(t.amount) && t.amount > 0 ? sum + t.amount : sum,
      0,
    );
  }
  return tokens.reduce((sum, t) => {
    if ((t.symbol || "").toUpperCase() !== sym) return sum;
    // Prefer known USDC mint when symbol is spoofable.
    if (sym === "USDC" && t.mint !== USDC_MINT) return sum;
    return Number.isFinite(t.amount) && t.amount > 0 ? sum + t.amount : sum;
  }, 0);
}

/** Quanto pode ir pra cesta (SOL reserva taxa de rede). */
export function maxSpendForBasket(
  symbol: string,
  mint: string | undefined,
  solBalance: number,
  tokens: ReadonlyArray<WalletToken>,
): number {
  const bal = spendableBalance(symbol, mint, solBalance, tokens);
  if (String(symbol).toUpperCase() === "SOL" || mint === SOL_MINT) {
    return Math.max(0, bal - THEME_BASKET_SOL_FEE_BUFFER);
  }
  return bal;
}

export function canSpendForBasket(
  amount: number,
  maxSpend: number,
  ready: boolean,
): boolean {
  return (
    ready &&
    Number.isFinite(amount) &&
    amount > 0 &&
    Number.isFinite(maxSpend) &&
    maxSpend > 0 &&
    amount <= maxSpend + 1e-9
  );
}

/** Opções de pagamento: SOL (se sobrar após buffer) + SPLs com saldo, por mint. */
export function listSpendOptions(
  solBalance: number,
  tokens: ReadonlyArray<WalletToken>,
): SpendOption[] {
  const out: SpendOption[] = [];
  const solMax = maxSpendForBasket("SOL", SOL_MINT, solBalance, tokens);
  if (solMax > 0) {
    out.push({ symbol: "SOL", mint: SOL_MINT, balance: spendableBalance("SOL", SOL_MINT, solBalance, tokens) });
  }

  const byMint = new Map<string, SpendOption>();
  for (const t of tokens) {
    if (!t.mint || t.mint === SOL_MINT) continue;
    if (!(Number.isFinite(t.amount) && t.amount > 0)) continue;
    const symbol = (t.symbol || t.mint.slice(0, 4)).trim();
    if (!symbol) continue;
    const prev = byMint.get(t.mint);
    if (prev) {
      prev.balance += t.amount;
    } else {
      byMint.set(t.mint, { symbol, mint: t.mint, balance: t.amount });
    }
  }
  for (const opt of byMint.values()) {
    if (opt.mint === USDC_MINT) opt.symbol = "USDC";
    else if (opt.symbol.toUpperCase() === "USDC") opt.symbol = opt.mint.slice(0, 4);
    out.push(opt);
  }

  out.sort((a, b) => {
    if (a.mint === USDC_MINT) return -1;
    if (b.mint === USDC_MINT) return 1;
    if (a.symbol === "SOL") return -1;
    if (b.symbol === "SOL") return 1;
    return b.balance - a.balance;
  });
  return out;
}

export function defaultSpendOption(options: SpendOption[]): SpendOption | null {
  if (!options.length) return null;
  return options.find((o) => o.mint === USDC_MINT) || options[0] || null;
}
