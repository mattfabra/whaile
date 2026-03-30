import { useState, useCallback, useRef, useEffect } from 'react';
import { queryAlfred, queryIntentEngine, streamAlfred, createSession, type ChatMessage } from '@/services/alfred/alfredService';
import { processIntentResponse, sanitizeInput, fillIntentSlot } from '@/services/alfred/intentProcessor';
import { detectIntentViaRegex } from '@/services/alfred/regexFallback';
import { validateIntent } from '@/services/alfred/validationEngine';
import { useTradeActions } from '@/components/trading/hooks/useTradeActions';
import { useLending } from '@/hooks/useLending';
import { useWallet } from '@/contexts/WalletContext';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from "@/hooks/use-toast";
import { priceStore } from '@/services/crypto/price/priceStore';
import { initialPrices } from '@/services/crypto/initialData';
import type { AlfredIntent } from '@/types/alfredIntents';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface TransactionConfirmation {
  action: string;
  details: {
    amount: number;
    fromToken?: string;
    toToken?: string;
    token?: string;
    collateral?: string;
    period?: number;
    apr?: number;
    type: string;
    description: string;
    originalUsdAmount?: number;
  };
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

const getPrice = (symbol: string): number => {
  const p = priceStore.prices.find(p => p.symbol === symbol)?.price;
  if (p) return p;
  const fp = initialPrices.find(p => p.symbol === symbol)?.price;
  if (fp) return fp;
  if (['USDT', 'USDC', 'DAI', 'BUSD'].includes(symbol)) return 1.0;
  return 0;
};

export const useAlfredChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState<TransactionConfirmation | null>(null);
  const [pendingBorrowingIntent, setPendingBorrowingIntent] = useState<any>(null);
  const [pendingBlockchainInsurance, setPendingBlockchainInsurance] = useState<any>(null);
  const [pendingP2PInsurance, setPendingP2PInsurance] = useState<any>(null);
  const [pendingStaking, setPendingStaking] = useState<any>(null);
  const [pendingSwap, setPendingSwap] = useState<any>(null);
  const [pendingIntent, setPendingIntent] = useState<AlfredIntent | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [welcomeSent, setWelcomeSent] = useState(false);
  const lastSendTime = useRef<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { profile } = useAuth();
  const { executeTrade } = useTradeActions();
  const { createLendingPosition } = useLending();
  const { createStakingPosition, assets } = useWallet();
  const { walletAddress } = useUnifiedWallet();

  const getBalance = useCallback((symbol: string): number => {
    const asset = assets.find(a => a.symbol === symbol);
    return asset?.amount || 0;
  }, [assets]);
  const balanceProvider = { getBalance };

  // Get user profile data for Alfred context
  const getUserProfileData = useCallback(() => {
    const prefs = profile?.preferences as any;
    const userLevel = prefs?.userProfile || 'iniciante';
    const userName = profile?.display_name || profile?.username || 'Investidor';
    const memberSince = profile?.created_at
      ? new Date(profile.created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
      : 'recentemente';
    return { userName, userLevel, memberSince };
  }, [profile]);

  // Initialize session
  useEffect(() => {
    const init = async () => {
      const id = await createSession();
      if (id) setSessionId(id);
    };
    init();
  }, []);

  // Welcome message with proactive suggestions
  useEffect(() => {
    if (welcomeSent || !profile) return;
    const { userName } = getUserProfileData();
    
    const welcomeText = `Olá ${userName}! 👋 Sou Alfred, seu assistente financeiro pessoal. Como posso te ajudar hoje?`;
    
    setMessages([{
      id: 'welcome',
      text: welcomeText,
      isUser: false,
      timestamp: new Date(),
    }]);

    // Proactive suggestions based on portfolio
    const solBalance = getBalance('SOL');
    const hasStaking = assets.some(a => a.symbol === 'mSOL' || a.symbol === 'stSOL');
    
    if (assets.length === 0 || (assets.length === 1 && assets[0].symbol === 'SOL')) {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: 'proactive-1',
          text: 'Que tal começar com um pouquinho em Staking? É simples e seu SOL rende todo dia. 😊',
          isUser: false,
          timestamp: new Date(),
        }]);
      }, 1500);
    } else if (solBalance > 1 && !hasStaking) {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: 'proactive-1',
          text: `Vi que você tem ${solBalance.toFixed(2)} SOL sem aplicação. Isso poderia estar rendendo ~7% ao ano. Quer saber como?`,
          isUser: false,
          timestamp: new Date(),
        }]);
      }, 1500);
    }

    setWelcomeSent(true);
  }, [profile, welcomeSent, getUserProfileData, getBalance, assets]);

  const addMessage = useCallback((text: string, isUser: boolean) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      text,
      isUser,
      timestamp: new Date()
    }]);
  }, []);

  const updateLastAssistantMessage = useCallback((text: string) => {
    setMessages(prev => {
      const last = prev[prev.length - 1];
      if (last && !last.isUser) {
        return [...prev.slice(0, -1), { ...last, text }];
      }
      return [...prev, { id: Date.now().toString(), text, isUser: false, timestamp: new Date() }];
    });
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  const toggleMinimized = useCallback(() => setIsMinimized(prev => !prev), []);
  const clearConfirmation = useCallback(() => setPendingConfirmation(null), []);

  const buildHistory = useCallback((userInput: string): ChatMessage[] => {
    const history: ChatMessage[] = messages
      .filter(m => m.id !== 'welcome' && !m.id.startsWith('proactive'))
      .map(m => ({
        role: m.isUser ? 'user' as const : 'assistant' as const,
        content: m.text,
      }));
    history.push({ role: 'user', content: userInput });
    return history;
  }, [messages]);

  // ── Execute complete intent ──
  const executeCompleteIntent = useCallback((intent: AlfredIntent) => {
    const validation = validateIntent(intent, balanceProvider);

    if (validation.warnings.length > 0) {
      validation.warnings.forEach(w => addMessage(`⚠️ ${w}`, false));
    }

    if (!validation.valid) {
      validation.errors.forEach(e => addMessage(`❌ ${e}`, false));
      addMessage("Operação bloqueada pela validação. Corrija os problemas acima e tente novamente.", false);
      return;
    }
    const params = intent.parameters as any;

    switch (intent.intent) {
      case 'swap': {
        const fromPrice = getPrice(params.token_in);
        const toPrice = getPrice(params.token_out);
        const toAmount = toPrice > 0 ? (params.amount * fromPrice) / toPrice : 0;

        setPendingConfirmation({
          action: 'swap',
          details: {
            amount: params.amount,
            fromToken: params.token_in,
            toToken: params.token_out,
            type: 'swap',
            description: `Swap ${params.amount} ${params.token_in} para ${params.token_out}`,
          },
          onConfirm: async () => {
            try {
              await executeTrade({
                type: 'SWAP',
                fromCrypto: params.token_in,
                toCrypto: params.token_out,
                fromAmount: params.amount,
                toAmount,
                price: toPrice,
                fee: 0,
                availableBalance: params.amount,
              });
              toast({ title: "Swap executado!", description: `Swap realizado com sucesso.` });
            } catch (e) {
              console.error('Swap error:', e);
              toast({ title: "Erro no swap", description: "Ocorreu um erro.", variant: "destructive" });
            }
            setPendingConfirmation(null);
          },
          onCancel: () => { setPendingConfirmation(null); addMessage("Swap cancelado.", false); },
        });
        addMessage(`Abrindo confirmação: swap ${params.amount} ${params.token_in} para ${params.token_out}.`, false);
        break;
      }

      case 'staking': {
        const lockDays = params.lock_days || 30;
        setPendingConfirmation({
          action: 'staking',
          details: {
            token: params.token,
            amount: params.amount,
            period: lockDays,
            type: 'staking',
            description: `Staking ${params.amount} ${params.token} por ${lockDays} dias`,
          },
          onConfirm: async () => {
            try {
              await createStakingPosition(params.token, params.amount, 8.5);
              toast({ title: "Staking realizado!", description: `Staking de ${params.amount} ${params.token}.` });
            } catch (e) {
              console.error('Staking error:', e);
              toast({ title: "Erro no staking", description: "Ocorreu um erro.", variant: "destructive" });
            }
            setPendingConfirmation(null);
          },
          onCancel: () => { setPendingConfirmation(null); addMessage("Staking cancelado.", false); },
        });
        addMessage(`Abrindo confirmação: staking ${params.amount} ${params.token}.`, false);
        break;
      }

      case 'lending': {
        setPendingConfirmation({
          action: 'lending',
          details: {
            amount: params.amount,
            token: params.token,
            type: 'lending',
            description: `Empréstimo ${params.amount} ${params.token}`,
          },
          onConfirm: async () => {
            try {
              await createLendingPosition(params.token, params.amount, 5.5);
              toast({ title: "Empréstimo realizado!", description: `Empréstimo de ${params.amount} ${params.token}.` });
            } catch (e) {
              console.error('Lending error:', e);
              toast({ title: "Erro no empréstimo", description: "Ocorreu um erro.", variant: "destructive" });
            }
            setPendingConfirmation(null);
          },
          onCancel: () => { setPendingConfirmation(null); addMessage("Empréstimo cancelado.", false); },
        });
        addMessage(`Abrindo confirmação: emprestar ${params.amount} ${params.token}.`, false);
        break;
      }

      case 'borrow': {
        setPendingBorrowingIntent({
          borrowAsset: params.token_out,
          borrowAmount: params.amount,
          collateralAsset: params.collateral_token,
        });
        addMessage(`Abrindo confirmação: tomar emprestado ${params.amount} ${params.token_out} usando ${params.collateral_token} como garantia.`, false);
        break;
      }

      case 'insurance': {
        if (params.insurance_type === 'blockchain') {
          setPendingBlockchainInsurance({
            coverageAmount: params.coverage_amount_usd,
            riskType: params.risk_type,
            durationDays: params.duration_days,
            paymentToken: params.payment_token,
          });
        } else {
          setPendingP2PInsurance({
            coverageAmount: params.coverage_amount_usd,
            riskType: params.risk_type,
            durationDays: params.duration_days,
          });
        }
        addMessage(`Abrindo confirmação de seguro.`, false);
        break;
      }

      default:
        addMessage("Operação não reconhecida.", false);
    }
  }, [addMessage, executeTrade, createStakingPosition, createLendingPosition, toast, balanceProvider]);

  // ── Fallback to streaming chat ──
  const fallbackToChat = useCallback(async (userInput: string, conversationHistory: ChatMessage[]) => {
    addMessage('', false);
    const profileData = getUserProfileData();

    await streamAlfred(
      {
        messages: conversationHistory,
        walletAddress: walletAddress || undefined,
        userProfile: profileData,
        sessionId: sessionId || undefined,
      },
      (_token, fullText) => updateLastAssistantMessage(fullText),
      (fullText) => {
        if (!fullText) updateLastAssistantMessage("Desculpe, não consegui processar sua solicitação.");
        setIsLoading(false);
      },
      async (error) => {
        console.warn('Streaming failed:', error);
        try {
          const result = await queryAlfred(userInput, walletAddress || undefined, getUserProfileData());
          updateLastAssistantMessage(result.reply || result.error || "Erro ao processar.");
        } catch {
          updateLastAssistantMessage("Desculpe, ocorreu um erro. Tente novamente.");
        }
        setIsLoading(false);
      }
    );
  }, [addMessage, getUserProfileData, walletAddress, sessionId, updateLastAssistantMessage]);

  const DEBOUNCE_MS = 500;

  // ── Main sendMessage ──
  const sendMessage = useCallback(async (userInput: string) => {
    if (!userInput.trim()) return;

    const now = Date.now();
    if (now - lastSendTime.current < DEBOUNCE_MS) return;
    lastSendTime.current = now;

    const cleanInput = sanitizeInput(userInput);
    addMessage(cleanInput, true);
    setIsLoading(true);

    const conversationHistory = buildHistory(cleanInput);
    const profileData = getUserProfileData();

    try {
      // STEP 1: Slot-filling for pending intent
      if (pendingIntent && pendingIntent.missing_fields.length > 0) {
        const nextField = pendingIntent.missing_fields[0] as string;
        const numVal = parseFloat(cleanInput.replace(',', '.'));
        const value = !isNaN(numVal) && /^\d/.test(cleanInput.trim()) ? numVal : cleanInput.trim().toUpperCase();

        const updatedIntent = fillIntentSlot(pendingIntent, nextField, value);
        const result = processIntentResponse(updatedIntent);

        if (result.type === 'complete_operation' && result.intent) {
          setPendingIntent(null);
          executeCompleteIntent(result.intent);
          setIsLoading(false);
          return;
        }

        if (result.type === 'missing_fields' && result.intent) {
          setPendingIntent(result.intent);
          addMessage(result.question || "Por favor, informe o próximo campo.", false);
          setIsLoading(false);
          return;
        }
      }

      // STEP 2: LLM Intent Engine
      const intentResult = await queryIntentEngine(
        conversationHistory,
        walletAddress || undefined,
        profileData,
        sessionId || undefined
      );

      if (intentResult.intent) {
        const processed = processIntentResponse(intentResult.intent);

        switch (processed.type) {
          case 'complete_operation':
            setPendingIntent(null);
            executeCompleteIntent(processed.intent!);
            setIsLoading(false);
            return;

          case 'missing_fields':
            setPendingIntent(processed.intent!);
            addMessage(processed.question || "Preciso de mais informações.", false);
            setIsLoading(false);
            return;

          case 'explanation':
            setPendingIntent(null);
            if (processed.message) {
              addMessage(processed.message, false);
              setIsLoading(false);
            } else {
              await fallbackToChat(cleanInput, conversationHistory);
            }
            return;

          case 'low_confidence':
            console.log('[Alfred] Low confidence, trying regex fallback');
            break;

          case 'parse_error':
            console.warn('[Alfred] Intent parse error, trying regex fallback');
            break;
        }
      } else if (intentResult.error) {
        console.warn('[Alfred] Intent engine error:', intentResult.error);
      }

      // STEP 3: Regex fallback
      const regexIntent = detectIntentViaRegex(cleanInput);
      if (regexIntent) {
        const processed = processIntentResponse(regexIntent);

        if (processed.type === 'complete_operation' && processed.intent) {
          executeCompleteIntent(processed.intent);
          setIsLoading(false);
          return;
        }

        if (processed.type === 'missing_fields' && processed.intent) {
          setPendingIntent(processed.intent);
          addMessage(processed.question || "Preciso de mais informações.", false);
          setIsLoading(false);
          return;
        }

        if (processed.type === 'explanation') {
          await fallbackToChat(cleanInput, conversationHistory);
          return;
        }
      }

      // STEP 4: Streaming chat
      await fallbackToChat(cleanInput, conversationHistory);

    } catch (error) {
      console.error('Error in sendMessage:', error);
      addMessage("Desculpe, ocorreu um erro. Tente novamente.", false);
      setIsLoading(false);
    }
  }, [addMessage, buildHistory, getUserProfileData, walletAddress, sessionId, pendingIntent, executeCompleteIntent, fallbackToChat]);

  return {
    messages,
    isLoading,
    isMinimized,
    sendMessage,
    pendingConfirmation,
    pendingBorrowingIntent,
    pendingBlockchainInsurance,
    pendingP2PInsurance,
    pendingStaking,
    pendingSwap,
    setPendingConfirmation,
    toggleMinimized,
    clearConfirmation,
    setPendingBorrowingIntent,
    setPendingBlockchainInsurance,
    setPendingP2PInsurance,
    setPendingStaking,
    setPendingSwap,
    pendingIntent,
    setPendingIntent,
    messagesEndRef,
    addMessage,
    currentContext: pendingIntent,
    setCurrentContext: setPendingIntent as any,
    tokenDisambiguation: null,
    setTokenDisambiguation: () => {},
    disambiguationAttempts: 0,
    setDisambiguationAttempts: () => {},
  };
};
