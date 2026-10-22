// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PublicKey, VersionedTransaction } from '@solana/web3.js';
import BN from 'bn.js';
import { JUPITER_EARN, confirmationState, lendingIntent, jupiterLendingAction, usdcUnits } from '@/services/solana/jupiterEarnRules';

const mock = vi.hoisted(() => ({
  connection: { getAccountInfo: vi.fn(), getBalance: vi.fn(), getLatestBlockhash: vi.fn(), simulateTransaction: vi.fn(), sendRawTransaction: vi.fn(), getSignatureStatuses: vi.fn(), getBlockHeight: vi.fn() },
  mint: vi.fn(), account: vi.fn(), position: vi.fn(), details: vi.fn(), deposit: vi.fn(), withdraw: vi.fn(), redeem: vi.fn(),
}));
vi.mock('@/services/solana/rpc', () => ({ getSolanaConnection: () => mock.connection }));
vi.mock('@solana/spl-token', () => ({ getMint: mock.mint, getAccount: mock.account, getAssociatedTokenAddressSync: (mint: PublicKey) => mint }));
vi.mock('@jup-ag/lend/earn', () => ({ getUserLendingPositionByAsset: mock.position, getLendingTokenDetails: mock.details, getDepositIxs: mock.deposit, getWithdrawIxs: mock.withdraw, getRedeemIxs: mock.redeem }));
import { clearPendingEarn, executeJupiterEarn, pendingEarn, readJupiterEarn, reconcileEarn } from '@/services/solana/jupiterEarn';

const wallet = '11111111111111111111111111111111';
const sign = vi.fn(async (tx: VersionedTransaction) => { tx.signatures[0] = new Uint8Array(64).fill(1); return tx; });
beforeEach(() => {
  vi.clearAllMocks();
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value), removeItem: (key: string) => storage.delete(key) });
  vi.stubGlobal('window', { dispatchEvent: vi.fn() });
  mock.mint.mockResolvedValue({ decimals: 6 });
  mock.connection.getAccountInfo.mockResolvedValue({ executable: true });
  mock.account.mockImplementation(async (_c, mint) => ({ owner: new PublicKey(wallet), mint, amount: 2000000n }));
  mock.position.mockResolvedValue({ lendingTokenShares: new BN('2000000'), underlyingAssets: new BN('2400000') });
  mock.details.mockResolvedValue({ asset: new PublicKey(JUPITER_EARN.asset), address: new PublicKey(JUPITER_EARN.receipt), supplyRate: new BN(500), rewardsRate: new BN(20) });
  mock.connection.getBalance.mockResolvedValue(20000000);
  mock.connection.getLatestBlockhash.mockResolvedValue({ blockhash: wallet, lastValidBlockHeight: 100 });
  mock.connection.simulateTransaction.mockResolvedValue({ value: { err: null } });
  mock.connection.getSignatureStatuses.mockResolvedValue({ value: [{ err: null, confirmationStatus: 'confirmed' }] });
  mock.connection.getBlockHeight.mockResolvedValue(90);
  for (const builder of [mock.deposit, mock.withdraw, mock.redeem]) builder.mockResolvedValue({ ixs: [] });
});

