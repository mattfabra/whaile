/**
 * Jito bundle helpers for atomic multi-swap theme baskets.
 * Max 5 txs per bundle; tip transfer to a Jito tip account is required.
 */
import {
  PublicKey,
  SystemProgram,
  TransactionMessage,
  VersionedTransaction,
  type Connection,
} from '@solana/web3.js';
import bs58 from 'bs58';

export const JITO_MAX_BUNDLE_TXS = 5;

/** Floor tip when tip_floor is unavailable (~0.0001 SOL). */
export const JITO_TIP_LAMPORTS_FLOOR = 100_000;

const JITO_API = 'https://mainnet.block-engine.jito.wtf/api/v1';
const JITO_TIP_FLOOR_URL = 'https://bundles.jito.wtf/api/v1/bundles/tip_floor';

/** Stable mainnet tip accounts (fallback when getTipAccounts fails). */
export const JITO_TIP_ACCOUNTS_FALLBACK = [
  '96gYZGLnJYVFmbjzopPSU6QiEV5fGqZNyN9nmNhvrZU5',
  'HFqU5x63VTqvQss8hp11i4wVV8bD44PvwucfZ2bU7gRe',
  'Cw8CFyM9FkoMi7K7Crf6HNQqf4uEMzpKw6QNghXLvLkY',
  'ADaUMid9yfUytqMBgopwjb2DTLSokTSzL1zt6iGPaS49',
  'DfXygSm4jCyNCybVYYK6DwvWqjKee8pbDmJGcLWNDXjh',
  'ADuUkR4vqLUMWXxW9gh6D6L8pMSawimctcNZ5pGwDcEt',
  'DttWaMuVvTiduZRnguLF7jNxTgiMBZ1hyAumKUiL2KRL',
  '3AVi9Tg9Uo68tJfuvoKvqKNWKkC5wPdSSdeBnizKZ6jT',
] as const;

export function pickRandomTipAccount(accounts: readonly string[]): PublicKey {
  if (!accounts.length) {
    return new PublicKey(JITO_TIP_ACCOUNTS_FALLBACK[0]);
  }
  const idx = Math.floor(Math.random() * accounts.length);
  return new PublicKey(accounts[idx]!);
}

export function versionedTxSignature(tx: VersionedTransaction): string {
  const sig = tx.signatures[0];
  if (!sig || sig.every((b) => b === 0)) {
    throw new Error('Transação sem assinatura.');
  }
  return bs58.encode(sig);
}

