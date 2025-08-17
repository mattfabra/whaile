import { useState, useCallback } from 'react';
import { queryAlfred } from '@/services/alfred/alfredService';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface TransactionConfirmation {
  action: string;
  details: Record<string, any>;
  onConfirm: () => void;
  onCancel: () => void;
}

export const useAlfredChat = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Olá! Sou o Alfred AI, seu assistente da WhAiLe. Como posso ajudá-lo hoje?',
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(true);
  const [pendingConfirmation, setPendingConfirmation] = useState<TransactionConfirmation | null>(null);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await queryAlfred(text.trim());
      
      if (response.reply) {
        const alfredResponse = response.reply;
        
        const alfredMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: alfredResponse,
          isUser: false,
          timestamp: new Date(),
        };

        setMessages(prev => [...prev, alfredMessage]);

        // Check if the response requires transaction confirmation
        if (isTransactionResponse(alfredResponse)) {
          const confirmation = parseTransactionConfirmation(alfredResponse, text.trim());
          setPendingConfirmation(confirmation);
        }
      } else if (response.error) {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: `Erro: ${response.error}`,
          isUser: false,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Erro ao comunicar com Alfred:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Desculpe, ocorreu um erro. Tente novamente em alguns momentos.',
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const toggleMinimized = useCallback(() => {
    setIsMinimized(prev => !prev);
  }, []);

  const clearConfirmation = useCallback(() => {
    setPendingConfirmation(null);
  }, []);

  return {
    messages,
    isLoading,
    isMinimized,
    pendingConfirmation,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
  };
};

function isTransactionResponse(response: string): boolean {
  const transactionKeywords = [
    'confirmar',
    'stake',
    'swap',
    'trocar',
    'emprestar',
    'lending',
    'borrowing',
    'seguro',
    'transação'
  ];
  
  const lowerResponse = response.toLowerCase();
  return transactionKeywords.some(keyword => lowerResponse.includes(keyword)) &&
         lowerResponse.includes('você quer');
}

function parseTransactionConfirmation(response: string, originalMessage: string): TransactionConfirmation {
  return {
    action: extractAction(originalMessage),
    details: extractDetails(originalMessage),
    onConfirm: () => {
      console.log('Transação confirmada:', originalMessage);
      // Here you would integrate with actual transaction logic
    },
    onCancel: () => {
      console.log('Transação cancelada');
    },
  };
}

function extractAction(message: string): string {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('stake')) return 'Staking';
  if (lowerMessage.includes('swap') || lowerMessage.includes('trocar')) return 'Swap';
  if (lowerMessage.includes('emprestar') || lowerMessage.includes('lending')) return 'Lending';
  if (lowerMessage.includes('borrowing') || lowerMessage.includes('pegar emprestado')) return 'Borrowing';
  if (lowerMessage.includes('seguro')) return 'Seguro P2P';
  
  return 'Transação';
}

function extractDetails(message: string): Record<string, any> {
  const details: Record<string, any> = {};
  
  // Extract amount and currency
  const amountMatch = message.match(/(\d+\.?\d*)\s*(eth|btc|usdt|usdc|bnb)/i);
  if (amountMatch) {
    details.amount = amountMatch[1];
    details.currency = amountMatch[2].toUpperCase();
  }
  
  // Extract time period
  const timeMatch = message.match(/(\d+)\s*(dias?|meses?|anos?)/i);
  if (timeMatch) {
    details.period = `${timeMatch[1]} ${timeMatch[2]}`;
  }
  
  return details;
}