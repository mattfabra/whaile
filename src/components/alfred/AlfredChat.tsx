import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, Send, ChevronUp, ChevronDown } from 'lucide-react';
import { useAlfredChat } from '@/hooks/useAlfredChat';
import { IntentConfirmationRouter } from './IntentConfirmationRouter';
import { DynamicPlaceholder } from './DynamicPlaceholder';
import { useInsuranceIntentParser } from '@/hooks/useInsuranceIntentParser';
import { useWallet } from '@/contexts/WalletContext';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { isQuestion } from '@/services/alfred/questionDetector';
import ReactMarkdown from 'react-markdown';

const SUGGESTION_CHIPS = [
  { emoji: '📊', label: 'Ver meu portfólio', message: 'Ver meu portfólio' },
  { emoji: '💰', label: 'Meu rendimento', message: 'Como está meu rendimento?' },
  { emoji: '🔄', label: 'Trocar moedas', message: 'Quero trocar moedas' },
  { emoji: '📈', label: 'Quero investir', message: 'Quero investir' },
  { emoji: '❓', label: 'Explicar produto', message: 'Me explica os produtos da Whaile' },
];

export const AlfredChat = () => {
  const {
    messages,
    isLoading,
    isMinimized,
    pendingConfirmation,
    pendingBorrowingIntent,
    pendingBlockchainInsurance,
    pendingP2PInsurance,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
    setPendingBorrowingIntent,
    setPendingBlockchainInsurance,
    setPendingP2PInsurance,
  } = useAlfredChat();
  
  const { assets } = useWallet();
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [dynamicPlaceholder, setDynamicPlaceholder] = useState('Digite seu comando: swap, staking, emprestar, tomar emprestado, seguro...');
  const [lastBorrowingIntent, setLastBorrowingIntent] = useState<any>(null);
  const [lastBlockchainInsurance, setLastBlockchainInsurance] = useState<any>(null);
  const [lastP2PInsurance, setLastP2PInsurance] = useState<any>(null);
  const [showBorrowingDialog, setShowBorrowingDialog] = useState(false);
  const [showBlockchainInsuranceDialog, setShowBlockchainInsuranceDialog] = useState(false);
  const [showP2PInsuranceDialog, setShowP2PInsuranceDialog] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentInsuranceIntent = useInsuranceIntentParser(inputValue, assets);

  useEffect(() => {
    if (pendingBorrowingIntent && !showBorrowingDialog) {
      setLastBorrowingIntent(pendingBorrowingIntent);
      setShowBorrowingDialog(true);
      setPendingBorrowingIntent(null);
    }
  }, [pendingBorrowingIntent, showBorrowingDialog, setPendingBorrowingIntent]);

  useEffect(() => {
    if (pendingBlockchainInsurance && !showBlockchainInsuranceDialog) {
      setLastBlockchainInsurance(pendingBlockchainInsurance);
      setShowBlockchainInsuranceDialog(true);
      setPendingBlockchainInsurance(null);
    }
  }, [pendingBlockchainInsurance, showBlockchainInsuranceDialog, setPendingBlockchainInsurance]);

  useEffect(() => {
    if (pendingP2PInsurance && !showP2PInsuranceDialog) {
      setLastP2PInsurance(pendingP2PInsurance);
      setShowP2PInsuranceDialog(true);
      setPendingP2PInsurance(null);
    }
  }, [pendingP2PInsurance, showP2PInsuranceDialog, setPendingP2PInsurance]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  const handleSendMessage = (text?: string) => {
    const messageText = text || inputValue;
    if (!messageText.trim() || isLoading) return;

    if (!text && currentInsuranceIntent) {
      if (currentInsuranceIntent.isGenericCommand) {
        if (currentInsuranceIntent.insuranceType === 'blockchain') {
          setPendingBlockchainInsurance({});
        } else if (currentInsuranceIntent.insuranceType === 'p2p') {
          setPendingP2PInsurance({});
        }
      } else if (currentInsuranceIntent.validationResult?.isComplete) {
        if (currentInsuranceIntent.insuranceType === 'blockchain') {
          setPendingBlockchainInsurance({
            coverageAmount: currentInsuranceIntent.coverageAmount,
            riskType: currentInsuranceIntent.riskType,
            duration: currentInsuranceIntent.duration,
            token: currentInsuranceIntent.paymentToken || 'USDT'
          });
        } else if (currentInsuranceIntent.insuranceType === 'p2p') {
          setPendingP2PInsurance({
            contributionAmount: currentInsuranceIntent.coverageAmount,
            riskType: currentInsuranceIntent.riskType,
            lockPeriod: currentInsuranceIntent.duration,
            token: currentInsuranceIntent.paymentToken || 'USDT'
          });
        }
      } else {
        if (currentInsuranceIntent.insuranceType === 'p2p') {
          navigate('/p2p-insurance');
        } else {
          navigate('/blockchain-insurance');
        }
      }
      if (isMinimized) toggleMinimized();
    }
    
    sendMessage(messageText);
    if (!text) setInputValue('');
    setDynamicPlaceholder('Digite seu comando: swap, staking, emprestar, tomar emprestado, seguro...');
    if (!isExpanded) setIsExpanded(true);
  };

  const updateDynamicPlaceholder = (value: string) => {
    const lowerValue = value.toLowerCase().trim();
    
    if (value.length === 0 || isQuestion(value)) {
      setDynamicPlaceholder('Digite seu comando: swap, staking, emprestar, tomar emprestado, seguro...');
      return;
    }
    
    if (/swap|trocar|converter|swapar|transformar|cambiar|permutar/i.test(lowerValue)) {
      setDynamicPlaceholder(' [quantidade] [token de origem] para [token de destino]');
    } else if (/stak|apostar|bloquear|travar|aplicar|render/i.test(lowerValue)) {
      setDynamicPlaceholder(' [quantidade] [token]');
    } else if (/tomar emprestado|pegar emprestado|pedir emprestado|borrow|solicitar empréstimo/i.test(lowerValue)) {
      setDynamicPlaceholder(' [quantidade] [token] com [token colateral]');
    } else if (/emprestar|lending|fornecer liquidez|colocar para render/i.test(lowerValue) && !/tomar|pegar|pedir|preciso/i.test(lowerValue)) {
      setDynamicPlaceholder(' [quantidade] [token]');
    } else if (/seguro|insurance|proteção|cobertura/i.test(lowerValue)) {
      if (currentInsuranceIntent) {
        const missing = [];
        if (!currentInsuranceIntent.coverageAmount || currentInsuranceIntent.coverageAmount <= 0) missing.push('valor cobertura');
        if (!currentInsuranceIntent.riskType) missing.push('tipo risco');
        if (!currentInsuranceIntent.duration) missing.push('duração');
        if (!currentInsuranceIntent.paymentToken) missing.push('moeda pagamento');
        setDynamicPlaceholder(missing.length > 0 ? ` falta: ${missing.join(', ')}` : ' comando completo - pressione Enter');
      } else {
        setDynamicPlaceholder(' [valor USD] contra [smart contract|voos|chaves|oracle] por [X dias] em [BTC|ETH|USDT]');
      }
    } else {
      setDynamicPlaceholder('Digite seu comando: swap, staking, emprestar, tomar emprestado, seguro...');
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

  // Only show chips when there are no user messages yet (just welcome/proactive)
  const hasUserMessages = messages.some(m => m.isUser);

  return (
    <>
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
              <Button onClick={() => setIsExpanded(false)} variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted">
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>
            
            <ScrollArea className="h-64 pr-4">
              <div className="space-y-3">
                {messages.length === 0 && (
                  <div className="text-center text-muted-foreground text-sm py-8">
                    <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Olá! Sou Alfred, seu assistente financeiro.</p>
                    <p className="text-xs mt-1">Digite comandos como "swap 100 USDT para BTC" ou "stake 50 SOL"</p>
                  </div>
                )}
                
                {messages.map((message) => (
                  <div key={message.id} className={cn("flex", message.isUser ? "justify-end" : "justify-start")}>
                    <div className={cn(
                      "max-w-[75%] rounded-lg px-3 py-2 text-sm break-words",
                      message.isUser
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground border border-border/50"
                    )}>
                      {message.isUser ? (
                        message.text
                      ) : (
                        <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:m-0 [&_ul]:my-1 [&_li]:my-0">
                          <ReactMarkdown>{message.text}</ReactMarkdown>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                
                {/* Suggestion Chips */}
                {!hasUserMessages && messages.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {SUGGESTION_CHIPS.map((chip) => (
                      <button
                        key={chip.label}
                        onClick={() => handleSendMessage(chip.message)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/20"
                      >
                        <span>{chip.emoji}</span>
                        <span>{chip.label}</span>
                      </button>
                    ))}
                  </div>
                )}
                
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
              <Button onClick={() => setIsExpanded(!isExpanded)} variant="ghost" size="icon" className="shrink-0 hover:bg-muted">
                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              </Button>
              
              <div className="flex items-center gap-2 flex-1">
                <MessageCircle className="h-5 w-5 text-primary shrink-0" />
                <div className="relative flex-1">
                  <div className="relative">
                    <Input
                      value={inputValue}
                      onChange={handleInputChange}
                      onKeyPress={handleKeyPress}
                      placeholder={dynamicPlaceholder}
                      disabled={isLoading}
                      className="w-full bg-muted/50 border-border/50 focus:bg-background pr-4"
                      onClick={() => {
                        if (!isExpanded && messages.length > 0) setIsExpanded(true);
                      }}
                    />
                    <DynamicPlaceholder inputValue={inputValue} placeholder={dynamicPlaceholder} className="text-sm" />
                  </div>
                </div>
                <Button onClick={() => handleSendMessage()} disabled={isLoading || !inputValue.trim()} size="icon" className="shrink-0">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <IntentConfirmationRouter
        pendingConfirmation={pendingConfirmation}
        onClearConfirmation={clearConfirmation}
        borrowingIntent={lastBorrowingIntent}
        showBorrowingDialog={showBorrowingDialog}
        onCloseBorrowing={() => { setShowBorrowingDialog(false); setLastBorrowingIntent(null); }}
        blockchainInsurance={lastBlockchainInsurance}
        showBlockchainInsurance={showBlockchainInsuranceDialog}
        onCloseBlockchainInsurance={() => setShowBlockchainInsuranceDialog(false)}
        p2pInsurance={lastP2PInsurance}
        showP2PInsurance={showP2PInsuranceDialog}
        onCloseP2PInsurance={() => setShowP2PInsuranceDialog(false)}
      />
    </>
  );
};
