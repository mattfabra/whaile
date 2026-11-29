import { readJupiterBasis, unavailableBasis } from './jupiterLendingBasis.ts';
const ASSET = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const RECEIPT = '9BEcn9aPEmhSPbPQeFGjidRiEKki46fVQDyPpSQXPA2D';

// Public official read API checked against a fresh Helius receipt balance.
// An unavailable read remains unavailable, never an invented zero position.
export async function jupiterEarnSnapshot(wallet: string, usdBrl: number, admin?: any) {
  const helius = Deno.env.get('HELIUS_API_KEY');
  if (!helius) return { unavailable: true };
  try {
    const [chainResponse, apiResponse] = await Promise.all([
      fetch(`https://mainnet.helius-rpc.com/?api-key=${helius}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTokenAccountsByOwner', params: [wallet, { mint: RECEIPT }, { encoding: 'jsonParsed', commitment: 'confirmed' }] }),
        signal: AbortSignal.timeout(5000),
      }),
      fetch(`https://api.jup.ag/lend/v1/earn/positions?users=${encodeURIComponent(wallet)}`, { signal: AbortSignal.timeout(5000) }),
    ]);
    if (!chainResponse.ok || !apiResponse.ok) return { unavailable: true };
    const [chain, rows] = await Promise.all([chainResponse.json(), apiResponse.json()]);
    if (chain.error || !Array.isArray(chain.result?.value) || !Array.isArray(rows)) return { unavailable: true };
    const chainShares = chain.result.value.reduce((total: bigint, account: any) => {
      const info = account?.account?.data?.parsed?.info;
      if (info?.mint !== RECEIPT || info?.owner !== wallet || info?.tokenAmount?.decimals !== 6) throw new Error('Invalid receipt account');
      return total + BigInt(info.tokenAmount.amount);
    }, 0n);
    const position = rows.find((row: any) => row.ownerAddress === wallet && row.token?.address === RECEIPT && row.token?.assetAddress === ASSET && row.token?.decimals === 6);
    if (!position || !/^\d+$/.test(position.shares) || !/^\d+$/.test(position.underlyingAssets) || BigInt(position.shares) !== chainShares) return { unavailable: true };
    if (chainShares === 0n) return { unavailable: false };
    const price = Number(position.token.asset?.price);
    if (!Number.isFinite(price) || price <= 0) return { unavailable: true };
    const amount = Number(position.underlyingAssets) / 1e6;
    const currentValueUsd = amount * price;
    const rawRate = position.token.totalRate;
    const annualRate = /^\d+$/.test(rawRate) ? Number(rawRate) / 100 : undefined;
    const basis = admin ? await readJupiterBasis(wallet, position.shares, position.underlyingAssets, async offset => {
      const { data, error } = await admin.from('transactions').select('tx_hash').eq('status', 'confirmed')
        .contains('metadata', { wallet_address: wallet, productKey: 'jupiter-earn-usdc-main' })
        .order('created_at').order('id').range(offset, offset + 99);
      return error ? null : data;
    }, async signatures => {
      const response = await fetch(`https://mainnet.helius-rpc.com/?api-key=${helius}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
        body: JSON.stringify(signatures.map((signature, id) => ({ jsonrpc: '2.0', id, method: 'getTransaction', params: [signature, { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 }] }))),
      });
      if (!response.ok) throw new Error('History unavailable');
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error('Invalid history');
      return signatures.map((_, id) => rows.find((row: any) => row.id === id)?.result ?? null);
    }) : unavailableBasis();
    return { unavailable: false, position: {
      token: 'USDC', amount, valueUsd: currentValueUsd, valueBrl: usdBrl > 0 ? currentValueUsd * usdBrl : undefined,
      principal: basis.principal ?? undefined, firstDepositAt: basis.firstDepositAt ?? undefined, daysActive: basis.daysActive ?? undefined,
      earningsAmount: basis.earningsAmount ?? undefined, earningsUsd: basis.earningsAmount != null ? basis.earningsAmount * price : undefined,
      earningsBrl: basis.earningsAmount != null && usdBrl > 0 ? basis.earningsAmount * price * usdBrl : undefined,
      productKey: 'jupiter-earn-usdc-main', asset: 'Jupiter Lend USDC', protocol: 'Jupiter Lend',
      amountUsdc: amount, currentValueUsd, currentValueBrl: usdBrl > 0 ? currentValueUsd * usdBrl : undefined,
      apy: annualRate, tokenMint: RECEIPT, shares: position.shares,
      principalKnown: basis.principal != null, principalAvailable: basis.principal != null, earningsAvailable: basis.earningsAmount != null,
    } };
  } catch { return { unavailable: true }; }
}