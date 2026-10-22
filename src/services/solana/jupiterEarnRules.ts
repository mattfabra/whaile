export const JUPITER_EARN = {
  key: 'jupiter-earn-usdc-main',
  asset: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  receipt: '9BEcn9aPEmhSPbPQeFGjidRiEKki46fVQDyPpSQXPA2D',
  program: 'jup3YeL8QhtSx1e253b2FDvsMNC87fDrgQZivbrndc9',
  decimals: 6,
} as const;

export function usdcUnits(value: string): bigint {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,6})?$/.test(normalized)) throw new Error('Informe USDC com até 6 casas decimais.');
  const [whole, fraction = ''] = normalized.split('.');
  const units = BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, '0'));
  if (units <= 0n || units > 18446744073709551615n) throw new Error('Valor inválido.');
  return units;
}

export function confirmationState(status: { err: unknown; confirmationStatus?: string | null } | null, expired: boolean) {
  if (status?.err) return 'failed' as const;
  if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') return 'confirmed' as const;
  // A processed signature may still land: expiry alone must not allow a replacement.
  if (!status && expired) return 'expired' as const;
  return 'pending' as const;
}

export function lendingIntent(product: string, token: string) {
  if (product === JUPITER_EARN.key) return 'jupiter' as const;
  if (product === 'kamino-lending-usdc-jlp' && token.toUpperCase() === 'USDC') return 'jlp' as const;
  if (product === 'kamino-lending-usdc') return 'blocked' as const;
  if (token.toUpperCase() === 'USDC') return 'clarify' as const;
  return 'existing' as const;
}

// Preserve old Jupiter operation links while displaying the product in Lending.
export function jupiterLendingAction(operation: string): 'deposit' | 'withdraw' | null {
  if (['emprestar', 'lending', 'lending_deposit', 'renda_real'].includes(operation)) return 'deposit';
  if (['emprestar_resgate', 'lending_resgate', 'lending_withdraw', 'resgate_emprestar', 'renda_real_resgate', 'rwa_resgate', 'resgate_renda_real'].includes(operation)) return 'withdraw';
  return null;
}