import { useState, useCallback, useRef, useEffect } from 'react';
import { alfredService } from '@/services/alfred/alfredService';
import { useToast } from '@/hooks/use-toast';

export interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  requiresConfirmation?: boolean;
  action?: {
    type: 'stake' | 'unstake' | 'swap' | 'lend' | 'borrow' | 'buy' | 'sell';
    details: any;
  };
}

export interface TransactionConfirmation {
  id: string;
  type: 'stake' | 'unstake' | 'swap' | 'lend' | 'borrow' | 'buy' | 'sell';
  title: string;
  description: string;
  details: Record<string, any>;
  onConfirm: () => Promise<void>;
}

export const useAlfredChat = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'assistant',
      content: 'Olá! Eu sou o Alfred, seu assistente pessoal da WhAiLe. Como posso ajudá-lo hoje?',
      timestamp: new Date()
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState<TransactionConfirmation | null>(null);
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const addMessage = useCallback((message: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    const newMessage: ChatMessage = {
      ...message,
      id: Date.now().toString(),
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
    return newMessage.id;
  }, []);

  const handleSendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    // Add user message
    addMessage({ type: 'user', content: content.trim() });
    setIsLoading(true);

    try {
      const response = await alfredService.sendMessage(content, messages);
      
      if (response.requiresConfirmation && response.action) {
        // Show confirmation dialog for transactions
        setPendingConfirmation({
          id: Date.now().toString(),
          type: response.action.type,
          title: response.action.title || 'Confirmar Ação',
          description: response.content,
          details: response.action.details,
          onConfirm: async () => {
            try {
              await alfredService.executeAction(response.action!);
              addMessage({
                type: 'assistant',
                content: 'Transação executada com sucesso! ✅'
              });
              toast({
                title: "Sucesso",
                description: "Transação realizada com sucesso",
              });
            } catch (error) {
              addMessage({
                type: 'assistant',
                content: 'Erro ao executar a transação. Tente novamente.'
              });
              toast({
                title: "Erro",
                description: "Falha ao executar a transação",
                variant: "destructive"
              });
            }
            setPendingConfirmation(null);
          }
        });
      } else {
        addMessage({
          type: 'assistant',
          content: response.content
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      addMessage({
        type: 'assistant',
        content: 'Desculpe, ocorreu um erro. Tente novamente em alguns instantes.'
      });
      toast({
        title: "Erro de Conexão",
        description: "Não foi possível conectar com o Alfred",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, messages, addMessage, toast]);

  const toggleExpanded = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  const clearChat = useCallback(() => {
    setMessages([{
      id: '1',
      type: 'assistant',
      content: 'Chat limpo! Como posso ajudá-lo?',
      timestamp: new Date()
    }]);
  }, []);

  const cancelConfirmation = useCallback(() => {
    setPendingConfirmation(null);
    addMessage({
      type: 'assistant',
      content: 'Transação cancelada.'
    });
  }, [addMessage]);

  return {
    isExpanded,
    messages,
    isLoading,
    pendingConfirmation,
    messagesEndRef,
    handleSendMessage,
    toggleExpanded,
    clearChat,
    cancelConfirmation
  };
};