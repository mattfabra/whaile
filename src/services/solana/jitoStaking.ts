/**
 * Premium Staking via Jito (jitoSOL)
 * Uses Jupiter swap SOL ↔ jitoSOL for deposit/withdraw.
 * Instant unstaking via Jupiter swap (no waiting period).
 */
import { Connection, PublicKey, LAMPORTS_PER_SOL, VersionedTransaction } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';

const JITOSOL_MINT = 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn';
const SOL_MINT = 'So11111111111111111111111111111111111111112';

const SUPABASE_URL = 'https://ugbpfywxmeiiouwjoowz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc';

async function callJupiterProxy(endpoint: string, params: Record<string, any>): Promise<any> {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/jupiter-proxy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({ endpoint, params }),
  });
  const data = await response.json();
  if (!response.ok || data?.error) throw new Error(data?.error || `Proxy error ${response.status}`);
  return data;
}

const parseTokenAmount = (tokenAmount: any, fallbackDecimals = 9): number => {
  const decimals = Number.isFinite(Number(tokenAmount?.decimals)) ? Number(tokenAmount.decimals) : fallbackDecimals;
  const rawAmount = typeof tokenAmount?.amount === 'string'
    ? tokenAmount.amount
    : tokenAmount?.amount != null
      ? String(tokenAmount.amount)
      : '';

  if (rawAmount) {
    const normalized = rawAmount.replace(/^0+/, '') || '0';
    if (normalized === '0') return 0;
    const padded = normalized.padStart(decimals + 1, '0');
    const whole = padded.slice(0, -decimals) || '0';
    const fraction = padded.slice(-decimals).replace(/0+$/, '');
    return Number(fraction ? `${whole}.${fraction}` : whole);
  }

  const uiAmountString = tokenAmount?.uiAmountString;
  if (typeof uiAmountString === 'string' && uiAmountString.trim() !== '') {
    const parsed = Number(uiAmountString);
    if (Number.isFinite(parsed)) return parsed;
  }

  const uiAmount = Number(tokenAmount?.uiAmount);
  return Number.isFinite(uiAmount) ? uiAmount : 0;
};

