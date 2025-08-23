import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, Send, ChevronUp, ChevronDown } from 'lucide-react';
import { useAlfredChat } from '@/hooks/useAlfredChat';
import { TransactionConfirmationDialog } from './TransactionConfirmationDialog';
import { IntelligentGhostText } from './IntelligentGhostText';
import { LoanValidationBanner } from './LoanValidationBanner';
import { useIntentParser, Intent, BorrowIntent } from './useIntentParser';
import { useLoanIntentParser } from './useLoanIntentParser';
import { useWallet } from '@/contexts/WalletContext';
import { initialPrices } from '@/services/crypto/initialData';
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
  
  const { assets } = useWallet();
  const [inputValue, setInputValue] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Parse loan intent from input
  const intent = useIntentParser(inputValue);
  const loanIntent = useLoanIntentParser(inputValue);
  
  // Convert initial prices to simple format
  const simplePrices = initialPrices.map(p => ({ symbol: p.symbol, price: p.price }));
  const userAssets = assets.map(a => ({ symbol: a.symbol, amount: a.amount }));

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
      // Auto-expand chat when user sends message
      if (!isExpanded) {
        setIsExpanded(true);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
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
        {/* Loan Validation Banner */}
        {loanIntent && loanIntent.isOperation && loanIntent.borrowAsset && loanIntent.borrowAmount > 0 && (
          <LoanValidationBanner
            intent={loanIntent}
            prices={simplePrices}
            userAssets={userAssets}
          />
        )}
        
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
                      placeholder="Digite seu comando..."
                      disabled={isLoading}
                      className="w-full bg-muted/50 border-border/50 focus:bg-background pr-4"
                      onClick={() => {
                        if (!isExpanded && messages.length > 0) {
                          setIsExpanded(true);
                        }
                      }}
                    />
                    {/* Intelligent Ghost Text */}
                    <IntelligentGhostText 
                      inputValue={inputValue}
                      className="text-sm"
                    />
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