describe('Jupiter Earn safety rules', () => {
  it('accepts explicit Jupiter lending operations without changing old confirmation links', () => {
    expect(jupiterLendingAction('emprestar')).toBe('deposit');
    expect(jupiterLendingAction('emprestar_resgate')).toBe('withdraw');
    expect(jupiterLendingAction('renda_real')).toBe('deposit');
    expect(jupiterLendingAction('renda_real_resgate')).toBe('withdraw');
    expect(jupiterLendingAction('swap')).toBeNull();
    expect(jupiterLendingAction('pegar_emprestado')).toBeNull();
  });
  it('keeps official distinct USDC, receipt and program identities with six decimals', () => {
    expect(JUPITER_EARN.asset).toBe('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
    expect(JUPITER_EARN.receipt).toBe('9BEcn9aPEmhSPbPQeFGjidRiEKki46fVQDyPpSQXPA2D');
    expect(JUPITER_EARN.program).toBe('jup3YeL8QhtSx1e253b2FDvsMNC87fDrgQZivbrndc9');
    expect(JUPITER_EARN.decimals).toBe(6);
    expect(usdcUnits('1,000001')).toBe(1000001n);
  });
  it('rejects fractional precision beyond six decimals instead of rounding money', () => {
    expect(() => usdcUnits('0.0000001')).toThrow();
    expect(() => usdcUnits('0')).toThrow();
    expect(() => usdcUnits('-1')).toThrow();
  });
  it('requires clarification for ambiguous USDC and blocks the unverified new Kamino product', () => {
    expect(lendingIntent('', 'USDC')).toBe('clarify');
    expect(lendingIntent('kamino-lending-usdc', 'USDC')).toBe('blocked');
    expect(lendingIntent(JUPITER_EARN.key, 'USDC')).toBe('jupiter');
    expect(lendingIntent('', 'SOL')).toBe('existing');
  });
  it('does not declare success on a signature alone or unlock a processed expired signature', () => {
    expect(confirmationState(null, false)).toBe('pending');
    expect(confirmationState({ err: null, confirmationStatus: 'processed' }, true)).toBe('pending');
    expect(confirmationState({ err: { code: 1 }, confirmationStatus: 'confirmed' }, false)).toBe('failed');
    expect(confirmationState({ err: null, confirmationStatus: 'confirmed' }, false)).toBe('confirmed');
  });
  it('values shares by actual underlying assets, not one share per USDC', async () => {
    expect(await readJupiterEarn(wallet)).toMatchObject({ shares: '2000000', assets: '2400000', annualRate: 5.2 });
  });
  it('preserves read failure rather than returning a zero position', async () => {
    mock.connection.getAccountInfo.mockRejectedValue(new Error('RPC unavailable'));
    await expect(readJupiterEarn(wallet)).rejects.toThrow('RPC unavailable');
  });
  it('shows unavailable rate without deleting a valid position', async () => {
    mock.details.mockRejectedValue(new Error('rate unavailable'));
    expect(await readJupiterEarn(wallet)).toMatchObject({ assets: '2400000', annualRate: null });
  });
  it('rejects SDK silent zero if it contradicts the actual receipt balance', async () => {
    mock.position.mockResolvedValue({ lendingTokenShares: new BN(0), underlyingAssets: new BN(0) });
    await expect(readJupiterEarn(wallet)).rejects.toThrow('posição mudou');
  });
  it('constructs exact partial withdrawal amounts with the explicit main market', async () => {
    const result = await executeJupiterEarn(wallet, 'withdraw', '0.500001', sign);
    expect(result.state).toBe('confirmed');
    expect(mock.withdraw.mock.calls[0][0].amount.toString()).toBe('500001');
    expect(mock.withdraw.mock.calls[0][0]).toMatchObject({ market: 'main', includeATASetup: true });
    expect(sign).toHaveBeenCalledOnce();
  });
  it('redeems all actual shares, never an oversized Kamino-style amount', async () => {
    await executeJupiterEarn(wallet, 'redeem', '', sign);
    expect(mock.redeem.mock.calls[0][0].shares.toString()).toBe('2000000');
    expect(mock.withdraw).not.toHaveBeenCalled();
  });
  it('requires the 0.01 SOL fee buffer before signing', async () => {
    mock.connection.getBalance.mockResolvedValue(9999999);
    await expect(executeJupiterEarn(wallet, 'deposit', '1', sign)).rejects.toThrow('0,01 SOL');
    expect(sign).not.toHaveBeenCalled();
  });
  it('blocks insufficient USDC rather than sweeping or silently reducing the request', async () => {
    await expect(executeJupiterEarn(wallet, 'deposit', '3', sign)).rejects.toThrow('USDC insuficiente');
    expect(sign).not.toHaveBeenCalled();
  });
  it('blocks protocol simulation failures before wallet signing', async () => {
    mock.connection.simulateTransaction.mockResolvedValue({ value: { err: { InstructionError: [0, 6028] } } });
    await expect(executeJupiterEarn(wallet, 'withdraw', '1', sign)).rejects.toThrow('simulação');
    expect(sign).not.toHaveBeenCalled();
  });
  it('does not broadcast a rejected wallet signature', async () => {
    sign.mockRejectedValueOnce(new Error('rejected'));
    await expect(executeJupiterEarn(wallet, 'deposit', '1', sign)).rejects.toThrow('rejected');
    expect(mock.connection.sendRawTransaction).not.toHaveBeenCalled();
    expect(pendingEarn(wallet)).toBeNull();
  });
  it('rejects a signer that mutates the reviewed message before broadcasting', async () => {
    const mutate = async (tx: VersionedTransaction) => {
      tx.message.recentBlockhash = JUPITER_EARN.asset;
      tx.signatures[0] = new Uint8Array(64).fill(1);
      return tx;
    };
    await expect(executeJupiterEarn(wallet, 'deposit', '1', mutate)).rejects.toThrow('não corresponde');
    expect(mock.connection.sendRawTransaction).not.toHaveBeenCalled();
  });
  it('persists the signature before a lost send response and prohibits replacements', async () => {
    mock.connection.sendRawTransaction.mockRejectedValue(new Error('response lost'));
    mock.connection.getSignatureStatuses.mockRejectedValue(new Error('RPC unavailable'));
    await expect(executeJupiterEarn(wallet, 'deposit', '1', sign)).rejects.toThrow('RPC unavailable');
    expect(pendingEarn(wallet)?.signature).toBeTruthy();
    await expect(executeJupiterEarn(wallet, 'deposit', '1', sign)).rejects.toThrow('andamento');
    expect(sign).toHaveBeenCalledOnce();
  });
  it('reconciles failed signatures through fresh on-chain reads before release', async () => {
    await executeJupiterEarn(wallet, 'deposit', '1', sign);
    mock.connection.getSignatureStatuses.mockResolvedValue({ value: [{ err: { code: 1 }, confirmationStatus: 'confirmed' }] });
    const result = await reconcileEarn(wallet);
    expect(result.state).toBe('failed');
    expect(pendingEarn(wallet)).not.toBeNull();
    clearPendingEarn(wallet);
    expect(pendingEarn(wallet)).toBeNull();
  });
});