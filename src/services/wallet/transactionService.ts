import { ethers } from 'ethers';
import { getNetworkService } from './networkService';

export interface TransactionRequest {
  to: string;
  value?: string; // in ETH
  data?: string;
  gasLimit?: string;
  gasPrice?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
}

export interface TransactionResponse {
  hash: string;
  from: string;
  to: string | null;
  value: string;
  gasLimit: string;
  gasPrice?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  nonce: number;
  data: string;
  chainId: number;
}

export interface TransactionReceipt {
  hash: string;
  from: string;
  to: string | null;
  contractAddress: string | null;
  status: number;
  blockNumber: number;
  blockHash: string;
  gasUsed: string;
  effectiveGasPrice: string;
  transactionIndex: number;
}

export interface GasFeeEstimate {
  gasLimit: string;
  gasPrice?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  estimatedCost: string; // in ETH
  estimatedCostUSD?: string;
}

export class TransactionService {
  /**
   * Estima o gas necessário para uma transação
   */
  static async estimateGas(
    from: string,
    tx: TransactionRequest,
    networkKey?: string
  ): Promise<string> {
    const networkService = getNetworkService();
    const provider = await networkService.getProvider(networkKey);

    try {
      // Check balance first
      const balance = await provider.getBalance(from);
      const value = tx.value ? ethers.parseEther(tx.value) : BigInt(0);
      
      if (balance < value) {
        throw new Error('Saldo insuficiente para a transação');
      }

      const gasLimit = await provider.estimateGas({
        from,
        to: tx.to,
        value: value > 0 ? value : undefined,
        data: tx.data
      });

      // Add 20% buffer to gas estimate
      const bufferedGas = (gasLimit * BigInt(120)) / BigInt(100);
      return bufferedGas.toString();
    } catch (error: any) {
      console.error('Error estimating gas:', error);
      
      // Return safer defaults based on transaction type
      if (tx.data && tx.data !== '0x') {
        return '100000'; // Contract interaction
      }
      return '21000'; // Simple ETH transfer
    }
  }

  /**
   * Obtém as taxas de gas atuais
   */
  static async getGasFees(networkKey?: string): Promise<GasFeeEstimate> {
    const networkService = getNetworkService();
    const provider = await networkService.getProvider(networkKey);
    const network = networkKey ? 
      networkService.getNetworkByChainId(await provider.getNetwork().then(n => Number(n.chainId))) || networkService.getCurrentNetwork()
      : networkService.getCurrentNetwork();

    try {
      const feeData = await provider.getFeeData();
      
      // EIP-1559 support (Ethereum mainnet, etc)
      if (feeData.maxFeePerGas && feeData.maxPriorityFeePerGas) {
        const gasLimit = '21000'; // Default for simple transfer
        const maxFeePerGas = feeData.maxFeePerGas;
        const estimatedCost = ethers.formatEther(
          BigInt(gasLimit) * maxFeePerGas
        );

        return {
          gasLimit,
          maxFeePerGas: ethers.formatUnits(maxFeePerGas, 'gwei'),
          maxPriorityFeePerGas: ethers.formatUnits(feeData.maxPriorityFeePerGas, 'gwei'),
          estimatedCost
        };
      }
      
      // Legacy gas price
      const gasPrice = feeData.gasPrice || BigInt(0);
      const gasLimit = '21000';
      const estimatedCost = ethers.formatEther(BigInt(gasLimit) * gasPrice);

      return {
        gasLimit,
        gasPrice: ethers.formatUnits(gasPrice, 'gwei'),
        estimatedCost
      };
    } catch (error) {
      console.error('Error getting gas fees:', error);
      throw new Error('Failed to get gas fees');
    }
  }

