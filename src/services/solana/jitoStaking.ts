import { Connection, PublicKey, Transaction, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress, getAccount } from '@solana/spl-token';
import * as StakePoolProgram from '@solana/spl-stake-pool';

const JITO_STAKE_POOL = new PublicKey('Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb');
const JITOSOL_MINT = new PublicKey('J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn');

export const jitoStaking = {
  async getExchangeRate(connection: Connection): Promise<number> {
    try {
      const stakePool = await StakePoolProgram.getStakePoolAccount(connection, JITO_STAKE_POOL);
      const totalLamports = Number(stakePool.account.data.totalLamports);
      const poolTokenSupply = Number(stakePool.account.data.poolTokenSupply);
      if (poolTokenSupply === 0) return 1;
      return totalLamports / poolTokenSupply;
    } catch (error) {
      console.error('Error fetching Jito exchange rate:', error);
      return 1;
    }
  },

  async getBalance(connection: Connection, walletAddress: string): Promise<{ tokenBalance: number; solEquivalent: number }> {
    try {
      const owner = new PublicKey(walletAddress);
      const ata = await getAssociatedTokenAddress(JITOSOL_MINT, owner);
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
      JITO_STAKE_POOL,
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
      JITO_STAKE_POOL,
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
