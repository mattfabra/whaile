/**
 * @deprecated Use Privy embedded wallets instead.
 * This module is preserved for rollback purposes only.
 */
import { ethers } from 'ethers';

export interface WalletData {
  address: string;
  mnemonic: string;
  privateKey: string;
}

export class LocalWalletService {
  /**
   * Gera uma nova wallet aleatória
   */
  static generateWallet(): WalletData {
    const wallet = ethers.Wallet.createRandom();
    
    return {
      address: wallet.address,
      mnemonic: wallet.mnemonic?.phrase || '',
      privateKey: wallet.privateKey
    };
  }

  /**
   * Importa wallet a partir de seed phrase
   */
  static importFromMnemonic(mnemonic: string): WalletData {
    try {
      const wallet = ethers.Wallet.fromPhrase(mnemonic);
      
      return {
        address: wallet.address,
        mnemonic: wallet.mnemonic?.phrase || '',
        privateKey: wallet.privateKey
      };
    } catch (error) {
      throw new Error('Seed phrase inválida');
    }
  }

  /**
   * Importa wallet a partir de chave privada
   */
  static importFromPrivateKey(privateKey: string): WalletData {
    try {
      const wallet = new ethers.Wallet(privateKey);
      
      return {
        address: wallet.address,
        mnemonic: '',
        privateKey: wallet.privateKey
      };
    } catch (error) {
      throw new Error('Chave privada inválida');
    }
  }

  /**
   * Cria um signer a partir de chave privada
   */
  static createSigner(privateKey: string, provider: ethers.Provider): ethers.Wallet {
    return new ethers.Wallet(privateKey, provider);
  }

  /**
   * Assina uma mensagem
   */
  static async signMessage(privateKey: string, message: string): Promise<string> {
    const wallet = new ethers.Wallet(privateKey);
    return await wallet.signMessage(message);
  }

  /**
   * Valida se uma seed phrase é válida
   */
  static isValidMnemonic(mnemonic: string): boolean {
    return ethers.Mnemonic.isValidMnemonic(mnemonic);
  }

  /**
   * Valida se um endereço é válido
   */
  static isValidAddress(address: string): boolean {
    return ethers.isAddress(address);
  }
}
