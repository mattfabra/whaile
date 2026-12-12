/**
 * Unstake com espera via SPL Stake Pool (withdrawStake → deactivate → claim).
 * Mantém o swap Jupiter como caminho instantâneo separado.
 */
import {
  Connection,
  Keypair,
  PublicKey,
  StakeProgram,
  Transaction,
} from '@solana/web3.js';
import * as StakePoolProgram from '@solana/spl-stake-pool';

export type DelayedStakeProduct = 'classic' | 'premium';

export interface PendingDelayedUnstake {
  id: string;
  wallet: string;
  product: DelayedStakeProduct;
  stakeAccount: string;
  poolTokenAmount: number;
  estimatedSol: number;
  deactivateSignature?: string;
  createdAt: string;
  deactivateEpoch?: number;
}

const POOLS: Record<DelayedStakeProduct, { pool: PublicKey; label: string }> = {
  classic: {
    pool: new PublicKey('stk9ApL5HeVAwPLr3TLhDXdZS8ptVu7zp6ov8HFDuMi'),
    label: 'SolBlaze bSOL',
  },
  premium: {
    pool: new PublicKey('Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb'),
    label: 'JitoSOL',
  },
};

const STORAGE_KEY = 'whaile:delayed-unstakes:v1';

type SignLegacy = (tx: Transaction) => Promise<Transaction>;

function readAll(): PendingDelayedUnstake[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(rows: PendingDelayedUnstake[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  } catch (e) {
    console.warn('[delayedUnstake] failed to persist', e);
  }
}

export function listPendingDelayedUnstakes(wallet: string, product?: DelayedStakeProduct): PendingDelayedUnstake[] {
  return readAll().filter((row) =>
    row.wallet === wallet && (!product || row.product === product),
  );
}

function upsertPending(row: PendingDelayedUnstake) {
  const rest = readAll().filter((r) => r.id !== row.id);
  writeAll([row, ...rest]);
}

function removePending(id: string) {
  writeAll(readAll().filter((r) => r.id !== id));
}

async function sendLegacy(
  connection: Connection,
  tx: Transaction,
  feePayer: PublicKey,
  sign: SignLegacy,
  extraSigners: Keypair[] = [],
  onSignatureSent?: (sig: string) => void,
): Promise<string> {
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  tx.feePayer = feePayer;
  tx.recentBlockhash = blockhash;
  if (extraSigners.length) tx.partialSign(...extraSigners);
  const signed = await sign(tx);
  const sig = await connection.sendRawTransaction(signed.serialize(), {
    skipPreflight: false,
    maxRetries: 3,
  });
  try { onSignatureSent?.(sig); } catch (_) { /* ignore */ }

  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const status = await connection.getSignatureStatuses([sig]);
    const s = status?.value?.[0];
    if (s?.confirmationStatus === 'confirmed' || s?.confirmationStatus === 'finalized') {
      if (s.err) throw new Error('Transação falhou na rede');
      return sig;
    }
  }
  throw new Error(`Transação enviada mas ainda não confirmada. Assinatura: ${sig}`);
}

function parseStakeState(data: Buffer): 'active' | 'inactive' | 'activating' | 'deactivating' | 'unknown' {
  // StakeStateV2 enum tag is the first 4 bytes (u32 LE).
  if (data.length < 4) return 'unknown';
  const tag = data.readUInt32LE(0);
  // 0 Uninitialized, 1 Initialized, 2 Stake, 3 RewardsPool
  if (tag !== 2) return data.length > 0 ? 'inactive' : 'unknown';
  // Stake::delegation has activation/deactivation epochs deeper in the account;
  // use web3 helper when available via getStakeActivation.
  return 'active';
}

export async function getDelayedUnstakeStatus(
  connection: Connection,
  pending: PendingDelayedUnstake,
): Promise<{ ready: boolean; lamports: number; state: string }> {
  const pubkey = new PublicKey(pending.stakeAccount);
  const info = await connection.getAccountInfo(pubkey, 'confirmed');
  if (!info) return { ready: false, lamports: 0, state: 'missing' };
  try {
    const activation = await connection.getStakeActivation(pubkey);
    const ready = activation.state === 'inactive';
    return { ready, lamports: info.lamports, state: activation.state };
  } catch {
    const state = parseStakeState(Buffer.from(info.data));
    return { ready: state === 'inactive', lamports: info.lamports, state };
  }
}

