export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';

export function parseUsdcBalance(payload: unknown, wallet: string): number | null {
  const data = payload as { error?: unknown; result?: { value?: Array<{ account?: { owner?: string; data?: { parsed?: { info?: { mint?: string; owner?: string; state?: string; tokenAmount?: { amount?: string; decimals?: number } } } } } }> } };
  if (data?.error || !Array.isArray(data?.result?.value)) return null;
  let units = 0n;
  for (const entry of data.result.value) {
    const info = entry.account?.data?.parsed?.info;
    if (!info || info.mint !== USDC_MINT || info.owner !== wallet || entry.account?.owner !== TOKEN_PROGRAM || info.state !== 'initialized' || info.tokenAmount?.decimals !== 6 || !/^\d+$/.test(info.tokenAmount?.amount ?? '')) return null;
    units += BigInt(info.tokenAmount?.amount ?? '0');
  }
  if (units > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(units) / 1e6;
}

export async function readUsdcCash(wallet: string, rpcUrl: string, fetcher: typeof fetch = fetch): Promise<number | null> {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet)) return null;
  try {
    const res = await fetcher(rpcUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTokenAccountsByOwner', params: [wallet, { mint: USDC_MINT }, { encoding: 'jsonParsed', commitment: 'confirmed' }] }),
      signal: AbortSignal.timeout(6000),
    });
    return res.ok ? parseUsdcBalance(await res.json(), wallet) : null;
  } catch { return null; }
}

export function usdcCashValueBrl(amount: number | null, usdcUsd: number | undefined, usdBrl: number | null): number | null {
  if (amount === null || !Number.isFinite(amount) || amount < 0 || !Number.isFinite(usdcUsd) || (usdcUsd ?? 0) <= 0 || usdBrl === null || !Number.isFinite(usdBrl) || usdBrl <= 0) return null;
  const value = amount * (usdcUsd ?? 0) * usdBrl;
  return Number.isFinite(value) ? value : null;
}

export function cashContext(amount: number | null, usdcUsd: number | undefined, usdBrl: number | null): string {
  if (amount === null) return 'Não consegui consultar o saldo atual de USDC da sua carteira; confira o saldo antes de revisar uma compra.';
  if (amount === 0) return 'A consulta atual não encontrou USDC disponível na sua carteira.';
  const value = usdcCashValueBrl(amount, usdcUsd, usdBrl);
  if (value === null) return `Você tem ${amount.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} USDC disponíveis; a conversão atual para reais está indisponível.`;
  return `Você tem ${value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} parados em USDC (${amount.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} USDC), conforme a consulta atual da carteira e das cotações. O saldo pode mudar antes da assinatura.`;
}