export const jitoStaking = {
  async getExchangeRate(connection: Connection): Promise<number> {
    try {
      const data = await callJupiterProxy('price', { ids: JITOSOL_MINT, vsToken: SOL_MINT });
      const price = data?.data?.[JITOSOL_MINT]?.price;
      return price ? Number(price) : 1.03;
    } catch {
      return 1.03;
    }
  },

  async getBalance(connection: Connection, walletAddress: string): Promise<{ tokenBalance: number; solEquivalent: number }> {
    try {
      const owner = new PublicKey(walletAddress);
      const targetMint = JITOSOL_MINT;
      const accountGroups = await Promise.all([
        connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID }),
        connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_2022_PROGRAM_ID }),
      ]);

      let tokenBalance = 0;
      for (const group of accountGroups) {
        for (const acc of group.value) {
          const info = (acc.account.data as any)?.parsed?.info;
          const mint = info?.mint;
          if (mint === targetMint) tokenBalance += parseTokenAmount(info?.tokenAmount, 9);
        }
      }

      if (tokenBalance > 0) {
        console.log(`[jitoStaking] Found jitoSOL balance: ${tokenBalance}`);
      }
      const rate = await this.getExchangeRate(connection);
      return { tokenBalance, solEquivalent: tokenBalance * rate };
    } catch (e) {
      console.warn('[jitoStaking] getBalance failed', e);
      return { tokenBalance: 0, solEquivalent: 0 };
    }
  },

  async deposit(
    connection: Connection,
    signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>,
    walletAddress: string,
    amountSOL: number,
    onSignatureSent?: (sig: string) => void,
  ): Promise<string> {
    const lamports = Math.floor(amountSOL * LAMPORTS_PER_SOL);

    const quote = await callJupiterProxy('quote', {
      inputMint: SOL_MINT,
      outputMint: JITOSOL_MINT,
      amount: lamports.toString(),
      slippageBps: 100,
    });

    const swapData = await callJupiterProxy('swap', {
      quoteResponse: quote,
      userPublicKey: walletAddress,
      wrapAndUnwrapSol: true,
    });

    const txBuf = Buffer.from(swapData.swapTransaction, 'base64');
    const tx = VersionedTransaction.deserialize(txBuf);
    const signedTx = await signTransaction(tx);
    const rawTx = signedTx.serialize();
    const txId = await connection.sendRawTransaction(rawTx, { skipPreflight: false });

    try { onSignatureSent?.(txId); } catch (e) { console.warn('[jitoStaking] onSignatureSent cb error:', e); }

    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const status = await connection.getSignatureStatuses([txId]);
      const s = status?.value?.[0];
      if (s?.confirmationStatus === 'confirmed' || s?.confirmationStatus === 'finalized') {
        if (s.err) throw new Error('Transação falhou na rede');
        return txId;
      }
    }
    return txId;
  },

  async withdraw(
    connection: Connection,
    signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>,
    walletAddress: string,
    amountSOL: number,
    signAndSend?: (tx: VersionedTransaction) => Promise<string>,
    tokenAmount?: number,
    exactSolOut?: boolean,
    forceFullBalance?: boolean,
    onSignatureSent?: (sig: string) => void,
  ): Promise<string> {
    // Read on-chain balance once for clamping/dust checks
    let tokenBalanceLamports = 0;
    try {
      const { tokenBalance } = await this.getBalance(connection, walletAddress);
      tokenBalanceLamports = Math.floor(tokenBalance * LAMPORTS_PER_SOL);
    } catch (e) {
      console.warn('[jitoStaking] balance read failed', e);
    }

    const MIN_LAMPORTS = 1_000_000;
    let quote: any;

    // ────── FORCE FULL BALANCE: manual button always withdraws 100% on-chain ──────
    if (forceFullBalance) {
      if (tokenBalanceLamports < MIN_LAMPORTS) {
        throw new Error('Saldo de jitoSOL insuficiente para resgate (dust).');
      }
      console.log(`[jitoStaking] forceFullBalance — using full ${tokenBalanceLamports} lamports of jitoSOL`);
      quote = await callJupiterProxy('quote', {
        inputMint: JITOSOL_MINT,
        outputMint: SOL_MINT,
        amount: tokenBalanceLamports.toString(),
        slippageBps: 500,
      });
    }

    // ────── EXACT-OUT path: user wants EXACTLY `amountSOL` SOL out, zero dust ──────
    if (!quote && exactSolOut && amountSOL > 0 && (!tokenAmount || tokenAmount <= 0)) {
      const exactSolLamports = Math.floor(amountSOL * LAMPORTS_PER_SOL);
      console.log(`[jitoStaking] ExactOut withdraw — requesting ${exactSolLamports} lamports SOL out`);
      quote = await callJupiterProxy('quote', {
        inputMint: JITOSOL_MINT,
        outputMint: SOL_MINT,
        amount: exactSolLamports.toString(),
        slippageBps: 500,
        swapMode: 'ExactOut',
      });

      // Validate that the required input does not exceed user's balance
      const requiredIn = Number(quote?.inAmount || quote?.inputAmount || 0);
      if (requiredIn > 0 && tokenBalanceLamports > 0 && requiredIn > tokenBalanceLamports) {
        console.warn(`[jitoStaking] ExactOut needs ${requiredIn} jitoSOL lamports but user has ${tokenBalanceLamports}. Falling back to ExactIn full withdraw.`);
        quote = null; // fall through to ExactIn below
      }
    }

    // ────── EXACT-IN path: compute jitoSOL input, used for full withdraw or fallback ──────
    if (!quote) {
      let jitosolLamports: number;
      if (tokenAmount && tokenAmount > 0) {
        jitosolLamports = Math.floor(tokenAmount * LAMPORTS_PER_SOL);
      } else {
        const rate = await this.getExchangeRate(connection);
        jitosolLamports = Math.floor((amountSOL / rate) * LAMPORTS_PER_SOL);
      }

      if (tokenBalanceLamports > 0 && jitosolLamports > tokenBalanceLamports) {
        console.log(`[jitoStaking] Clamping ${jitosolLamports} → ${tokenBalanceLamports} (on-chain balance)`);
        jitosolLamports = tokenBalanceLamports;
      }

      if (jitosolLamports < MIN_LAMPORTS) {
        throw new Error('Valor muito pequeno para resgate via swap (mínimo ~0.001 jitoSOL). A posição residual é dust e não compensa o custo de rede.');
      }

      quote = await callJupiterProxy('quote', {
        inputMint: JITOSOL_MINT,
        outputMint: SOL_MINT,
        amount: jitosolLamports.toString(),
        slippageBps: 500,
      });
    }

    const swapData = await callJupiterProxy('swap', {
      quoteResponse: quote,
      userPublicKey: walletAddress,
      wrapAndUnwrapSol: true,
    });

    const txBuf = Buffer.from(swapData.swapTransaction, 'base64');
    const tx = VersionedTransaction.deserialize(txBuf);

    if (signAndSend) {
      // Preferred: single-step sign+send. Wallet already submitted; return immediately.
      return await signAndSend(tx);
    }

    const signedTx = await signTransaction(tx);
    const rawTx = signedTx.serialize();
    const txId = await connection.sendRawTransaction(rawTx, { skipPreflight: false });
    try { onSignatureSent?.(txId); } catch (e) { console.warn('[jitoStaking] withdraw onSignatureSent cb error:', e); }

    // Quick confirmation poll (max 12s) — don't block UX waiting for finalized state
    for (let i = 0; i < 6; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const status = await connection.getSignatureStatuses([txId]);
      const s = status?.value?.[0];
      if (s?.confirmationStatus === 'confirmed' || s?.confirmationStatus === 'finalized') {
        if (s.err) throw new Error('Transação falhou na rede');
        return txId;
      }
    }
    return txId;
  }
};
