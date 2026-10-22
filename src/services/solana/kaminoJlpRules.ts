export const KAMINO_JLP = {
  key: 'kamino-lending-usdc-jlp',
  market: 'DxXdAyU3kCjnyggvHmY5nAwg5cRbbmdyX3npfDMjjMek',
  reserve: 'Ga4rZytCpq1unD4DbEJ5bkHeUz9g3oh9AAFEi6vSauXp',
  asset: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  program: 'KLend2g3cP87fffoy8q1mQqGKjrxjC8boSyAYavgmjD',
  tag: 2, id: 201, decimals: 6,
} as const;

export function validateJlpPosition(state: { owner: string; lendingMarket: string; tag: string; hasDebt?: number; deposits: Array<{ depositReserve: string; depositedAmount: { toString(): string } }>; borrows: Array<{ borrowedAmountSf: { toString(): string } }> }, wallet: string) {
  if (state.owner !== wallet || state.lendingMarket !== KAMINO_JLP.market || state.tag !== '2' ||
    state.deposits.some(p => p.depositedAmount.toString() !== '0' && p.depositReserve !== KAMINO_JLP.reserve) ||
    Boolean(state.hasDebt) || state.borrows.some(p => p.borrowedAmountSf.toString() !== '0')) throw new Error('Identidade da posição Kamino JLP inválida. Operação bloqueada.');
}