/**
 * Inicia o unstake com espera: queima LST no stake pool e deixa uma stake account
 * em deactivation. O SOL só pode ser sacado depois do cooldown (~1–2 épocas).
 */
export async function startDelayedUnstake(params: {
  connection: Connection;
  product: DelayedStakeProduct;
  wallet: string;
  /** Quantidade de pool tokens (bSOL / jitoSOL), não SOL. */
  poolTokenAmount: number;
  signLegacy: SignLegacy;
  onSignatureSent?: (sig: string) => void;
}): Promise<{ pending: PendingDelayedUnstake; signature: string }> {
  const { connection, product, wallet, poolTokenAmount, signLegacy, onSignatureSent } = params;
  if (!(poolTokenAmount > 0)) throw new Error('Informe a quantidade de tokens para o unstake com espera.');

  const pool = POOLS[product].pool;
  const owner = new PublicKey(wallet);
  const stakeReceiver = Keypair.generate();

  let built: Awaited<ReturnType<typeof StakePoolProgram.withdrawStake>>;
  try {
    built = await StakePoolProgram.withdrawStake(
      connection,
      pool,
      owner,
      poolTokenAmount,
      false,
      undefined,
      stakeReceiver.publicKey,
    );
  } catch (e: any) {
    throw new Error(
      e?.message?.includes('invalid account data')
        ? `Pool ${POOLS[product].label} incompatível com o SDK agora. Use o resgate instantâneo (swap) ou tente mais tarde.`
        : (e?.message || 'Falha ao montar o unstake com espera.'),
    );
  }

  const withdrawTx = new Transaction().add(...built.instructions);
  const extraSigners = [
    ...((built.signers || []) as Keypair[]),
    stakeReceiver,
  ];

  const withdrawSig = await sendLegacy(
    connection,
    withdrawTx,
    owner,
    signLegacy,
    extraSigners,
    onSignatureSent,
  );

  // Persist BEFORE the second signature. If deactivate is rejected/fails, the LST
  // is already burned into a stake account — without this row the UI loses track.
  const epochInfo = await connection.getEpochInfo('confirmed').catch(() => null);
  let pending: PendingDelayedUnstake = {
    id: `${product}:${stakeReceiver.publicKey.toBase58()}`,
    wallet,
    product,
    stakeAccount: stakeReceiver.publicKey.toBase58(),
    poolTokenAmount,
    estimatedSol: poolTokenAmount, // aproximação; UI mostra status on-chain
    createdAt: new Date().toISOString(),
    deactivateEpoch: epochInfo?.epoch,
  };
  upsertPending(pending);

  // Desativa a stake para iniciar o cooldown.
  const deactivateTx = StakeProgram.deactivate({
    stakePubkey: stakeReceiver.publicKey,
    authorizedPubkey: owner,
  });
  try {
    const deactivateSig = await sendLegacy(
      connection,
      deactivateTx,
      owner,
      signLegacy,
      [],
      onSignatureSent,
    );
    pending = { ...pending, deactivateSignature: deactivateSig };
    upsertPending(pending);
    return { pending, signature: deactivateSig || withdrawSig };
  } catch (e) {
    // Keep the pending card so the user can still find the stake account on-chain.
    console.warn('[delayedUnstake] deactivate failed after withdraw; pending kept', e);
    throw e;
  }
}

/**
 * Saca SOL de uma stake já inactive após o cooldown.
 */
export async function claimDelayedUnstake(params: {
  connection: Connection;
  pending: PendingDelayedUnstake;
  signLegacy: SignLegacy;
  onSignatureSent?: (sig: string) => void;
}): Promise<string> {
  const { connection, pending, signLegacy, onSignatureSent } = params;
  const status = await getDelayedUnstakeStatus(connection, pending);
  if (!status.ready) {
    throw new Error(
      `Ainda em espera (estado: ${status.state}). O SOL fica disponível após o fim da época de desativação.`,
    );
  }
  if (status.lamports <= 0) {
    removePending(pending.id);
    throw new Error('Conta de stake vazia ou já resgatada.');
  }

  const owner = new PublicKey(pending.wallet);
  const stakePubkey = new PublicKey(pending.stakeAccount);
  const tx = StakeProgram.withdraw({
    stakePubkey,
    authorizedPubkey: owner,
    toPubkey: owner,
    lamports: status.lamports,
  });
  const sig = await sendLegacy(connection, tx, owner, signLegacy, [], onSignatureSent);
  removePending(pending.id);
  return sig;
}
