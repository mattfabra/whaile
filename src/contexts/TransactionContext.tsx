import React, { createContext, useContext, useState, ReactNode } from 'react';
import { TransactionService, TransactionRequest, TransactionResponse } from '@/services/wallet/transactionService';
import { useUnifiedWallet } from './UnifiedWalletContext';
import { useNetwork } from './NetworkContext';
import { useToast } from '@/hooks/use-toast';
import { ethers } from 'ethers';

interface TransactionContextType {
  pendingTransactions: TransactionResponse[];
  sendTransaction: (tx: TransactionRequest) => Promise<TransactionResponse>;
  isTransacting: boolean;
}

const TransactionContext = createContext<TransactionContextType | undefined>(undefined);

interface TransactionProviderProps {
  children: ReactNode;
}

export const TransactionProvider: React.FC<TransactionProviderProps> = ({ children }) => {
  const { signer, address } = useUnifiedWallet();
  const { currentNetworkKey } = useNetwork();
  const { toast } = useToast();
  
  const [pendingTransactions, setPendingTransactions] = useState<TransactionResponse[]>([]);
  const [isTransacting, setIsTransacting] = useState(false);

  const sendTransaction = async (tx: TransactionRequest): Promise<TransactionResponse> => {
    if (!signer || !address) {
      throw new Error('Wallet não conectada');
    }

    if (!(signer instanceof ethers.Wallet)) {
      throw new Error('Tipo de signer não suportado');
    }

    setIsTransacting(true);
    try {
      // Send transaction
      const txResponse = await TransactionService.sendTransaction(
        signer,
        tx,
        currentNetworkKey
      );

      // Add to pending transactions
      setPendingTransactions(prev => [...prev, txResponse]);

      toast({
        title: 'Transação enviada',
        description: `Hash: ${TransactionService.formatAddress(txResponse.hash, 6)}`
      });

      // Wait for confirmation in background
      TransactionService.waitForTransaction(txResponse.hash, 1, currentNetworkKey)
        .then((receipt) => {
          // Remove from pending
          setPendingTransactions(prev => 
            prev.filter(t => t.hash !== txResponse.hash)
          );

          if (receipt.status === 1) {
            toast({
              title: 'Transação confirmada',
              description: `Block: ${receipt.blockNumber}`
            });
          } else {
            toast({
              title: 'Transação falhou',
              description: 'A transação foi revertida',
              variant: 'destructive'
            });
          }
        })
        .catch((error) => {
          console.error('Error waiting for transaction:', error);
          setPendingTransactions(prev => 
            prev.filter(t => t.hash !== txResponse.hash)
          );
        });

      return txResponse;
    } catch (error: any) {
      console.error('Error sending transaction:', error);
      toast({
        title: 'Erro na transação',
        description: error.message || 'Falha ao enviar transação',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setIsTransacting(false);
    }
  };

  const value: TransactionContextType = {
    pendingTransactions,
    sendTransaction,
    isTransacting
  };

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
};

export const useTransaction = (): TransactionContextType => {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error('useTransaction must be used within TransactionProvider');
  }
  return context;
};
