import { useState, useCallback, useRef, useEffect } from 'react';
import { queryAlfred, queryIntentEngine, streamAlfred, createSession, type ChatMessage } from '@/services/alfred/alfredService';
import { processIntentResponse, sanitizeInput, fillIntentSlot } from '@/services/alfred/intentProcessor';
import { detectIntentViaRegex } from '@/services/alfred/regexFallback';
import { validateIntent } from '@/services/alfred/validationEngine';
import { useTradeActions } from '@/components/trading/hooks/useTradeActions';
import { useStaking } from '@/contexts/StakingContext';
import { useLending } from '@/hooks/useLending';
import { useWallet } from '@/contexts/WalletContext';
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

// ── Price helper ──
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
  const lastSendTime = useRef<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { profile } = useAuth();
  const { executeTrade } = useTradeActions();
  const { createLendingPosition } = useLending();
  const { createStakingPosition, assets } = useWallet();

  // Balance provider for validation engine
  const getBalance = useCallback((symbol: string): number => {
    const asset = assets.find(a => a.symbol === symbol);
    return asset?.amount || 0;
  }, [assets]);
  const balanceProvider = { getBalance };

  // Initialize session
  useEffect(() => {
    const init = async () => {
      const id = await createSession();
      if (id) setSessionId(id);
    };
    init();
  }, []);

  const getUserProfile = useCallback(() => {
    return (profile?.preferences as any)?.userProfile || null;
  }, [profile]);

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

  // ── Build conversation history ──
  const buildHistory = useCallback((userInput: string): ChatMessage[] => {
    const history: ChatMessage[] = messages.map(m => ({
      role: m.isUser ? 'user' as const : 'assistant' as const,
      content: m.text,
    }));
    history.push({ role: 'user', content: userInput });
    return history;
  }, [messages]);

  // ── Validate and execute a complete intent ──
  const executeCompleteIntent = useCallback((intent: AlfredIntent) => {
    // Run validation engine
    const validation = validateIntent(intent, balanceProvider);

    // Show warnings
    if (validation.warnings.length > 0) {
      validation.warnings.forEach(w => addMessage(`⚠️ ${w}`, false));
    }

    // Block if invalid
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
              toast({ title: "Staking realizado!", description: `Staking de ${params.amount} ${params.token} por ${lockDays} dias.` });
            } catch (e) {
              console.error('Staking error:', e);
              toast({ title: "Erro no staking", description: "Ocorreu um erro.", variant: "destructive" });
            }
            setPendingConfirmation(null);
          },
          onCancel: () => { setPendingConfirmation(null); addMessage("Staking cancelado.", false); },
        });
        addMessage(`Abrindo confirmação: staking ${params.amount} ${params.token} por ${lockDays} dias.`, false);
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
              toast({ title: "Empréstimo realizado!", description: `Empréstimo de ${params.amount} ${params.token} com sucesso.` });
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
        addMessage(`Abrindo confirmação: tomar emprestado ${params.amount} ${params.token_out} usando ${params.collateral_token} como colateral.`, false);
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
    const userProfile = getUserProfile();

    await streamAlfred(
      { messages: conversationHistory, userProfile: userProfile || undefined, sessionId: sessionId || undefined },
      (_token, fullText) => updateLastAssistantMessage(fullText),
      (fullText) => {
        if (!fullText) updateLastAssistantMessage("Desculpe, não consegui processar sua solicitação.");
        setIsLoading(false);
      },
      async (error) => {
        console.warn('Streaming failed:', error);
        try {
          const result = await queryAlfred(userInput, userProfile || undefined);
          updateLastAssistantMessage(result.reply || result.error || "Erro ao processar.");
        } catch {
          updateLastAssistantMessage("Desculpe, ocorreu um erro. Tente novamente.");
        }
        setIsLoading(false);
      }
    );
  }, [addMessage, getUserProfile, sessionId, updateLastAssistantMessage]);

  // ── Debounce constant ──
  const DEBOUNCE_MS = 500;

  // ── Main sendMessage: LLM Intent Engine first → Regex fallback ──
  const sendMessage = useCallback(async (userInput: string) => {
    if (!userInput.trim()) return;

    // Debounce: reject if sent within DEBOUNCE_MS of last send
    const now = Date.now();
    if (now - lastSendTime.current < DEBOUNCE_MS) return;
    lastSendTime.current = now;

    const cleanInput = sanitizeInput(userInput);
    addMessage(cleanInput, true);
    setIsLoading(true);

    const conversationHistory = buildHistory(cleanInput);
    const userProfile = getUserProfile();

    try {
      // ── STEP 1: If there's a pending intent with missing fields, try slot-filling ──
      if (pendingIntent && pendingIntent.missing_fields.length > 0) {
        const nextField = pendingIntent.missing_fields[0] as string;

        // Try to parse the value (number or string)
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

      // ── STEP 2: Call LLM Intent Engine ──
      const intentResult = await queryIntentEngine(conversationHistory, userProfile || undefined, sessionId || undefined);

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
              // No message from intent, fall back to streaming chat
              await fallbackToChat(cleanInput, conversationHistory);
            }
            return;

          case 'low_confidence':
            // Low confidence → try regex fallback
            console.log('[Alfred] Low confidence from LLM, trying regex fallback');
            break;

          case 'parse_error':
            console.warn('[Alfred] Intent parse error, trying regex fallback');
            break;
        }
      } else if (intentResult.error) {
        console.warn('[Alfred] Intent engine error:', intentResult.error);
      }

      // ── STEP 3: Regex fallback ──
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
          // Explanation detected by regex → use streaming chat for actual answer
          await fallbackToChat(cleanInput, conversationHistory);
          return;
        }
      }

      // ── STEP 4: No intent detected → streaming chat ──
      await fallbackToChat(cleanInput, conversationHistory);

    } catch (error) {
      console.error('Error in sendMessage:', error);
      addMessage("Desculpe, ocorreu um erro. Tente novamente.", false);
      setIsLoading(false);
    }
  }, [addMessage, buildHistory, getUserProfile, sessionId, pendingIntent, executeCompleteIntent, fallbackToChat]);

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
    // Legacy compatibility
    currentContext: pendingIntent,
    setCurrentContext: setPendingIntent as any,
    tokenDisambiguation: null,
    setTokenDisambiguation: () => {},
    disambiguationAttempts: 0,
    setDisambiguationAttempts: () => {},
  };
};
