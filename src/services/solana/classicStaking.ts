/**
 * Classic Staking via SolBlaze (bSOL)
 * Uses Jupiter swap SOL bSOL for deposit/withdraw instead of SPL Stake Pool SDK
 * to avoid "invalid account data" errors from SDK version incompatibility.
 */
import { Connection, PublicKey, LAMPORTS_PER_SOL, VersionedTransaction } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { getLstExchangeRate } from './lstExchangeRate';

const BSOL_MINT = 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1';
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

export const classicStaking = {
  async getExchangeRate(connection: Connection): Promise<number> {
    // Cotação resiliente: cache curto + última cotação válida.
    // Nunca cai para um valor fixo defasado, que encolheria a posição exibida.
    return getLstExchangeRate(BSOL_MINT, 1.3);
  },

  async getBalance(connection: Connection, walletAddress: string): Promise<{ tokenBalance: number; solEquivalent: number }> {
    try {
      const owner = new PublicKey(walletAddress);
      const targetMint = BSOL_MINT;
      const accountGroups = await Promise.all([
        connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID }),
        connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_2022_PROGRAM_ID }),
      ]);

      let tokenBalance = 0;
      for (const group of accountGroups) {
        for (const acc of group.value) {
          const info = (acc.account.data as any)?.parsed?.info;
          const mint = info?.mint;
          const uiAmount = info?.tokenAmount?.uiAmount;
          if (mint === targetMint && typeof uiAmount === 'number') tokenBalance += uiAmount;
        }
      }

      if (tokenBalance > 0) {
        console.log(`[classicStaking] Found bSOL balance: ${tokenBalance}`);
      }
      const rate = await this.getExchangeRate(connection);
      return { tokenBalance, solEquivalent: tokenBalance * rate };
    } catch (e) {
      console.warn('[classicStaking] getBalance failed', e);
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

    // Get quote: SOL bSOL
    const quote = await callJupiterProxy('quote', {
      inputMint: SOL_MINT,
      outputMint: BSOL_MINT,
      amount: lamports.toString(),
      slippageBps: 100,
    });

    // Get swap transaction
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

    // Notify caller as soon as signature is on the network so UI can dismiss
    // the modal and switch to a background "Enviando à rede" toast.
    try { onSignatureSent?.(txId); } catch (e) { console.warn('[classicStaking] onSignatureSent cb error:', e); }

    // Só declara sucesso após confirmed/finalized — timeout não é sucesso.
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const status = await connection.getSignatureStatuses([txId]);
      const s = status?.value?.[0];
      if (s?.confirmationStatus === 'confirmed' || s?.confirmationStatus === 'finalized') {
        if (s.err) throw new Error('Transação falhou na rede');
        return txId;
      }
    }
    throw new Error(`Transação enviada mas ainda não confirmada. Não tente de novo agora. Assinatura: ${txId}`);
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
      console.warn('[classicStaking] balance read failed', e);
    }

    const MIN_LAMPORTS = 1_000_000;
    let quote: any;

    // FORCE FULL BALANCE: manual button always withdraws 100% on-chain
    if (forceFullBalance) {
      if (tokenBalanceLamports < MIN_LAMPORTS) {
        throw new Error('Saldo de bSOL insuficiente para resgate (dust).');
      }
      console.log(`[classicStaking] forceFullBalance — using full ${tokenBalanceLamports} lamports of bSOL`);
      quote = await callJupiterProxy('quote', {
        inputMint: BSOL_MINT,
        outputMint: SOL_MINT,
        amount: tokenBalanceLamports.toString(),
        slippageBps: 500,
      });
    }

    // EXACT-OUT path: user wants EXACTLY `amountSOL` SOL out, zero dust
    if (!quote && exactSolOut && amountSOL > 0 && (!tokenAmount || tokenAmount <= 0)) {
      const exactSolLamports = Math.floor(amountSOL * LAMPORTS_PER_SOL);
      console.log(`[classicStaking] ExactOut withdraw — requesting ${exactSolLamports} lamports SOL out`);
      quote = await callJupiterProxy('quote', {
        inputMint: BSOL_MINT,
        outputMint: SOL_MINT,
        amount: exactSolLamports.toString(),
        slippageBps: 500,
        swapMode: 'ExactOut',
      });

      const requiredIn = Number(quote?.inAmount || quote?.inputAmount || 0);
      if (requiredIn > 0 && tokenBalanceLamports > 0 && requiredIn > tokenBalanceLamports) {
        console.warn(`[classicStaking] ExactOut needs ${requiredIn} bSOL lamports but user has ${tokenBalanceLamports}. Falling back to ExactIn full withdraw.`);
        quote = null;
      }
    }

    // EXACT-IN path
    if (!quote) {
      let bsolLamports: number;
      if (tokenAmount && tokenAmount > 0) {
        bsolLamports = Math.floor(tokenAmount * LAMPORTS_PER_SOL);
      } else {
        const rate = await this.getExchangeRate(connection);
        bsolLamports = Math.floor((amountSOL / rate) * LAMPORTS_PER_SOL);
      }

      if (tokenBalanceLamports > 0 && bsolLamports > tokenBalanceLamports) {
        console.log(`[classicStaking] Clamping ${bsolLamports} → ${tokenBalanceLamports} (on-chain balance)`);
        bsolLamports = tokenBalanceLamports;
      }

      if (bsolLamports < MIN_LAMPORTS) {
        throw new Error('Valor muito pequeno para resgate via swap (mínimo ~0.001 bSOL). A posição residual é dust e não compensa o custo de rede.');
      }

      quote = await callJupiterProxy('quote', {
        inputMint: BSOL_MINT,
        outputMint: SOL_MINT,
        amount: bsolLamports.toString(),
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
    try { onSignatureSent?.(txId); } catch (e) { console.warn('[classicStaking] withdraw onSignatureSent cb error:', e); }

    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const status = await connection.getSignatureStatuses([txId]);
      const s = status?.value?.[0];
      if (s?.confirmationStatus === 'confirmed' || s?.confirmationStatus === 'finalized') {
        if (s.err) throw new Error('Transação falhou na rede');
        return txId;
      }
    }
    throw new Error(`Resgate enviado mas ainda não confirmado. Não tente de novo agora. Assinatura: ${txId}`);
  }
};
