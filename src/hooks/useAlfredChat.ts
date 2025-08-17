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
        // Try to parse as JSON first (for structured commands)
        try {
          const parsedCommand = JSON.parse(response.reply);
          
          if (parsedCommand.action) {
            // It's a structured command - show confirmation dialog
            const confirmation = createTransactionConfirmation(parsedCommand);
            setPendingConfirmation(confirmation);
            
            // Add a confirmation message to chat
            const botMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: `Entendi! Você quer fazer ${getActionDescription(parsedCommand)}. Clique em confirmar para prosseguir.`,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, botMessage]);
          } else {
            throw new Error("Not a command");
          }
        } catch (parseError) {
          // It's a regular text response
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: response.reply,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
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

// Helper function to create transaction confirmation from parsed command
function createTransactionConfirmation(command: any): TransactionConfirmation {
  return {
    action: getActionDescription(command),
    details: command,
    onConfirm: () => {
      console.log("Transaction confirmed:", command);
      // Here you would integrate with actual transaction execution based on action type
      if (command.action === 'swap') {
        executeSwap(command);
      } else if (command.action === 'staking') {
        executeStaking(command);
      } else if (command.action === 'lending') {
        executeLending(command);
      } else if (command.action === 'borrowing') {
        executeBorrowing(command);
      }
    },
    onCancel: () => {
      console.log("Transaction cancelled");
    }
  };
}

// Helper function to get action description in Portuguese
function getActionDescription(command: any): string {
  switch (command.action) {
    case 'swap':
      return `um swap de ${command.amount} ${command.fromToken} para ${command.toToken}`;
    case 'staking':
      return `staking de ${command.amount} ${command.token}${command.period ? ` por ${command.period}` : ''}`;
    case 'lending':
      return `empréstimo de ${command.amount} ${command.token}`;
    case 'borrowing':
      return `empréstimo de ${command.amount} ${command.token} usando ${command.collateral} como garantia`;
    default:
      return command.action;
  }
}

// Placeholder functions for transaction execution - integrate with your existing services
function executeSwap(command: any) {
  console.log("Executing swap:", command);
  // TODO: Integrate with DEX swap service
}

function executeStaking(command: any) {
  console.log("Executing staking:", command);
  // TODO: Integrate with staking service
}

function executeLending(command: any) {
  console.log("Executing lending:", command);
  // TODO: Integrate with lending service
}

function executeBorrowing(command: any) {
  console.log("Executing borrowing:", command);
  // TODO: Integrate with borrowing service
}