import { PublicKey, TransactionInstruction, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { getAccount, getAssociatedTokenAddressSync, getMint } from '@solana/spl-token';
import { address, createSolanaRpc, createNoopSigner, isSignerRole, isWritableRole } from 'solana-kit-kamino';
import BN from 'bn.js';
import bs58 from 'bs58';
import Decimal from 'decimal.js';
import { getSolanaConnection, getSolanaRpcHttpHeaders, getSolanaRpcUrl } from './rpc';
import { confirmationState, usdcUnits } from './jupiterEarnRules';
import { KAMINO_JLP, validateJlpPosition } from './kaminoJlpRules';

export type JlpAction = 'deposit' | 'withdraw' | 'redeem';
export interface JlpPosition { assets: string; shares: string; exchangeRate: string; walletAssets: string; annualRate: number | null; obligation: string; depositCapacity: string; liquidity: string; depositEnabled: boolean }
export interface PendingJlp { signature: string; lastValidBlockHeight: number; action: JlpAction; amount: string; obligation: string }
const storageKey = (wallet: string) => `whaile:${KAMINO_JLP.key}:pending:${wallet}`;
const active = new Set<string>();
export const pendingJlp = (wallet: string): PendingJlp | null => { const raw = localStorage.getItem(storageKey(wallet)); return raw ? JSON.parse(raw) : null; };
const notify = () => window.dispatchEvent(new Event('kamino-jlp-pending'));
export function clearPendingJlp(wallet: string) { localStorage.removeItem(storageKey(wallet)); notify(); }

async function context(wallet: string) {
  const sdk = await import('@kamino-finance/klend-sdk');
  const rpc = createSolanaRpc(getSolanaRpcUrl() as any, { headers: getSolanaRpcHttpHeaders() as any });
  const market = await sdk.KaminoMarket.load(rpc, address(KAMINO_JLP.market), 400, address(KAMINO_JLP.program));
  if (!market) throw new Error('Mercado Kamino JLP indisponível.');
  const reserve = market.getReserveByAddress(address(KAMINO_JLP.reserve));
  if (!reserve || reserve.state.lendingMarket !== KAMINO_JLP.market || reserve.state.liquidity.mintPubkey !== KAMINO_JLP.asset || reserve.state.liquidity.mintDecimals.toString() !== '6') throw new Error('Reserva USDC JLP inválida.');
  const type = new sdk.LendingObligation(address(KAMINO_JLP.asset), address(KAMINO_JLP.program), KAMINO_JLP.id);
  const pda = await type.toPda(address(KAMINO_JLP.market), address(wallet));
  const account = await getSolanaConnection().getAccountInfo(new PublicKey(pda), 'confirmed');
  if (account && account.owner.toBase58() !== KAMINO_JLP.program) throw new Error('Programa da posição inválido.');
  const obligation = account ? await sdk.KaminoObligation.load(market, pda) : null;
  if (account && !obligation) throw new Error('Não foi possível ler a posição existente.');
  if (obligation) validateJlpPosition({ ...obligation.state, tag: obligation.state.tag.toString() }, wallet);
  const instant = await sdk.getCurrentLedgerInstant(rpc, 'confirmed');
  return { sdk, market, reserve, type, pda, obligation, instant };
}

export async function readKaminoJlp(wallet: string): Promise<JlpPosition> {
  const c = await context(wallet);
  const connection = getSolanaConnection();
  const mint = new PublicKey(KAMINO_JLP.asset);
  if ((await getMint(connection, mint)).decimals !== 6) throw new Error('Precisão USDC inválida.');
  const ata = getAssociatedTokenAddressSync(mint, new PublicKey(wallet));
  const info = await connection.getAccountInfo(ata);
  let walletAssets = '0';
  if (info) { const token = await getAccount(connection, ata); if (token.owner.toBase58() !== wallet || !token.mint.equals(mint)) throw new Error('Conta USDC inválida.'); walletAssets = token.amount.toString(); }
  const shares = c.obligation?.state.deposits.find(d => d.depositReserve === KAMINO_JLP.reserve)?.depositedAmount;
  // Reserve exchange rate is collateral shares per liquidity unit; never assume 1:1.
  const assets = shares ? c.reserve.getTotalSupply().mul(shares.toString()).div(c.reserve.state.collateral.mintTotalSupply.toString()).floor().toFixed(0) : '0';
  let annualRate: number | null = null;
  try { const rate = c.reserve.totalSupplyAPY(c.instant) * 100; if (Number.isFinite(rate)) annualRate = rate; } catch { /* Rate unavailability is not zero. */ }
  const capacity = c.reserve.getTotalSupply().neg().add(c.reserve.state.config.depositLimit.toString());
  const depositCapacity = capacity.gt(0) ? capacity.floor().toFixed(0) : '0';
  const depositEnabled = c.market.state.emergencyMode === 0 && c.reserve.state.config.emergencyMode === 0 && c.reserve.state.config.status === 0 && c.market.state.permissionedOps.toString() === '0' && c.reserve.state.config.permissionedOps.toString() === '0';
  return { assets, shares: shares?.toString() ?? '0', exchangeRate: c.reserve.getEstimatedCollateralExchangeRate(c.instant, c.market.state.referralFeeBps).toString(), walletAssets, annualRate, obligation: c.pda, depositCapacity, liquidity: c.reserve.getLiquidityAvailableAmount().floor().toFixed(0), depositEnabled };
}

export async function reconcileJlp(wallet: string) {
  const pending = pendingJlp(wallet);
  if (!pending) return { state: 'none' as const, pending: null };
  const connection = getSolanaConnection();
  const [statuses, height] = await Promise.all([connection.getSignatureStatuses([pending.signature], { searchTransactionHistory: true }), connection.getBlockHeight('confirmed')]);
  const state = confirmationState(statuses.value[0], height > pending.lastValidBlockHeight);
  if (state !== 'pending') await readKaminoJlp(wallet);
  return { state, pending };
}

export async function executeKaminoJlp(wallet: string, action: JlpAction, amount: string, sign: (tx: VersionedTransaction) => Promise<VersionedTransaction>) {
  if (active.has(wallet) || pendingJlp(wallet)) throw new Error('Há uma operação pendente. Confira a confirmação antes de repetir.');
  active.add(wallet);
  try {
    const position = await readKaminoJlp(wallet);
    const units = action === 'redeem' ? BigInt(position.assets) : usdcUnits(amount);
    if (units <= 0n) throw new Error('Não há saldo para esta operação.');
    if (action === 'deposit' && (!position.depositEnabled || units > BigInt(position.depositCapacity))) throw new Error('Depósito indisponível ou acima da capacidade Kamino JLP.');
    if (action === 'deposit' && units > BigInt(position.walletAssets)) throw new Error('Saldo USDC insuficiente.');
    if (action !== 'deposit' && (units > BigInt(position.assets) || units > BigInt(position.liquidity))) throw new Error('Retirada acima da posição ou da liquidez disponível.');
    const connection = getSolanaConnection();
    if (await connection.getBalance(new PublicKey(wallet)) < 10000000) throw new Error('Mantenha pelo menos 0,01 SOL para taxas.');
    const c = await context(wallet);
    if (c.pda !== position.obligation) throw new Error('Identidade da posição mudou.');
    const props = { kaminoMarket: c.market, amount: new BN(action === 'redeem' ? '18446744073709551615' : units.toString()), reserveAddress: address(KAMINO_JLP.reserve), owner: createNoopSigner(address(wallet)), obligation: c.obligation ?? c.type, useV2Ixs: true, scopeRefreshConfig: undefined, includeAtaIxs: true, requestElevationGroup: false, initUserMetadata: { skipInitialization: false, skipLutCreation: true }, currentLedgerInstant: c.instant, extraComputeBudget: 1000000 };
    const built = action === 'deposit' ? await c.sdk.KaminoAction.buildDepositTxns(props) : await c.sdk.KaminoAction.buildWithdrawTxns(props);
    const exchangeRate = c.reserve.getEstimatedCollateralExchangeRate(c.instant, c.market.state.referralFeeBps);
    const collateralAmount = action === 'redeem' ? '18446744073709551615' : new Decimal(units.toString()).mul(exchangeRate.toString()).ceil().toFixed(0);
    if (action === 'withdraw' && BigInt(collateralAmount) > BigInt(position.shares)) throw new Error('Quantia excede as cotas disponíveis. Revise um valor menor ou resgate tudo.');
    const discriminator = action === 'deposit' ? [216,224,191,27,204,151,102,175] : [235,52,119,152,149,197,20,7];
    const mainIx = built.lendingIxs.filter(ix => ix.programAddress === KAMINO_JLP.program && discriminator.every((v, i) => ix.data?.[i] === v));
    const expectedAccounts = [wallet, c.pda, KAMINO_JLP.market, null, KAMINO_JLP.reserve, KAMINO_JLP.asset];
    const userAta = getAssociatedTokenAddressSync(new PublicKey(KAMINO_JLP.asset), new PublicKey(wallet)).toBase58();
    if (mainIx.length !== 1 || expectedAccounts.some((key, i) => key !== null && mainIx[0]?.accounts?.[i]?.address !== key) || mainIx[0]?.accounts?.[9]?.address !== userAta || !mainIx[0]?.data || mainIx[0].data.length !== 16 || new DataView(mainIx[0].data.buffer, mainIx[0].data.byteOffset).getBigUint64(8, true).toString() !== (action === 'deposit' ? units.toString() : collateralAmount)) throw new Error('Instrução Kamino difere da posição, ativo ou quantia revisada. Nada foi enviado.');
    const rawIxs = [...built.computeBudgetIxs, ...built.setupIxs, ...built.inBetweenIxs, ...built.lendingIxs, ...built.postLendingIxs, ...built.cleanupIxs];
    const instructions = rawIxs.map(ix => new TransactionInstruction({ programId: new PublicKey(ix.programAddress), data: Buffer.from(ix.data ?? []), keys: (ix.accounts ?? []).map(a => ({ pubkey: new PublicKey(a.address), isSigner: isSignerRole(a.role), isWritable: isWritableRole(a.role) })) }));
    if (!instructions.some(ix => ix.programId.toBase58() === KAMINO_JLP.program && ix.keys.some(k => k.pubkey.toBase58() === c.pda)) || instructions.some(ix => ix.keys.some(k => k.isSigner && k.pubkey.toBase58() !== wallet) || ix.keys.some(k => k.pubkey.toBase58() === '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF'))) throw new Error('Instruções fora do produto revisado.');
    const luts = await Promise.all(built.luts.map(async lut => { const result = await connection.getAddressLookupTable(new PublicKey(lut)); if (!result.value) throw new Error('Tabela de contas indisponível.'); return result.value; }));
    const block = await connection.getLatestBlockhash('confirmed');
    const tx = new VersionedTransaction(new TransactionMessage({ payerKey: new PublicKey(wallet), recentBlockhash: block.blockhash, instructions }).compileToV0Message(luts));
    const simulation = await connection.simulateTransaction(tx, { sigVerify: false });
    if (simulation.value.err) throw new Error('Simulação Kamino JLP recusada. Confira saldo, taxas e liquidez.');
    const fee = await connection.getFeeForMessage(tx.message, 'confirmed');
    if (fee.value === null) throw new Error('Taxa de rede indisponível.');
    if (await connection.getBalance(new PublicKey(wallet)) < 10000000 + fee.value + (c.obligation ? 0 : 30000000)) throw new Error('Mantenha 0,01 SOL além das taxas e da criação da posição.');
    const reviewed = tx.message.serialize();
    const signed = await sign(tx);
    if (Buffer.compare(Buffer.from(reviewed), Buffer.from(signed.message.serialize())) !== 0) throw new Error('A assinatura alterou a operação revisada.');
    const signatureBytes = signed.signatures[0];
    if (!signatureBytes || signatureBytes.every(b => b === 0)) throw new Error('Assinatura ausente.');
    const pending: PendingJlp = { signature: bs58.encode(signatureBytes), lastValidBlockHeight: block.lastValidBlockHeight, action, amount: units.toString(), obligation: c.pda };
    localStorage.setItem(storageKey(wallet), JSON.stringify(pending)); notify();
    try { await connection.sendRawTransaction(signed.serialize(), { skipPreflight: false, maxRetries: 3 }); } catch { /* Preserve pending signature even after a lost response. */ }
    for (let i = 0; i < 30; i++) { const result = await reconcileJlp(wallet); if (result.state !== 'pending') return result; await new Promise(resolve => setTimeout(resolve, 1500)); }
    return { state: 'pending' as const, pending };
  } finally { active.delete(wallet); }
}