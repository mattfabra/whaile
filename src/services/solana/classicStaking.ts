import { Connection, PublicKey, Transaction, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress, getAccount } from '@solana/spl-token';
import * as StakePoolProgram from '@solana/spl-stake-pool';

// SolBlaze — SPL Stake Pool padrão, totalmente compatível com @solana/spl-stake-pool
const SOLBLAZE_STAKE_POOL = new PublicKey('stk9ApL5HeVAwPLr3TLhDXdZS8ptVu7zp6ov8HFDuMi');
const BSOL_MINT = new PublicKey('bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1');

export const classicStaking = {
  async getExchangeRate(connection: Connection): Promise<number> {
    try {
      const stakePool = await StakePoolProgram.getStakePoolAccount(connection, SOLBLAZE_STAKE_POOL);
      const totalLamports = Number(stakePool.account.data.totalLamports);
      const poolTokenSupply = Number(stakePool.account.data.poolTokenSupply);
      if (poolTokenSupply === 0) return 1;
      return totalLamports / poolTokenSupply;
    } catch (error) {
      console.error('Error fetching SolBlaze exchange rate:', error);
      return 1;
    }
  },

  async getBalance(connection: Connection, walletAddress: string): Promise<{ tokenBalance: number; solEquivalent: number }> {
    try {
      const owner = new PublicKey(walletAddress);
      const ata = await getAssociatedTokenAddress(BSOL_MINT, owner);
      const account = await getAccount(connection, ata);
      const tokenBalance = Number(account.amount) / LAMPORTS_PER_SOL;
      const rate = await this.getExchangeRate(connection);
      return { tokenBalance, solEquivalent: tokenBalance * rate };
    } catch {
      return { tokenBalance: 0, solEquivalent: 0 };
    }
  },

  async deposit(
    connection: Connection,
    signTransaction: (tx: Transaction) => Promise<Transaction>,
    walletAddress: string,
    amountSOL: number
  ): Promise<string> {
    const wallet = new PublicKey(walletAddress);
    const lamports = Math.floor(amountSOL * LAMPORTS_PER_SOL);

    const { instructions, signers } = await StakePoolProgram.depositSol(
      connection,
      SOLBLAZE_STAKE_POOL,
      wallet,
      lamports,
      undefined,
      wallet
    );

    const tx = new Transaction().add(...instructions);
    tx.feePayer = wallet;
    const { blockhash } = await connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;

    if (signers.length > 0) {
      tx.partialSign(...signers);
    }

    const signedTx = await signTransaction(tx);
    const rawTx = signedTx.serialize();
    const txId = await connection.sendRawTransaction(rawTx, { skipPreflight: false });
    await connection.confirmTransaction(txId, 'confirmed');
    return txId;
  },

  async withdraw(
    connection: Connection,
    signTransaction: (tx: Transaction) => Promise<Transaction>,
    walletAddress: string,
    amountSOL: number
  ): Promise<string> {
    const wallet = new PublicKey(walletAddress);
    const rate = await this.getExchangeRate(connection);
    const tokenAmount = Math.floor((amountSOL / rate) * LAMPORTS_PER_SOL);

    const { instructions, signers } = await StakePoolProgram.withdrawSol(
      connection,
      SOLBLAZE_STAKE_POOL,
      wallet,
      wallet,
      tokenAmount,
      undefined
    );

    const tx = new Transaction().add(...instructions);
    tx.feePayer = wallet;
    const { blockhash } = await connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;

    if (signers.length > 0) {
      tx.partialSign(...signers);
    }

    const signedTx = await signTransaction(tx);
    const rawTx = signedTx.serialize();
    const txId = await connection.sendRawTransaction(rawTx, { skipPreflight: false });
    await connection.confirmTransaction(txId, 'confirmed');
    return txId;
  }
};
