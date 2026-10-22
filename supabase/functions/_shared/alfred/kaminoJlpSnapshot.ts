// @ts-ignore Deno resolves npm specifiers; Vite tests use the configured alias.
import { PublicKey } from 'npm:@solana/web3.js@1.98.4';

export const JLP_IDENTITY = { key: 'kamino-lending-usdc-jlp', market: 'DxXdAyU3kCjnyggvHmY5nAwg5cRbbmdyX3npfDMjjMek', reserve: 'Ga4rZytCpq1unD4DbEJ5bkHeUz9g3oh9AAFEi6vSauXp', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', program: 'KLend2g3cP87fffoy8q1mQqGKjrxjC8boSyAYavgmjD', tag: 2, id: 201 };
const u64 = (data: Uint8Array, offset: number) => new DataView(data.buffer, data.byteOffset).getBigUint64(offset, true);
const sf = (data: Uint8Array, offset: number) => u64(data, offset) + (u64(data, offset + 8) << 64n);
const pubkey = (data: Uint8Array, offset: number) => new PublicKey(data.slice(offset, offset + 32)).toBase58();
const bytes = (base64: string) => Uint8Array.from(atob(base64), c => c.charCodeAt(0));

// Same official klend layout used by the existing on-chain reader, but ONLY this full PDA.
export function jlpAssetsFromAccounts(obligation: Uint8Array | null, reserve: Uint8Array, wallet: string): bigint {
  if (reserve.length !== 8624 || ![43,242,204,202,26,247,59,127].every((v, i) => reserve[i] === v) || pubkey(reserve, 32) !== JLP_IDENTITY.market || pubkey(reserve, 128) !== JLP_IDENTITY.mint || u64(reserve, 272) !== 6n) throw new Error('Invalid JLP reserve');
  if (!obligation) return 0n;
  if (obligation.length !== 3344 || ![168,206,141,106,88,76,172,167].every((v, i) => obligation[i] === v) || u64(obligation, 8) !== 2n || pubkey(obligation, 32) !== JLP_IDENTITY.market || pubkey(obligation, 64) !== wallet) throw new Error('Invalid JLP obligation');
  let shares = 0n;
  for (let i = 0; i < 8; i++) { const o = 96 + i * 136; const amount = u64(obligation, o + 32); if (amount && pubkey(obligation, o) !== JLP_IDENTITY.reserve) throw new Error('Unexpected deposit'); shares += amount; }
  if (obligation[2287] !== 0 || Array.from({ length: 5 }, (_, i) => sf(obligation, 1296 + 200 * i)).some(v => v !== 0n)) throw new Error('Unexpected debt');
  const supply = u64(reserve, 2592);
  if (shares > 0n && supply === 0n) throw new Error('Invalid collateral supply');
  const totalSf = (u64(reserve, 224) << 60n) + sf(reserve, 232) - sf(reserve, 344) - sf(reserve, 360) - sf(reserve, 376);
  if (totalSf < 0n) throw new Error('Invalid liquidity');
  return shares > 0n ? shares * totalSf / (supply << 60n) : 0n;
}

export async function kaminoJlpSnapshot(wallet: string, usdBrl: number, usdcPrice: number) {
  const helius = (globalThis as unknown as { Deno?: { env: { get(key: string): string | undefined } } }).Deno?.env.get('HELIUS_API_KEY');
  if (!helius) return { unavailable: true };
  try {
    const id = JLP_IDENTITY;
    const owner = new PublicKey(wallet);
    const [pda] = PublicKey.findProgramAddressSync([Uint8Array.of(id.tag), Uint8Array.of(id.id), owner.toBytes(), new PublicKey(id.market).toBytes(), new PublicKey(id.mint).toBytes(), new PublicKey(id.mint).toBytes()], new PublicKey(id.program));
    const response = await fetch(`https://mainnet.helius-rpc.com/?api-key=${helius}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts', params: [[pda.toBase58(), id.reserve], { encoding: 'base64', commitment: 'confirmed' }] }), signal: AbortSignal.timeout(7000) });
    const json = await response.json();
    const accounts = json.result?.value;
    if (!response.ok || json.error || !Array.isArray(accounts) || accounts.length !== 2 || !accounts[1] || accounts.some((a: any) => a && a.owner !== id.program)) return { unavailable: true };
    const assets = jlpAssetsFromAccounts(accounts[0] ? bytes(accounts[0].data[0]) : null, bytes(accounts[1].data[0]), wallet);
    if (assets === 0n) return { unavailable: false };
    if (!(usdcPrice > 0) || !Number.isFinite(usdcPrice)) return { unavailable: true };
    const amount = Number(assets) / 1e6;
    return { unavailable: false, position: { productKey: id.key, protocol: 'Kamino Lend', market: 'JLP', obligation: pda.toBase58(), token: 'USDC', amount, valueUsd: amount * usdcPrice, valueBrl: usdBrl > 0 ? amount * usdcPrice * usdBrl : undefined, principalAvailable: false, earningsAvailable: false } };
  } catch { return { unavailable: true }; }
}