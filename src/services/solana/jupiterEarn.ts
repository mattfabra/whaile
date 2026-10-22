import { PublicKey, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { getAccount, getAssociatedTokenAddressSync, getMint } from '@solana/spl-token';
import BN from 'bn.js';
import bs58 from 'bs58';
import { getSolanaConnection } from './rpc';
import { confirmationState, JUPITER_EARN, usdcUnits } from './jupiterEarnRules';

export type EarnAction = 'deposit' | 'withdraw' | 'redeem';
export interface EarnPosition { shares: string; assets: string; walletAssets: string; annualRate: number | null }
export interface PendingEarn { signature: string; lastValidBlockHeight: number; action: EarnAction; amount: string }
const key = (wallet: string) => `whaile:${JUPITER_EARN.key}:pending:${wallet}`;
const active = new Set<string>();
export function pendingEarn(wallet: string): PendingEarn | null {
  const raw = localStorage.getItem(key(wallet));
  return raw ? JSON.parse(raw) : null;
}

export function notifyEarnPending() { window.dispatchEvent(new Event('jupiter-earn-pending')); }

export async function readJupiterEarn(wallet: string): Promise<EarnPosition> {
  const connection = getSolanaConnection();
  const sdk = await import('@jup-ag/lend/earn');
  const user = new PublicKey(wallet);
  const asset = new PublicKey(JUPITER_EARN.asset);
  const receipt = new PublicKey(JUPITER_EARN.receipt);
  const [assetMint, receiptMint, program] = await Promise.all([
    getMint(connection, asset), getMint(connection, receipt), connection.getAccountInfo(new PublicKey(JUPITER_EARN.program)),
  ]);
  if (assetMint.decimals !== 6 || receiptMint.decimals !== 6 || !program?.executable) throw new Error('Não foi possível validar o mercado Jupiter.');
  const read = async (mint: PublicKey) => {
    const ata = getAssociatedTokenAddressSync(mint, user);
    const info = await connection.getAccountInfo(ata);
    if (!info) return 0n;
    const account = await getAccount(connection, ata);
    if (!account.owner.equals(user) || !account.mint.equals(mint)) throw new Error('Conta de posição inválida.');
    return account.amount;
  };
  const [shares, walletAssets] = await Promise.all([read(receipt), read(asset)]);
  const position = shares > 0n ? await sdk.getUserLendingPositionByAsset({ connection, user, asset, market: 'main' }) : null;
  if (position && position.lendingTokenShares.toString() !== shares.toString()) throw new Error('A posição mudou durante a consulta. Atualize novamente.');
  let annualRate: number | null = null;
  try {
    const details = await sdk.getLendingTokenDetails({ connection, lendingToken: receipt, market: 'main' });
    if (!details.asset.equals(asset) || !details.address.equals(receipt)) throw new Error('Mercado inválido.');
    annualRate = Number(details.supplyRate.add(details.rewardsRate).toString()) / 100;
    if (!Number.isFinite(annualRate)) annualRate = null;
  } catch { /* Rate unavailable is not a missing position. */ }
  return { shares: shares.toString(), assets: position?.underlyingAssets.toString() ?? '0', walletAssets: walletAssets.toString(), annualRate };
}

export async function reconcileEarn(wallet: string) {
  const pending = pendingEarn(wallet);
  if (!pending) return { state: 'none' as const, pending: null };
  const connection = getSolanaConnection();
  const [statuses, height] = await Promise.all([connection.getSignatureStatuses([pending.signature], { searchTransactionHistory: true }), connection.getBlockHeight('confirmed')]);
  const state = confirmationState(statuses.value[0], height > pending.lastValidBlockHeight);
  // Always re-read the actual position before removing a replacement lock.
  if (state !== 'pending') await readJupiterEarn(wallet);
  return { state, pending };
}

export function clearPendingEarn(wallet: string) { localStorage.removeItem(key(wallet)); notifyEarnPending(); }

export async function executeJupiterEarn(wallet: string, action: EarnAction, amount: string, sign: (tx: VersionedTransaction) => Promise<VersionedTransaction>, onSignature?: (s: string) => void) {
  if (active.has(wallet) || pendingEarn(wallet)) throw new Error('Há uma operação em andamento. Confira sua confirmação antes de repetir.');
  active.add(wallet);
  try {
    const connection = getSolanaConnection();
    const position = await readJupiterEarn(wallet);
    const units = action === 'redeem' ? BigInt(position.shares) : usdcUnits(amount);
    if (units <= 0n) throw new Error('Não há posição para resgatar.');
    if (action === 'deposit' && units > BigInt(position.walletAssets)) throw new Error('Saldo USDC insuficiente.');
    if (action === 'withdraw' && units > BigInt(position.assets)) throw new Error('Valor maior que a posição disponível.');
    if (await connection.getBalance(new PublicKey(wallet)) < 10000000) throw new Error('Mantenha pelo menos 0,01 SOL para taxas e criação de contas.');
    const sdk = await import('@jup-ag/lend/earn');
    const common = { connection, signer: new PublicKey(wallet), asset: new PublicKey(JUPITER_EARN.asset), market: 'main' as const, includeATASetup: true };
    const value = new BN(units.toString());
    const { ixs } = action === 'deposit' ? await sdk.getDepositIxs({ ...common, amount: value }) : action === 'withdraw' ? await sdk.getWithdrawIxs({ ...common, amount: value }) : await sdk.getRedeemIxs({ ...common, shares: value });
    const allowed = new Set([JUPITER_EARN.program as string, 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL']);
    if (ixs.some(ix => !allowed.has(ix.programId.toBase58()) || ix.keys.some(k => k.isSigner && k.pubkey.toBase58() !== wallet))) throw new Error('Instruções inesperadas. Operação bloqueada.');
    const block = await connection.getLatestBlockhash('confirmed');
    const tx = new VersionedTransaction(new TransactionMessage({ payerKey: common.signer, recentBlockhash: block.blockhash, instructions: ixs }).compileToV0Message());
    const simulation = await connection.simulateTransaction(tx, { sigVerify: false });
    if (simulation.value.err) throw new Error('Jupiter não autorizou a simulação. Confira saldo, liquidez e limite de retirada antes de tentar novamente.');
    const reviewedMessage = tx.message.serialize();
    const signed = await sign(tx);
    if (Buffer.compare(Buffer.from(signed.message.serialize()), Buffer.from(reviewedMessage)) !== 0) throw new Error('A transação assinada não corresponde à revisão.');
    const signatureBytes = signed.signatures[0];
    if (!signatureBytes || signatureBytes.every(v => v === 0)) throw new Error('Assinatura ausente.');
    const signature = bs58.encode(signatureBytes);
    const pending: PendingEarn = { signature, lastValidBlockHeight: block.lastValidBlockHeight, action, amount: action === 'redeem' ? position.assets : units.toString() };
    // Write before broadcasting: lost responses must not permit duplicate deposits.
    localStorage.setItem(key(wallet), JSON.stringify(pending));
    notifyEarnPending();
    try { await connection.sendRawTransaction(signed.serialize(), { skipPreflight: false, maxRetries: 3 }); } catch { /* Reconcile even when the send response is lost. */ }
    onSignature?.(signature);
    for (let i = 0; i < 30; i++) {
      const result = await reconcileEarn(wallet);
      if (result.state !== 'pending') return result;
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    return { state: 'pending' as const, pending };
  } finally { active.delete(wallet); }
}