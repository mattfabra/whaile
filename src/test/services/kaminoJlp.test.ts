// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BN from 'bn.js';
import Decimal from 'decimal.js';
import { PublicKey, VersionedTransaction } from '@solana/web3.js';
import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import { KAMINO_JLP as I, validateJlpPosition } from '@/services/solana/kaminoJlpRules';
import { lendingIntent } from '@/services/solana/jupiterEarnRules';
const m = vi.hoisted(() => ({ market: vi.fn(), obligation: vi.fn(), deposit: vi.fn(), withdraw: vi.fn(), mint: vi.fn(), token: vi.fn(), rpc: { getAccountInfo: vi.fn(), getBalance: vi.fn(), getLatestBlockhash: vi.fn(), simulateTransaction: vi.fn(), getFeeForMessage: vi.fn(), sendRawTransaction: vi.fn(), getSignatureStatuses: vi.fn(), getBlockHeight: vi.fn() } }));
vi.mock('@/services/solana/rpc', () => ({
  getSolanaConnection: () => m.rpc,
  getSolanaRpcUrl: () => 'http://localhost:8080',
  getSolanaRpcHttpHeaders: () => ({ apikey: 'test', Authorization: 'Bearer test' }),
}));
vi.mock('@solana/spl-token', () => ({ getMint: m.mint, getAccount: m.token, getAssociatedTokenAddressSync: (mint: PublicKey) => mint }));
vi.mock('@kamino-finance/klend-sdk', () => ({ KaminoMarket: { load: m.market }, KaminoObligation: { load: m.obligation }, LendingObligation: class { async toPda() { return '11111111111111111111111111111111'; } }, getCurrentLedgerInstant: async () => ({ slot: 1n, unixTimestamp: 1n }), KaminoAction: { buildDepositTxns: m.deposit, buildWithdrawTxns: m.withdraw } }));
import { executeKaminoJlp, readKaminoJlp, pendingJlp, reconcileJlp } from '@/services/solana/kaminoJlp';
const wallet = '11111111111111111111111111111111';
const state = () => ({ owner: wallet, lendingMarket: I.market, tag: new BN(2), deposits: [{ depositReserve: I.reserve, depositedAmount: new BN(2000000) }], borrows: [{ borrowedAmountSf: new BN(0) }] });
const reserve = () => ({ state: { lendingMarket: I.market, liquidity: { mintPubkey: I.asset, mintDecimals: new BN(6) }, collateral: { mintTotalSupply: new BN(10000000) }, config: { depositLimit: new BN(50000000), status: 0, emergencyMode: 0, permissionedOps: 0 } }, getTotalSupply: () => new Decimal(12000000), getEstimatedCollateralExchangeRate: () => new Decimal(10).div(12), totalSupplyAPY: () => 0.08, getLiquidityAvailableAmount: () => new Decimal(10000000) });
const sign = vi.fn(async (tx: VersionedTransaction) => { tx.signatures[0] = new Uint8Array(64).fill(1); return tx; });
beforeEach(() => {
  vi.clearAllMocks();
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v), removeItem: (k: string) => storage.delete(k) });
  vi.stubGlobal('window', { dispatchEvent: vi.fn() });
  m.market.mockResolvedValue({ state: { emergencyMode: 0, permissionedOps: 0 }, getReserveByAddress: () => reserve() });
  m.obligation.mockResolvedValue({ state: state() });
  m.rpc.getAccountInfo.mockResolvedValue({ owner: new PublicKey(I.program) });
  m.rpc.getBalance.mockResolvedValue(100000000);
  m.mint.mockResolvedValue({ decimals: 6 });
  m.token.mockResolvedValue({ owner: new PublicKey(wallet), mint: new PublicKey(I.asset), amount: 5000000n });
  const build = (props: { amount: BN }, deposit: boolean) => {
    const data = Buffer.alloc(16); data.set(deposit ? [216,224,191,27,204,151,102,175] : [235,52,119,152,149,197,20,7]);
    const units = props.amount.toString();
    data.writeBigUInt64LE(BigInt(deposit || units === '18446744073709551615' ? units : new Decimal(units).mul(new Decimal(10).div(12)).ceil().toFixed(0)), 8);
    const keys = [wallet, wallet, I.market, wallet, I.reserve, I.asset, wallet, wallet, wallet, getAssociatedTokenAddressSync(new PublicKey(I.asset), new PublicKey(wallet)).toBase58()];
    return { computeBudgetIxs: [], setupIxs: [], inBetweenIxs: [], lendingIxs: [{ programAddress: I.program, data, accounts: keys.map((address, i) => ({ address, role: i === 0 ? 3 : 1 })) }], postLendingIxs: [], cleanupIxs: [], refreshFarmsCleanupTxnIxs: [], luts: [] };
  };
  m.deposit.mockImplementation(props => build(props, true)); m.withdraw.mockImplementation(props => build(props, false));
  m.rpc.getLatestBlockhash.mockResolvedValue({ blockhash: wallet, lastValidBlockHeight: 100 });
  m.rpc.simulateTransaction.mockResolvedValue({ value: { err: null } });
  m.rpc.getFeeForMessage.mockResolvedValue({ value: 5000 });
  m.rpc.getSignatureStatuses.mockResolvedValue({ value: [{ err: null, confirmationStatus: 'confirmed' }] });
  m.rpc.getBlockHeight.mockResolvedValue(90);
});
describe('isolated Kamino JLP USDC', () => {
  it('uses the approved JLP market, not legacy Main Market', () => { expect(I.market).toBe('DxXdAyU3kCjnyggvHmY5nAwg5cRbbmdyX3npfDMjjMek'); expect(I.reserve).toBe('Ga4rZytCpq1unD4DbEJ5bkHeUz9g3oh9AAFEi6vSauXp'); expect(I.decimals).toBe(6); });
  it('routes only explicitly selected JLP USDC', () => { expect(lendingIntent(I.key, 'USDC')).toBe('jlp'); expect(lendingIntent('', 'USDC')).toBe('clarify'); expect(lendingIntent('', 'USDT')).toBe('existing'); });
  it('rejects a legacy-market position', () => { expect(() => validateJlpPosition({ ...state(), tag: '2', lendingMarket: wallet }, wallet)).toThrow(); });
  it('rejects another owner', () => { expect(() => validateJlpPosition({ ...state(), tag: '2', owner: I.market }, wallet)).toThrow(); });
  it('rejects debt in the supply-only obligation', () => { expect(() => validateJlpPosition({ ...state(), tag: '2', borrows: [{ borrowedAmountSf: new BN(1) }] }, wallet)).toThrow(); });
  it('rejects a debt flag even if debt slots have zero amounts', () => { expect(() => validateJlpPosition({ ...state(), tag: '2', hasDebt: 1 }, wallet)).toThrow(); });
  it('values on-chain shares using actual reserve exchange rate', async () => { expect(await readKaminoJlp(wallet)).toMatchObject({ assets: '2400000', walletAssets: '5000000', annualRate: 8 }); });
  it('does not invent zero balance after RPC failure', async () => { m.rpc.getAccountInfo.mockRejectedValue(new Error('RPC')); await expect(readKaminoJlp(wallet)).rejects.toThrow('RPC'); });
  it('deposits exact six-decimal base units scoped to JLP reserve', async () => { expect((await executeKaminoJlp(wallet, 'deposit', '1.000001', sign)).state).toBe('confirmed'); expect(m.deposit.mock.calls[0][0]).toMatchObject({ reserveAddress: I.reserve }); expect(m.deposit.mock.calls[0][0].amount.toString()).toBe('1000001'); });
  it('builds partial withdrawal with exact units', async () => { await executeKaminoJlp(wallet, 'withdraw', '0.500001', sign); expect(m.withdraw.mock.calls[0][0].amount.toString()).toBe('500001'); });
  it('uses official SDK full-close sentinel, not KTX all', async () => { await executeKaminoJlp(wallet, 'redeem', '', sign); expect(m.withdraw.mock.calls[0][0].amount.toString()).toBe('18446744073709551615'); });
  it('rejects insufficient wallet balance before signing', async () => { await expect(executeKaminoJlp(wallet, 'deposit', '6', sign)).rejects.toThrow('Saldo'); expect(sign).not.toHaveBeenCalled(); });
  it('keeps mandatory 0.01 SOL buffer', async () => { m.rpc.getBalance.mockResolvedValue(9999999); await expect(executeKaminoJlp(wallet, 'deposit', '1', sign)).rejects.toThrow('0,01 SOL'); expect(sign).not.toHaveBeenCalled(); });
  it('does not sign a failed simulation', async () => { m.rpc.simulateTransaction.mockResolvedValue({ value: { err: 'fail' } }); await expect(executeKaminoJlp(wallet, 'deposit', '1', sign)).rejects.toThrow('Simulação'); expect(sign).not.toHaveBeenCalled(); });
  it('rejects unexpected builder instructions before signing', async () => { m.deposit.mockResolvedValue({ lendingIxs: [] }); await expect(executeKaminoJlp(wallet, 'deposit', '1', sign)).rejects.toThrow('Instrução'); expect(sign).not.toHaveBeenCalled(); });
  it('rejects changed signed messages before sending', async () => { await expect(executeKaminoJlp(wallet, 'deposit', '1', async tx => { tx.message.recentBlockhash = I.asset; return tx; })).rejects.toThrow('alterou'); expect(m.rpc.sendRawTransaction).not.toHaveBeenCalled(); });
  it('preserves pending signature when broadcast response is lost', async () => { m.rpc.sendRawTransaction.mockRejectedValue(new Error('lost')); expect((await executeKaminoJlp(wallet, 'deposit', '1', sign)).state).toBe('confirmed'); expect(pendingJlp(wallet)?.signature).toBeTruthy(); await expect(executeKaminoJlp(wallet, 'deposit', '1', sign)).rejects.toThrow('pendente'); expect((await reconcileJlp(wallet)).state).toBe('confirmed'); });
});