async function jitoRpc<T>(
  endpoint: string,
  method: string,
  params: unknown[],
): Promise<T> {
  const res = await fetch(`${JITO_API}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
  });
  if (!res.ok) {
    throw new Error(`Jito HTTP ${res.status}`);
  }
  const json = await res.json();
  if (json?.error) {
    throw new Error(json.error.message || `Jito ${method} falhou`);
  }
  return json.result as T;
}

/** getTipAccounts — live list, else hardcoded mainnet set. */
export async function fetchJitoTipAccounts(): Promise<string[]> {
  try {
    const result = await jitoRpc<string[]>('getTipAccounts', 'getTipAccounts', []);
    if (Array.isArray(result) && result.length > 0) return result;
  } catch (e) {
    console.warn('[Jito] getTipAccounts failed, using fallback', e);
  }
  return [...JITO_TIP_ACCOUNTS_FALLBACK];
}

/**
 * Tip in lamports: max(floor, ~1.5× 50th percentile tip floor).
 * tip_floor values are in SOL.
 */
export async function resolveJitoTipLamports(): Promise<number> {
  try {
    const res = await fetch(JITO_TIP_FLOOR_URL, { method: 'GET' });
    if (res.ok) {
      const data = await res.json();
      const row = Array.isArray(data) ? data[0] : null;
      const p50 = Number(row?.landed_tips_50th_percentile);
      if (Number.isFinite(p50) && p50 > 0) {
        const lamports = Math.ceil(p50 * 1e9 * 1.5);
        return Math.max(JITO_TIP_LAMPORTS_FLOOR, lamports);
      }
    }
  } catch (e) {
    console.warn('[Jito] tip_floor unavailable', e);
  }
  return JITO_TIP_LAMPORTS_FLOOR;
}

export async function buildJitoTipTransaction(params: {
  payer: PublicKey;
  recentBlockhash: string;
  tipLamports: number;
  tipAccount?: PublicKey;
}): Promise<VersionedTransaction> {
  const tipTo =
    params.tipAccount ?? pickRandomTipAccount(await fetchJitoTipAccounts());
  const lamports = Math.max(1_000, Math.floor(params.tipLamports));
  const message = new TransactionMessage({
    payerKey: params.payer,
    recentBlockhash: params.recentBlockhash,
    instructions: [
      SystemProgram.transfer({
        fromPubkey: params.payer,
        toPubkey: tipTo,
        lamports,
      }),
    ],
  }).compileToV0Message();
  return new VersionedTransaction(message);
}

export async function sendJitoBundle(
  signedTxs: VersionedTransaction[],
): Promise<string> {
  if (signedTxs.length < 1 || signedTxs.length > JITO_MAX_BUNDLE_TXS) {
    throw new Error(`Bundle Jito exige 1–${JITO_MAX_BUNDLE_TXS} transações.`);
  }
  const encoded = signedTxs.map((tx) =>
    Buffer.from(tx.serialize()).toString('base64'),
  );
  const bundleId = await jitoRpc<string>('bundles', 'sendBundle', [
    encoded,
    { encoding: 'base64' },
  ]);
  if (!bundleId || typeof bundleId !== 'string') {
    throw new Error('Jito não retornou bundle id.');
  }
  return bundleId;
}

type InflightStatus = 'Invalid' | 'Pending' | 'Failed' | 'Landed';

export async function waitForJitoBundle(params: {
  bundleId: string;
  /** Prefer checking first swap signature on-chain if inflight stays Pending. */
  primarySignature?: string;
  connection?: Connection;
  timeoutMs?: number;
  pollMs?: number;
}): Promise<{ landed: boolean; error?: string }> {
  const timeoutMs = params.timeoutMs ?? 45_000;
  const pollMs = params.pollMs ?? 1_500;
  const started = Date.now();

  while (Date.now() - started < timeoutMs) {
    try {
      const inflight = await jitoRpc<Array<{
        bundle_id: string;
        status: InflightStatus;
        landed_slot?: number;
      } | string>>('getInflightBundleStatuses', 'getInflightBundleStatuses', [
        [params.bundleId],
      ]);

      const entry = Array.isArray(inflight) ? inflight[0] : null;
      const status =
        typeof entry === 'string'
          ? (entry as InflightStatus)
          : entry && typeof entry === 'object'
            ? entry.status
            : null;

      if (status === 'Landed') {
        return { landed: true };
      }
      if (status === 'Failed' || status === 'Invalid') {
        return { landed: false, error: `Bundle Jito ${status.toLowerCase()}.` };
      }
    } catch (e) {
      console.warn('[Jito] getInflightBundleStatuses', e);
    }

    if (params.primarySignature && params.connection) {
      try {
        const { value } = await params.connection.getSignatureStatuses([
          params.primarySignature,
        ]);
        const st = value?.[0];
        if (st?.err) {
          return { landed: false, error: 'Uma perna da cesta falhou on-chain.' };
        }
        if (
          st?.confirmationStatus === 'confirmed' ||
          st?.confirmationStatus === 'finalized'
        ) {
          return { landed: true };
        }
      } catch {
        /* keep polling */
      }
    }

    await new Promise((r) => setTimeout(r, pollMs));
  }

  // Final on-chain check before declaring timeout
  if (params.primarySignature && params.connection) {
    try {
      const { value } = await params.connection.getSignatureStatuses([
        params.primarySignature,
      ]);
      const st = value?.[0];
      if (
        !st?.err &&
        (st?.confirmationStatus === 'confirmed' ||
          st?.confirmationStatus === 'finalized')
      ) {
        return { landed: true };
      }
    } catch {
      /* ignore */
    }
  }

  return {
    landed: false,
    error: 'Bundle enviado mas não confirmado a tempo. Verifique a carteira.',
  };
}

/**
 * Fallback when Jito rejects or never lands: send already-signed swap txs
 * sequentially (no tip). Still one wallet approval session if signAll succeeded.
 */
export async function sendSignedTransactionsSequentially(
  connection: Connection,
  signedSwaps: VersionedTransaction[],
  onSignatureSent?: (sig: string) => void,
  confirm?: { blockhash: string; lastValidBlockHeight: number },
): Promise<{ success: boolean; lastSignature?: string; error?: string }> {
  let lastSignature: string | undefined;
  for (let i = 0; i < signedSwaps.length; i++) {
    const tx = signedSwaps[i]!;
    try {
      const raw = tx.serialize();
      const sig = await connection.sendRawTransaction(raw, {
        skipPreflight: true,
        maxRetries: 3,
      });
      lastSignature = sig;
      try {
        onSignatureSent?.(sig);
      } catch {
        /* ignore */
      }
      const bh =
        confirm ?? (await connection.getLatestBlockhash('confirmed'));
      const conf = await Promise.race([
        connection.confirmTransaction(
          {
            signature: sig,
            blockhash: bh.blockhash,
            lastValidBlockHeight: bh.lastValidBlockHeight,
          },
          'confirmed',
        ),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('CONFIRM_TIMEOUT')), 30_000),
        ),
      ]);
      if ((conf as { value?: { err?: unknown } })?.value?.err) {
        return {
          success: false,
          lastSignature,
          error: `Perna ${i + 1}/${signedSwaps.length} falhou on-chain.`,
        };
      }
    } catch (e: any) {
      return {
        success: false,
        lastSignature,
        error: e?.message || `Falha ao enviar perna ${i + 1}.`,
      };
    }
  }
  return { success: true, lastSignature };
}