  /**
   * Envia uma transação assinada
   */
  static async sendTransaction(
    signer: ethers.Wallet,
    tx: TransactionRequest,
    networkKey?: string
  ): Promise<TransactionResponse> {
    if (!signer.provider) {
      throw new Error('Signer must be connected to a provider');
    }

    // Validate network match
    const networkService = getNetworkService();
    const expectedNetwork = networkKey || networkService.getCurrentNetworkKey();
    const signerNetwork = await signer.provider.getNetwork();
    const expectedNetworkConfig = networkService.getNetworkByChainId(
      networkService.getCurrentNetwork().chainId
    );

    if (expectedNetworkConfig && Number(signerNetwork.chainId) !== expectedNetworkConfig.chainId) {
      throw new Error(
        `Network mismatch: Signer is on chain ${signerNetwork.chainId}, expected ${expectedNetworkConfig.chainId}`
      );
    }

    // Validate address
    if (!ethers.isAddress(tx.to)) {
      throw new Error('Endereço de destino inválido');
    }

    try {
      const txRequest: ethers.TransactionRequest = {
        to: tx.to,
        value: tx.value ? ethers.parseEther(tx.value) : undefined,
        data: tx.data,
        gasLimit: tx.gasLimit ? BigInt(tx.gasLimit) : undefined,
      };

      // Add gas price or EIP-1559 fees
      if (tx.maxFeePerGas && tx.maxPriorityFeePerGas) {
        txRequest.maxFeePerGas = ethers.parseUnits(tx.maxFeePerGas, 'gwei');
        txRequest.maxPriorityFeePerGas = ethers.parseUnits(tx.maxPriorityFeePerGas, 'gwei');
      } else if (tx.gasPrice) {
        txRequest.gasPrice = ethers.parseUnits(tx.gasPrice, 'gwei');
      }

      const txResponse = await signer.sendTransaction(txRequest);

      return {
        hash: txResponse.hash,
        from: txResponse.from,
        to: txResponse.to || null,
        value: ethers.formatEther(txResponse.value),
        gasLimit: txResponse.gasLimit.toString(),
        gasPrice: txResponse.gasPrice ? ethers.formatUnits(txResponse.gasPrice, 'gwei') : undefined,
        maxFeePerGas: txResponse.maxFeePerGas ? ethers.formatUnits(txResponse.maxFeePerGas, 'gwei') : undefined,
        maxPriorityFeePerGas: txResponse.maxPriorityFeePerGas ? ethers.formatUnits(txResponse.maxPriorityFeePerGas, 'gwei') : undefined,
        nonce: txResponse.nonce,
        data: txResponse.data,
        chainId: Number(txResponse.chainId)
      };
    } catch (error: any) {
      console.error('Error sending transaction:', error);
      
      // Parse common errors
      if (error.code === 'INSUFFICIENT_FUNDS') {
        throw new Error('Saldo insuficiente para a transação');
      } else if (error.code === 'NONCE_EXPIRED') {
        throw new Error('Transação expirada. Tente novamente.');
      } else if (error.code === 'REPLACEMENT_UNDERPRICED') {
        throw new Error('Gas price muito baixo. Aumente o gas.');
      }
      
      throw new Error(error.message || 'Falha ao enviar transação');
    }
  }

  /**
   * Aguarda confirmação da transação
   */
  static async waitForTransaction(
    txHash: string,
    confirmations: number = 1,
    networkKey?: string
  ): Promise<TransactionReceipt> {
    const networkService = getNetworkService();
    const provider = await networkService.getProvider(networkKey);

    try {
      const receipt = await provider.waitForTransaction(txHash, confirmations);
      
      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      return {
        hash: receipt.hash,
        from: receipt.from,
        to: receipt.to || null,
        contractAddress: receipt.contractAddress || null,
        status: receipt.status || 0,
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        gasUsed: receipt.gasUsed.toString(),
        effectiveGasPrice: ethers.formatUnits(receipt.gasPrice, 'gwei'),
        transactionIndex: receipt.index
      };
    } catch (error) {
      console.error('Error waiting for transaction:', error);
      throw new Error('Failed to confirm transaction');
    }
  }

