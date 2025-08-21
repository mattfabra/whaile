import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, Send, ChevronUp, ChevronDown } from 'lucide-react';
import { useAlfredChat } from '@/hooks/useAlfredChat';
import { TransactionConfirmationDialog } from './TransactionConfirmationDialog';
import { cn } from '@/lib/utils';

export const AlfredChat = () => {
  const {
    messages,
    isLoading,
    isMinimized,
    pendingConfirmation,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
  } = useAlfredChat();
  
  const [inputValue, setInputValue] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [dynamicPlaceholder, setDynamicPlaceholder] = useState('Digite sua pergunta...');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = () => {
    if (inputValue.trim() && !isLoading) {
      sendMessage(inputValue);
      setInputValue('');
      setDynamicPlaceholder('Digite sua pergunta...');
      // Auto-expand chat when user sends message
      if (!isExpanded) {
        setIsExpanded(true);
      }
    }
  };

  // Função para atualizar o placeholder dinâmico baseado na palavra-chave (estilo Google)
  const updateDynamicPlaceholder = (value: string) => {
    const lowerValue = value.toLowerCase().trim();
    
    // Se o campo está vazio, mostra o placeholder padrão
    if (value.length === 0) {
      setDynamicPlaceholder('Digite sua pergunta...');
      return;
    }
    
    // Swap variations - reconhece várias formas de expressar swap
    if (lowerValue.includes('swap') || lowerValue.includes('trocar') || lowerValue.includes('converter') || 
        lowerValue.includes('mudar') || lowerValue.includes('transformar') || lowerValue.includes('cambiar') ||
        lowerValue.includes('quero fazer um swap') || lowerValue.includes('faça um swap') ||
        lowerValue.includes('você pode swapar') || lowerValue.includes('fazer swap') ||
        lowerValue.includes('pode trocar') || lowerValue.includes('vou trocar') ||
        lowerValue.includes('fazer uma troca') || lowerValue.includes('trocar por')) {
      setDynamicPlaceholder('[quantidade] [token de origem] para [token de destino]');
    } 
    // Staking variations - reconhece várias formas de expressar staking
    else if (lowerValue.includes('stak') || lowerValue.includes('apostar') || lowerValue.includes('bloquear') ||
             lowerValue.includes('rendimento') || lowerValue.includes('render') || lowerValue.includes('aplicar') ||
             lowerValue.includes('faça staking') || lowerValue.includes('quero stakear') ||
             lowerValue.includes('você pode stakear') || lowerValue.includes('fazer staking') ||
             lowerValue.includes('aplicar em staking') || lowerValue.includes('vou stakear') ||
             lowerValue.includes('stake de') || lowerValue.includes('apostar em')) {
      setDynamicPlaceholder('[quantidade] [token]');
    } 
    // Borrowing variations - reconhece várias formas de expressar empréstimo
    else if (lowerValue.includes('tomar emprestado') || lowerValue.includes('pegar emprestado') || 
             lowerValue.includes('pedir emprestado') || lowerValue.includes('emprestar de') ||
             lowerValue.includes('borrow') || lowerValue.includes('solicitar empréstimo') ||
             lowerValue.includes('vou tomar emprestado') || lowerValue.includes('preciso de empréstimo') ||
             lowerValue.includes('fazer empréstimo') || lowerValue.includes('empréstimo de') ||
             lowerValue.includes('tomar um empréstimo') || lowerValue.includes('pedir um empréstimo')) {
      setDynamicPlaceholder('[quantidade] [token], usando [colateral]');
    } 
    // Lending variations - reconhece várias formas de expressar empréstimo (dar dinheiro)
    else if (lowerValue.includes('emprestar para') || lowerValue.includes('lending') || 
             lowerValue.includes('quero emprestar') || lowerValue.includes('vou emprestar') ||
             lowerValue.includes('aplicar dinheiro') || lowerValue.includes('render dinheiro') ||
             lowerValue.includes('emprestar dinheiro') || lowerValue.includes('dar emprestado') ||
             lowerValue.includes('fazer um empréstimo para') || lowerValue.includes('investir em empréstimo')) {
      setDynamicPlaceholder('[quantidade] [token]');
    } 
    // Insurance variations - reconhece várias formas de expressar seguro
    else if (lowerValue.includes('seguro') || lowerValue.includes('insurance') || 
             lowerValue.includes('proteção') || lowerValue.includes('cobertura') ||
             lowerValue.includes('ativar seguro') || lowerValue.includes('comprar seguro') ||
             lowerValue.includes('você pode ativar') || lowerValue.includes('preciso de seguro') ||
             lowerValue.includes('contratar seguro') || lowerValue.includes('fazer seguro')) {
      setDynamicPlaceholder('[valor] [token] contra [risco]');
    } 
    // Se não reconhece nenhum comando, mantém o placeholder padrão
    else {
      setDynamicPlaceholder('Digite sua pergunta...');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
    updateDynamicPlaceholder(value);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <>
      {/* Alfred Footer Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-t border-border/50">
        {/* Expanded Chat Messages */}
        <div className={cn(
          "transition-all duration-300 ease-in-out overflow-hidden",
          isExpanded ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        )}>
          <div className="p-4 border-b border-border/30">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-primary" />
                <span className="font-medium text-foreground">Alfred AI - Seu Co-piloto</span>
              </div>
              <Button
                onClick={toggleExpanded}
                variant="ghost"
                size="icon"
                className="h-8 w-8 hover:bg-muted"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Messages with proper scrolling */}
            <ScrollArea className="h-64 pr-4">
              <div className="space-y-3">
                {messages.length === 0 && (
                  <div className="text-center text-muted-foreground text-sm py-8">
                    <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Olá! Sou Alfred, seu assistente de trading.</p>
                    <p className="text-xs mt-1">Digite comandos como "swap 100 USDT para BTC" ou "stake 50 ETH"</p>
                  </div>
                )}
                
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex",
                      message.isUser ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[75%] rounded-lg px-3 py-2 text-sm break-words",
                        message.isUser
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground border border-border/50"
                      )}
                    >
                      {message.text}
                    </div>
                  </div>
                ))}
                
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-muted text-muted-foreground rounded-lg px-3 py-2 text-sm border border-border/50">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Always Visible Input Bar */}
        <div className="p-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-3">
              <Button
                onClick={toggleExpanded}
                variant="ghost"
                size="icon"
                className="shrink-0 hover:bg-muted"
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronUp className="h-4 w-4" />
                )}
              </Button>
              
              <div className="flex items-center gap-2 flex-1">
                <MessageCircle className="h-5 w-5 text-primary shrink-0" />
                <div className="relative flex-1">
                  <div className="relative">
                    <Input
                      value={inputValue}
                      onChange={handleInputChange}
                      onKeyPress={handleKeyPress}
                      placeholder="Digite sua pergunta..."
                      disabled={isLoading}
                      className="w-full bg-muted/50 border-border/50 focus:bg-background"
                      onClick={() => {
                        if (!isExpanded && messages.length > 0) {
                          setIsExpanded(true);
                        }
                      }}
                    />
                    {/* Placeholder dinâmico estilo Google - aparece quando o usuário está digitando */}
                    {inputValue && dynamicPlaceholder !== 'Digite sua pergunta...' && (
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/40 pointer-events-none z-10">
                        <span className="invisible">{inputValue}</span>
                        <span className="text-muted-foreground/30">{dynamicPlaceholder.substring(inputValue.length)}</span>
                      </div>
                    )}
                  </div>
                </div>
                <Button
                  onClick={handleSendMessage}
                  disabled={isLoading || !inputValue.trim()}
                  size="icon"
                  className="shrink-0"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Confirmation Dialog */}
      {pendingConfirmation && (
        <TransactionConfirmationDialog
          confirmation={pendingConfirmation}
          onClose={clearConfirmation}
        />
      )}
    </>
  );
};