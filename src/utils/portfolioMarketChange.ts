/** Market movement of today's holdings, not cash-flow-adjusted account P&L. */
export function previousMarketValue(current: number, change24h: number | undefined): number | null {
  if (!Number.isFinite(current) || current < 0) return null;
  if (current === 0) return 0;
  if (change24h === undefined || !Number.isFinite(change24h) || change24h <= -100) return null;
  return current / (1 + change24h / 100);
}

export function portfolioMarketChange(currentUsd: number, previousUsd: number, brlRate: number) {
  if (![currentUsd, previousUsd, brlRate].every(Number.isFinite) ||
    currentUsd < 0 || previousUsd <= 0 || brlRate <= 0) return null;
  const differenceUsd = currentUsd - previousUsd;
  return {
    amountBrl: differenceUsd * brlRate,
    percent: differenceUsd / previousUsd * 100,
  };
}