  /**
   * Obtém o recibo de uma transação
   */
  static async getTransactionReceipt(
    txHash: string,
    networkKey?: string
  ): Promise<TransactionReceipt | null> {
    const networkService = getNetworkService();
    const provider = await networkService.getProvider(networkKey);

    try {
      const receipt = await provider.getTransactionReceipt(txHash);
      
      if (!receipt) {
        return null;
      }

      return {
        hash: receipt.hash,
        from: receipt.from,
        to: receipt.to || null,
        contractAddress: receipt.contractAddress || null,
        status: receipt.status || 0,
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        gasUsed: receipt.gasUsed.toString(),
        effectiveGasPrice: ethers.formatUnits(receipt.gasPrice, 'gwei'),
        transactionIndex: receipt.index
      };
    } catch (error) {
      console.error('Error getting transaction receipt:', error);
      return null;
    }
  }

  /**
   * Obtém detalhes de uma transação
   */
  static async getTransaction(
    txHash: string,
    networkKey?: string
  ): Promise<TransactionResponse | null> {
    const networkService = getNetworkService();
    const provider = await networkService.getProvider(networkKey);

    try {
      const tx = await provider.getTransaction(txHash);
      
      if (!tx) {
        return null;
      }

      return {
        hash: tx.hash,
        from: tx.from,
        to: tx.to || null,
        value: ethers.formatEther(tx.value),
        gasLimit: tx.gasLimit.toString(),
        gasPrice: tx.gasPrice ? ethers.formatUnits(tx.gasPrice, 'gwei') : undefined,
        maxFeePerGas: tx.maxFeePerGas ? ethers.formatUnits(tx.maxFeePerGas, 'gwei') : undefined,
        maxPriorityFeePerGas: tx.maxPriorityFeePerGas ? ethers.formatUnits(tx.maxPriorityFeePerGas, 'gwei') : undefined,
        nonce: tx.nonce,
        data: tx.data,
        chainId: Number(tx.chainId)
      };
    } catch (error) {
      console.error('Error getting transaction:', error);
      return null;
    }
  }

  /**
   * Cancela uma transação pendente (enviando com gas mais alto)
   */
  static async cancelTransaction(
    signer: ethers.Wallet,
    nonce: number,
    networkKey?: string
  ): Promise<TransactionResponse> {
    try {
      const feeData = await this.getGasFees(networkKey);
      
      // Send a 0 ETH transaction to yourself with higher gas
      const txRequest: TransactionRequest = {
        to: signer.address,
        value: '0',
        gasLimit: '21000'
      };

      // Increase gas price by 10%
      if (feeData.maxFeePerGas && feeData.maxPriorityFeePerGas) {
        const maxFee = parseFloat(feeData.maxFeePerGas) * 1.1;
        const priorityFee = parseFloat(feeData.maxPriorityFeePerGas) * 1.1;
        txRequest.maxFeePerGas = maxFee.toString();
        txRequest.maxPriorityFeePerGas = priorityFee.toString();
      } else if (feeData.gasPrice) {
        const gasPrice = parseFloat(feeData.gasPrice) * 1.1;
        txRequest.gasPrice = gasPrice.toString();
      }

      return await this.sendTransaction(signer, txRequest, networkKey);
    } catch (error) {
      console.error('Error cancelling transaction:', error);
      throw new Error('Failed to cancel transaction');
    }
  }

  /**
   * Valida um endereço Ethereum
   */
  static isValidAddress(address: string): boolean {
    try {
      return ethers.isAddress(address);
    } catch {
      return false;
    }
  }

  /**
   * Formata um endereço para exibição
   */
  static formatAddress(address: string, chars: number = 4): string {
    if (!address) return '';
    return `${address.substring(0, chars + 2)}...${address.substring(address.length - chars)}`;
  }
}
