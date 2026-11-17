export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

export function availableUsdc(tokens: ReadonlyArray<{ mint: string; amount: number }>): number {
  return tokens.reduce((total, token) => token.mint === USDC_MINT && Number.isFinite(token.amount) && token.amount > 0
    ? total + token.amount : total, 0);
}

export function canInvestUsdc(amount: number, balance: number, ready: boolean): boolean {
  return ready && Number.isFinite(amount) && amount > 0 && Number.isFinite(balance) && balance > 0 && amount <= balance;
}