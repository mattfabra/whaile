import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, Send, ChevronUp, ChevronDown } from 'lucide-react';
import { useAlfredChat } from '@/hooks/useAlfredChat';
import { TransactionConfirmationDialog } from './TransactionConfirmationDialog';
import { DynamicPlaceholder } from './DynamicPlaceholder';
import { BorrowingConfirmationDialog } from './BorrowingConfirmationDialog';
import { CryptoInsuranceDialog } from '@/components/insurance/dialogs/CryptoInsuranceDialog';
import { P2PInsuranceDialog } from '@/components/insurance/dialogs/P2PInsuranceDialog';
import { StakeTokensDialog } from '@/components/staking/dialogs/StakeTokensDialog';

import { useInsuranceIntentParser } from '@/hooks/useInsuranceIntentParser';
import { useWallet } from '@/contexts/WalletContext';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

export const AlfredChat = () => {
  const {
    messages,
    isLoading,
    isMinimized,
    pendingConfirmation,
    pendingBorrowingIntent,
    pendingBlockchainInsurance,
    pendingP2PInsurance,
    pendingStaking,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
    setPendingBorrowingIntent,
    setPendingBlockchainInsurance,
    setPendingP2PInsurance,
    setPendingStaking,
  } = useAlfredChat();
  
  const { assets } = useWallet();
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [dynamicPlaceholder, setDynamicPlaceholder] = useState('Digite seu comando: swap, staking, emprestar, tomar emprestado, seguro...');
  const [lastBorrowingIntent, setLastBorrowingIntent] = useState<any>(null);
  const [lastBlockchainInsurance, setLastBlockchainInsurance] = useState<any>(null);
  const [lastP2PInsurance, setLastP2PInsurance] = useState<any>(null);
  const [lastStakingIntent, setLastStakingIntent] = useState<any>(null);
  const [showTransactionDialog, setShowTransactionDialog] = useState(false);
  const [showBorrowingDialog, setShowBorrowingDialog] = useState(false);
  const [showBlockchainInsuranceDialog, setShowBlockchainInsuranceDialog] = useState(false);
  const [showP2PInsuranceDialog, setShowP2PInsuranceDialog] = useState(false);
  const [showStakingDialog, setShowStakingDialog] = useState(false);
  const [selectedStakingAsset, setSelectedStakingAsset] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Helper function to detect if input is a question vs a command (for UI purposes)
  const isQuestion = (text: string): boolean => {
    const lowerText = text.toLowerCase().trim();
    const strongQuestionWords = ['como', 'o que', 'quando', 'por que', 'por quê', 'qual', 'onde', 'what', 'how', 'when', 'why', 'where', 'which'];
    const hasStrongQuestionWord = strongQuestionWords.some(word => lowerText.includes(word));
    const questionPatterns = ['como funciona', 'o que é', 'o que significa', 'serve para', 'explica', 'explicar', 'pode explicar', 'me explica'];
    const hasQuestionPattern = questionPatterns.some(pattern => lowerText.includes(pattern));
    const hasQuestionMark = text.includes('?');
    return hasStrongQuestionWord || hasQuestionPattern || hasQuestionMark;
  };

  // Parse insurance intent from input using advanced parser - question detection is now handled inside the hook
  const currentInsuranceIntent = useInsuranceIntentParser(inputValue, assets);

  // Auto-open borrowing dialog when pendingBorrowingIntent is set
  useEffect(() => {
    console.log('🎯 [ALFRED CHAT] useEffect triggered - pendingBorrowingIntent:', pendingBorrowingIntent);
    console.log('🎯 [ALFRED CHAT] useEffect triggered - showBorrowingDialog:', showBorrowingDialog);
    
    if (pendingBorrowingIntent && !showBorrowingDialog) {
      console.log('✅ [ALFRED CHAT] Setting up borrowing dialog with intent:', pendingBorrowingIntent);
      setLastBorrowingIntent(pendingBorrowingIntent);
      setShowBorrowingDialog(true);
      console.log('🎭 [ALFRED CHAT] Dialog should now be visible - showBorrowingDialog set to true');
      
      // Clear the pending intent to prevent reopening
      console.log('🧹 [ALFRED CHAT] Clearing pendingBorrowingIntent');
      setPendingBorrowingIntent(null);
    } else {
      console.log('⚠️ [ALFRED CHAT] Dialog NOT opened because:', {
        hasPendingIntent: !!pendingBorrowingIntent,
        isDialogAlreadyOpen: showBorrowingDialog
      });
    }
  }, [pendingBorrowingIntent, showBorrowingDialog, setPendingBorrowingIntent]);

  // Auto-open blockchain insurance dialog when pendingBlockchainInsurance is set
  useEffect(() => {
    if (pendingBlockchainInsurance && !showBlockchainInsuranceDialog) {
      setLastBlockchainInsurance(pendingBlockchainInsurance);
      setShowBlockchainInsuranceDialog(true);
      // Clear the pending intent to prevent reopening
      setPendingBlockchainInsurance(null);
    }
  }, [pendingBlockchainInsurance, showBlockchainInsuranceDialog, setPendingBlockchainInsurance]);

  // Auto-open P2P insurance dialog when pendingP2PInsurance is set
  useEffect(() => {
    if (pendingP2PInsurance && !showP2PInsuranceDialog) {
      setLastP2PInsurance(pendingP2PInsurance);
      setShowP2PInsuranceDialog(true);
      // Clear the pending intent to prevent reopening
      setPendingP2PInsurance(null);
    }
  }, [pendingP2PInsurance, showP2PInsuranceDialog, setPendingP2PInsurance]);

  // Auto-open staking dialog when pendingStaking is set
  useEffect(() => {
    console.log('🎯 [STAKING] useEffect triggered - pendingStaking:', pendingStaking);
    
    if (pendingStaking && !showStakingDialog) {
      console.log('✅ [STAKING] Opening staking dialog with intent:', pendingStaking);
      setLastStakingIntent(pendingStaking);
      setSelectedStakingAsset(pendingStaking.asset.toUpperCase());
      setShowStakingDialog(true);
      
      // Clear pending intent to prevent reopening
      console.log('🧹 [STAKING] Clearing pendingStaking');
      setPendingStaking(null);
    } else {
      console.log('⚠️ [STAKING] Dialog NOT opened because:', {
        hasPendingIntent: !!pendingStaking,
        isDialogAlreadyOpen: showStakingDialog
      });
    }
  }, [pendingStaking, showStakingDialog, setPendingStaking]);


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = () => {
    if (inputValue.trim() && !isLoading) {
      // Check for insurance intent and handle appropriately
      if (currentInsuranceIntent) {
        console.log('🛡️ Insurance intent detected:', currentInsuranceIntent);
        
        if (currentInsuranceIntent.isGenericCommand) {
          // Generic command - open pop-up directly
          if (currentInsuranceIntent.insuranceType === 'blockchain') {
            setPendingBlockchainInsurance({});
          } else if (currentInsuranceIntent.insuranceType === 'p2p') {
            setPendingP2PInsurance({});
          }
        } else if (currentInsuranceIntent.validationResult?.isComplete) {
          // Complete intent - open pop-up with data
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
          // Incomplete intent - navigate to page for manual completion
          if (currentInsuranceIntent.insuranceType === 'p2p') {
            navigate('/p2p-insurance');
          } else {
            navigate('/blockchain-insurance');
          }
        }
        
        // Expand chat if minimized
        if (isMinimized) {
          toggleMinimized();
        }
      }
      
      sendMessage(inputValue);
      setInputValue('');
      setDynamicPlaceholder('Digite seu comando: swap, staking, emprestar, tomar emprestado, seguro...');
      if (!isExpanded) {
        setIsExpanded(true);
      }
    }
  };

  // Função para atualizar o placeholder dinâmico baseado na palavra-chave (estilo Google inline)
  const updateDynamicPlaceholder = (value: string) => {
    const lowerValue = value.toLowerCase().trim();
    
    // Se o campo está vazio, mostra o placeholder padrão
    if (value.length === 0) {
      setDynamicPlaceholder('Digite seu comando: swap, staking, emprestar, tomar emprestado, seguro...');
      return;
    }
    
    // Se é uma pergunta, não mostra placeholder operacional
    if (isQuestion(value)) {
      setDynamicPlaceholder('Digite seu comando: swap, staking, emprestar, tomar emprestado, seguro...');
      return;
    }
    
    // Detectar intenções em linguagem natural (PT + EN + sinônimos)
    
    // Swap variations - amplo reconhecimento
    if (lowerValue.includes('swap') || lowerValue.includes('trocar') || lowerValue.includes('converter') || 
        lowerValue.includes('exchange') || lowerValue.includes('swapar') || lowerValue.includes('convert') ||
        lowerValue.includes('quero fazer um swap') || lowerValue.includes('faça um swap') ||
        lowerValue.includes('você pode swapar') || lowerValue.includes('fazer swap') ||
        lowerValue.includes('pode trocar') || lowerValue.includes('vou trocar') ||
        lowerValue.includes('fazer uma troca') || lowerValue.includes('trocar por') ||
        lowerValue.includes('cambiar') || lowerValue.includes('transformar')) {
      setDynamicPlaceholder(' [quantidade] [token de origem] para [token de destino]');
    } 
    // Staking variations - amplo reconhecimento
    else if (lowerValue.includes('stak') || lowerValue.includes('apostar') || lowerValue.includes('bloquear') ||
             lowerValue.includes('travar') || lowerValue.includes('render') || lowerValue.includes('aplicar') ||
             lowerValue.includes('faça staking') || lowerValue.includes('quero stakear') ||
             lowerValue.includes('você pode stakear') || lowerValue.includes('fazer staking') ||
             lowerValue.includes('aplicar em staking') || lowerValue.includes('vou stakear') ||
             lowerValue.includes('stake de') || lowerValue.includes('apostar em') || lowerValue.includes('stake')) {
      setDynamicPlaceholder(' [quantidade] [token]');
     } 
    // Borrowing/Tomar emprestado variations
    else if (lowerValue.includes('tomar emprestado') || lowerValue.includes('pegar emprestado') || 
             lowerValue.includes('pedir emprestado') || lowerValue.includes('borrow') ||
             lowerValue.includes('solicitar empréstimo') || lowerValue.includes('vou tomar emprestado') ||
             lowerValue.includes('preciso de empréstimo') || lowerValue.includes('fazer empréstimo') ||
             lowerValue.includes('tomar um empréstimo') || lowerValue.includes('pedir um empréstimo') ||
             lowerValue.includes('quero um empréstimo') || lowerValue.includes('preciso emprestar') ||
             (lowerValue.includes('emprestar') && (lowerValue.includes('de') || lowerValue.includes('preciso')))) {
      setDynamicPlaceholder(' [quantidade] [token] com [token colateral]');
    }
    // Lending/Emprestar variations (dar dinheiro emprestado)
    else if (lowerValue.includes('emprestar para') || lowerValue.includes('lending') || 
             lowerValue.includes('quero emprestar') || lowerValue.includes('vou emprestar') ||
             lowerValue.includes('aplicar dinheiro') || lowerValue.includes('render dinheiro') ||
             lowerValue.includes('emprestar dinheiro') || lowerValue.includes('dar emprestado') ||
             lowerValue.includes('fazer um empréstimo para') || lowerValue.includes('investir em empréstimo') ||
             lowerValue.includes('fornecer liquidez') || lowerValue.includes('colocar para render') ||
             (lowerValue.includes('emprestar') && !lowerValue.includes('tomar') && !lowerValue.includes('pegar') && 
              !lowerValue.includes('pedir') && !lowerValue.includes('preciso'))) {
      setDynamicPlaceholder(' [quantidade] [token]');
    } 
    // Insurance variations - improved with more context
    else if (lowerValue.includes('seguro') || lowerValue.includes('insurance') || 
             lowerValue.includes('proteção') || lowerValue.includes('cobertura') ||
             lowerValue.includes('ativar seguro') || lowerValue.includes('comprar seguro') ||
             lowerValue.includes('você pode ativar') || lowerValue.includes('preciso de seguro') ||
             lowerValue.includes('contratar seguro') || lowerValue.includes('fazer seguro')) {
      
      // Provide more specific placeholder based on what's missing
      if (currentInsuranceIntent) {
        let missingParts = [];
        if (!currentInsuranceIntent.coverageAmount || currentInsuranceIntent.coverageAmount <= 0) {
          missingParts.push('valor cobertura');
        }
        if (!currentInsuranceIntent.riskType) {
          missingParts.push('tipo risco');
        }
        if (!currentInsuranceIntent.duration) {
          missingParts.push('duração');
        }
        if (!currentInsuranceIntent.paymentToken) {
          missingParts.push('moeda pagamento');
        }
        
        if (missingParts.length > 0) {
          setDynamicPlaceholder(` falta: ${missingParts.join(', ')}`);
        } else {
          setDynamicPlaceholder(' comando completo - pressione Enter');
        }
      } else {
        setDynamicPlaceholder(' [valor USD] contra [smart contract|voos|chaves|oracle] por [X dias] em [BTC|ETH|USDT]');
      }
    }
    // Se não reconhece nenhum comando, não mostra placeholder
    else {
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
                      placeholder={dynamicPlaceholder}
                      disabled={isLoading}
                      className="w-full bg-muted/50 border-border/50 focus:bg-background pr-4"
                      onClick={() => {
                        if (!isExpanded && messages.length > 0) {
                          setIsExpanded(true);
                        }
                      }}
                    />
                    {/* Placeholder dinâmico inline estilo Google */}
                    <DynamicPlaceholder 
                      inputValue={inputValue}
                      placeholder={dynamicPlaceholder}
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

      {/* Transaction Confirmation Dialog - only show if not a borrowing or insurance action */}
      {pendingConfirmation && pendingConfirmation.action !== 'borrowing' && pendingConfirmation.action !== 'insurance' && !showBorrowingDialog && (
        <TransactionConfirmationDialog
          confirmation={pendingConfirmation}
          onClose={clearConfirmation}
        />
      )}

      {/* Borrowing Confirmation Dialog - show if either condition is met */}
      {(() => {
        console.log('🎭 [DIALOG RENDER] Checking dialog render conditions:', {
          showBorrowingDialog,
          hasLastBorrowingIntent: !!lastBorrowingIntent,
          lastBorrowingIntent: lastBorrowingIntent
        });
        
        if (showBorrowingDialog && lastBorrowingIntent) {
          console.log('🎭 [DIALOG RENDER] Rendering BorrowingConfirmationDialog with props:', {
            borrowAsset: lastBorrowingIntent.borrowAsset,
            borrowAmount: lastBorrowingIntent.borrowAmount || lastBorrowingIntent.amount,
            collateralAsset: lastBorrowingIntent.collateralAsset,
            collateralAmount: lastBorrowingIntent.collateralAmount,
            originalUsdAmount: lastBorrowingIntent.originalUsdAmount,
            isOpen: showBorrowingDialog
          });
          
          return (
            <BorrowingConfirmationDialog
              borrowAsset={lastBorrowingIntent.borrowAsset}
              borrowAmount={lastBorrowingIntent.borrowAmount || lastBorrowingIntent.amount}
              collateralAsset={lastBorrowingIntent.collateralAsset}
              collateralAmount={lastBorrowingIntent.collateralAmount}
              originalUsdAmount={lastBorrowingIntent.originalUsdAmount}
              isOpen={showBorrowingDialog}
              onClose={() => {
                console.log('🚪 [DIALOG] Dialog closed');
                setShowBorrowingDialog(false);
                setLastBorrowingIntent(null);
              }}
            />
          );
        }
        
        console.log('⚠️ [DIALOG RENDER] Dialog NOT rendered');
        return null;
      })()}

      {/* Blockchain Insurance Dialog */}
      {showBlockchainInsuranceDialog && (
        <CryptoInsuranceDialog
          token={lastBlockchainInsurance?.token || 'USDT'}
          open={showBlockchainInsuranceDialog}
          onClose={() => setShowBlockchainInsuranceDialog(false)}
          initialData={lastBlockchainInsurance}
        />
      )}

      {/* P2P Insurance Dialog */}
      {showP2PInsuranceDialog && (
        <P2PInsuranceDialog
          open={showP2PInsuranceDialog}
          onClose={() => setShowP2PInsuranceDialog(false)}
          initialData={lastP2PInsurance}
        />
      )}

      {/* Staking Dialog */}
      {showStakingDialog && lastStakingIntent && (
        <StakeTokensDialog
          open={showStakingDialog}
          onOpenChange={(open) => {
            console.log('🚪 [STAKING] Dialog state changed:', open);
            setShowStakingDialog(open);
            if (!open) {
              setLastStakingIntent(null);
              setSelectedStakingAsset('');
            }
          }}
          selectedAsset={selectedStakingAsset}
          setSelectedAsset={setSelectedStakingAsset}
          initialAmount={lastStakingIntent.amount}
          initialLockPeriod={lastStakingIntent.lockPeriod}
        />
      )}

    </>
  );
};