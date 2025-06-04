
import { ConversationMemory } from "./conversationMemory";
import { WalletSummary } from "./walletIntegration";
import { getTokenSymbol } from "./utils";

export interface UserIntention {
  type: 'greeting' | 'buy' | 'sell' | 'swap' | 'stake' | 'withdraw_stake' | 'lend' | 'borrow' | 'transfer' | 'insurance' | 'portfolio' | 'balance_check' | 'price_alert' | 'educational' | 'confirmation' | 'crypto_response' | 'amount_response' | 'help' | 'incomplete_command' | 'unknown';
  confidence: number;
  targetCrypto?: string;
  amount?: string;
  sourceCrypto?: string;
  targetCrypto2?: string; // Para swaps
  insuranceType?: string;
  alertPrice?: string;
  alertDirection?: 'above' | 'below';
  isComplete: boolean;
  missingInfo: string[];
  rawMessage: string;
}

/**
 * Detecta a intenção do usuário baseado na mensagem, contexto e dados da carteira
 */
export function detectUserIntention(
  message: string,
  memory: ConversationMemory,
  walletData: WalletSummary
): UserIntention {
  const cleanMessage = message.trim().toLowerCase();
  
  console.log("🔍 Analisando intenção:", { message: cleanMessage, memory, walletData });
  
  // 1. Verificar saudações
  if (isGreeting(cleanMessage)) {
    return {
      type: 'greeting',
      confidence: 0.95,
      isComplete: true,
      missingInfo: [],
      rawMessage: message
    };
  }
  
  // 2. Verificar confirmações
  if (memory.conversationFlow.isWaitingForConfirmation && isConfirmation(cleanMessage)) {
    return {
      type: 'confirmation',
      confidence: 0.9,
      isComplete: true,
      missingInfo: [],
      rawMessage: message
    };
  }
  
  // 3. Verificar resposta simples de crypto
  if (memory.conversationFlow.isWaitingForCrypto) {
    const cryptoResponse = detectCryptoResponse(cleanMessage);
    if (cryptoResponse) {
      return {
        type: 'crypto_response',
        confidence: 0.85,
        targetCrypto: cryptoResponse,
        isComplete: memory.pendingAction.amount !== null,
        missingInfo: memory.pendingAction.amount ? [] : ['amount'],
        rawMessage: message
      };
    }
  }
  
  // 4. Verificar resposta de valor
  if (memory.conversationFlow.isWaitingForAmount) {
    const amountResponse = detectAmountResponse(cleanMessage);
    if (amountResponse) {
      return {
        type: 'amount_response',
        confidence: 0.85,
        amount: amountResponse.amount,
        sourceCrypto: amountResponse.sourceCrypto,
        targetCrypto: memory.pendingAction.targetCrypto || undefined,
        isComplete: true,
        missingInfo: [],
        rawMessage: message
      };
    }
  }

  // 5. Detectar comandos de compra
  const buyIntention = detectBuyIntention(cleanMessage, memory, walletData);
  if (buyIntention.confidence > 0.5) {
    return buyIntention;
  }

  // 6. Detectar comandos de venda
  const sellIntention = detectSellIntention(cleanMessage, walletData);
  if (sellIntention.confidence > 0.5) {
    return sellIntention;
  }

  // 7. Detectar comandos de swap/troca
  const swapIntention = detectSwapIntention(cleanMessage, walletData);
  if (swapIntention.confidence > 0.5) {
    return swapIntention;
  }

  // 8. Detectar comandos de staking
  const stakingIntention = detectStakingIntention(cleanMessage, walletData);
  if (stakingIntention.confidence > 0.5) {
    return stakingIntention;
  }

  // 9. Detectar comandos de empréstimo/lending
  const lendingIntention = detectLendingIntention(cleanMessage, walletData);
  if (lendingIntention.confidence > 0.5) {
    return lendingIntention;
  }

  // 10. Detectar comandos de seguro
  const insuranceIntention = detectInsuranceIntention(cleanMessage);
  if (insuranceIntention.confidence > 0.5) {
    return insuranceIntention;
  }

  // 11. Detectar alertas de preço
  const alertIntention = detectPriceAlertIntention(cleanMessage);
  if (alertIntention.confidence > 0.5) {
    return alertIntention;
  }

  // 12. Detectar perguntas educacionais
  const educationalIntention = detectEducationalIntention(cleanMessage);
  if (educationalIntention.confidence > 0.5) {
    return educationalIntention;
  }

  // 13. Verificar comandos de portfolio
  if (detectPortfolioCommands(cleanMessage)) {
    return {
      type: 'portfolio',
      confidence: 0.8,
      isComplete: true,
      missingInfo: [],
      rawMessage: message
    };
  }

  // 14. Verificar comandos de saldo
  const balanceIntention = detectBalanceCheckIntention(cleanMessage);
  if (balanceIntention.confidence > 0.5) {
    return balanceIntention;
  }
  
  // 15. Comandos incompletos com contexto
  if (/compr[ae]r?|invest[ae]r?|peg[ae]r?|colocar.*grana/i.test(cleanMessage)) {
    return {
      type: 'incomplete_command',
      confidence: 0.6,
      isComplete: false,
      missingInfo: ['crypto', 'amount'],
      rawMessage: message
    };
  }
  
  return {
    type: 'unknown',
    confidence: 0.3,
    isComplete: false,
    missingInfo: [],
    rawMessage: message
  };
}

function isGreeting(message: string): boolean {
  return /^(oi|olá|eae|e ai|ola|hey|hi|hello|bom dia|boa tarde|boa noite|alfred|salve|fala|beleza)$/i.test(message);
}

function isConfirmation(message: string): boolean {
  return /^(sim|confirmo|confirmar|confirma|pode|confirmado|claro|ok|yes|bora|vamos|vai|dale|isso|massa|show|beleza|perfeito|exato|correto|é isso)$/i.test(message);
}

function detectCryptoResponse(message: string): string | null {
  const cryptoMatch = message.match(/^(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|doge|dogecoin|shib|shiba)$/i);
  return cryptoMatch ? getTokenSymbol(cryptoMatch[1]) : null;
}

function detectAmountResponse(message: string): { amount: string; sourceCrypto?: string } | null {
  // Detectar padrões como "10.000 USDT", "R$ 5000", "usar 2000 DAI"
  const amountCryptoMatch = message.match(/(?:usar\s+|gastar\s+|investir\s+)?([0-9,.]+)\s+(usdt|dai|btc|ethereum|eth|solana|usdc|busd)/i);
  if (amountCryptoMatch) {
    return {
      amount: amountCryptoMatch[1].replace(/[,.]/g, ''),
      sourceCrypto: getTokenSymbol(amountCryptoMatch[2])
    };
  }
  
  const reaisMatch = message.match(/(?:r\$\s*)?([0-9,.]+)(?:\s*reais?)?/i);
  if (reaisMatch) {
    return {
      amount: reaisMatch[1].replace(/[,.]/g, '')
    };
  }
  
  return null;
}

function detectBuyIntention(
  message: string,
  memory: ConversationMemory,
  walletData: WalletSummary
): UserIntention {
  const buyPatterns = [
    /compr[ae]r?/i,
    /adquir[ae]r?/i,
    /invest[ae]r?/i,
    /peg[ae]r?/i,
    /aplic[ae]r?/i,
    /adiciona.*em/i,
    /colocar.*grana.*em/i,
    /meter.*dinheiro.*em/i,
    /botar.*grana.*em/i,
    /quero.*btc|eth|sol|ada|avax|matic|dot|link|xrp|doge/i,
    /alfred.*me ajuda.*compr/i,
    /vou.*compr/i,
    /preciso.*de.*btc|eth|sol/i
  ];

  const isBuyCommand = buyPatterns.some(pattern => pattern.test(message));
  
  if (!isBuyCommand) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }
  
  // Extrair informações do comando
  const cryptoMatch = message.match(/(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|doge|dogecoin|shib|shiba)/i);
  const targetCrypto = cryptoMatch ? getTokenSymbol(cryptoMatch[1]) : null;
  
  const amountMatch = message.match(/([0-9,.]+)\s*(usdt|dai|btc|eth|reais?|r\$)?/i);
  const amount = amountMatch ? amountMatch[1].replace(/[,.]/g, '') : null;
  
  const sourceCryptoMatch = message.match(/(?:usar?|com|usando|adiciona|gastar|investir)\s+(?:[0-9,.]+\s+)?(usdt|dai|btc|eth|busd|usdc)/i);
  const sourceCrypto = sourceCryptoMatch ? getTokenSymbol(sourceCryptoMatch[1]) : null;
  
  const fullBalanceMatch = message.match(/(?:todo|toda|tudo).*(?:saldo|que tenho|grana|dinheiro).*(?:de\s+)?(usdt|dai|btc|eth)/i);
  const isFullBalance = !!fullBalanceMatch;
  const fullBalanceCrypto = fullBalanceMatch ? getTokenSymbol(fullBalanceMatch[1]) : null;
  
  const missingInfo: string[] = [];
  if (!targetCrypto) missingInfo.push('crypto');
  if (!amount && !isFullBalance) missingInfo.push('amount');
  
  return {
    type: 'buy',
    confidence: 0.8,
    targetCrypto: targetCrypto || undefined,
    amount: isFullBalance ? 'all' : amount || undefined,
    sourceCrypto: fullBalanceCrypto || sourceCrypto || undefined,
    isComplete: missingInfo.length === 0,
    missingInfo,
    rawMessage: message
  };
}

function detectSellIntention(message: string, walletData: WalletSummary): UserIntention {
  const sellPatterns = [
    /vend[ae]r?/i,
    /liquid[ae]r?/i,
    /convert.*em.*d[óo]lar/i,
    /me desfazer/i,
    /alfred.*me ajuda.*vend/i,
    /sair.*de.*btc|eth|sol/i,
    /desfazer.*posição/i,
    /realizar.*lucro/i,
    /tirar.*profit/i
  ];

  const isSellCommand = sellPatterns.some(pattern => pattern.test(message));
  
  if (!isSellCommand) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }

  const cryptoMatch = message.match(/(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|doge|dogecoin|shib|shiba)/i);
  const targetCrypto = cryptoMatch ? getTokenSymbol(cryptoMatch[1]) : null;
  
  const amountMatch = message.match(/([0-9,.]+)/i);
  const amount = amountMatch ? amountMatch[1].replace(/[,.]/g, '') : null;

  const missingInfo: string[] = [];
  if (!targetCrypto) missingInfo.push('crypto');
  if (!amount) missingInfo.push('amount');

  return {
    type: 'sell',
    confidence: 0.8,
    targetCrypto: targetCrypto || undefined,
    amount: amount || undefined,
    isComplete: missingInfo.length === 0,
    missingInfo,
    rawMessage: message
  };
}

function detectSwapIntention(message: string, walletData: WalletSummary): UserIntention {
  const swapPatterns = [
    /troc[ae]r?/i,
    /swap/i,
    /convert[ae]r?/i,
    /converta/i,
    /alfred.*troca/i,
    /mudar.*de.*btc.*para.*eth/i,
    /(bitcoin|btc|ethereum|eth).*por.*(ethereum|eth|bitcoin|btc|usdc|usdt)/i,
    /trocar.*meu.*btc.*por/i,
    /aca.*swap/i,
    /fazer.*swap/i
  ];

  const isSwapCommand = swapPatterns.some(pattern => pattern.test(message));
  
  if (!isSwapCommand) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }

  // Melhor detecção para "swap dos 12.000 bitcoins para USDT"
  const fromToMatch = message.match(/(?:swap|troc[ae]r?).*?(?:dos?|de)\s*([0-9,.]+)\s*(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|doge|dogecoin|shib|shiba)s?\s*(?:para|por|to)\s*(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|usdt|usdc|doge|dogecoin|shib|shiba)/i);
  
  let sourceCrypto = null;
  let targetCrypto = null;
  let amount = null;
  
  if (fromToMatch) {
    amount = fromToMatch[1].replace(/[,.]/g, '');
    sourceCrypto = getTokenSymbol(fromToMatch[2]);
    targetCrypto = getTokenSymbol(fromToMatch[3]);
  } else {
    // Fallback para detecção original
    const fromMatch = message.match(/(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|doge|dogecoin|shib|shiba)/i);
    const toMatch = message.match(/(?:por|para|em|to)\s*(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|usdt|usdc|doge|dogecoin|shib|shiba)/i);
    
    sourceCrypto = fromMatch ? getTokenSymbol(fromMatch[1]) : null;
    targetCrypto = toMatch ? getTokenSymbol(toMatch[1]) : null;
    
    const amountMatch = message.match(/([0-9,.]+)/i);
    amount = amountMatch ? amountMatch[1].replace(/[,.]/g, '') : null;
  }

  const missingInfo: string[] = [];
  if (!sourceCrypto) missingInfo.push('source_crypto');
  if (!targetCrypto) missingInfo.push('target_crypto');
  if (!amount) missingInfo.push('amount');

  return {
    type: 'swap',
    confidence: 0.8,
    sourceCrypto: sourceCrypto || undefined,
    targetCrypto: targetCrypto || undefined,
    amount: amount || undefined,
    isComplete: missingInfo.length === 0,
    missingInfo,
    rawMessage: message
  };
}

function detectStakingIntention(message: string, walletData: WalletSummary): UserIntention {
  const stakingPatterns = [
    /stak[e]?|staking/i,
    /rendimento/i,
    /aplicar/i,
    /coloca[r]?.*em.*staking/i,
    /ganhar.*apy/i,
    /stake.*eth|sol|ada/i,
    /render.*com.*crypto/i,
    /juros.*compostos/i,
    /renda.*passiva/i
  ];

  const isStakingCommand = stakingPatterns.some(pattern => pattern.test(message));
  
  if (!isStakingCommand) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }

  const cryptoMatch = message.match(/(ethereum|eth|solana|sol|cardano|ada|usdc|dot|matic)/i);
  const targetCrypto = cryptoMatch ? getTokenSymbol(cryptoMatch[1]) : null;
  
  const amountMatch = message.match(/([0-9,.]+)/i);
  const amount = amountMatch ? amountMatch[1].replace(/[,.]/g, '') : null;

  const missingInfo: string[] = [];
  if (!targetCrypto) missingInfo.push('crypto');
  if (!amount) missingInfo.push('amount');

  return {
    type: 'stake',
    confidence: 0.8,
    targetCrypto: targetCrypto || undefined,
    amount: amount || undefined,
    isComplete: missingInfo.length === 0,
    missingInfo,
    rawMessage: message
  };
}

function detectLendingIntention(message: string, walletData: WalletSummary): UserIntention {
  const lendingPatterns = [
    /empr[ée]stimo/i,
    /financ/i,
    /colateral/i,
    /alfred.*empréstim/i,
    /colocar.*como.*colateral/i,
    /preciso.*de.*dinheiro/i,
    /quero.*emprestar/i,
    /tomar.*empréstimo/i
  ];

  const isLendingCommand = lendingPatterns.some(pattern => pattern.test(message));
  
  if (!isLendingCommand) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }

  return {
    type: 'lend',
    confidence: 0.8,
    isComplete: true,
    missingInfo: [],
    rawMessage: message
  };
}

function detectInsuranceIntention(message: string): UserIntention {
  const insurancePatterns = [
    /seguro/i,
    /prote[çc][ãa]o/i,
    /full coverage/i,
    /p2p insurance/i,
    /blockchain insurance/i,
    /smart contract.*falha/i,
    /mintar.*nft.*seguro/i,
    /proteger.*meus.*ativos/i,
    /cobertura.*completa/i,
    /segurança.*carteira/i
  ];

  const isInsuranceCommand = insurancePatterns.some(pattern => pattern.test(message));
  
  if (!isInsuranceCommand) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }

  let insuranceType = 'general';
  if (/full coverage/i.test(message)) insuranceType = 'full_coverage';
  else if (/p2p/i.test(message)) insuranceType = 'p2p';
  else if (/blockchain/i.test(message)) insuranceType = 'blockchain';

  return {
    type: 'insurance',
    confidence: 0.8,
    insuranceType,
    isComplete: true,
    missingInfo: [],
    rawMessage: message
  };
}

function detectPriceAlertIntention(message: string): UserIntention {
  const alertPatterns = [
    /me avise.*quando/i,
    /notifi.*quando/i,
    /alerta.*se/i,
    /compre.*quando.*bater/i,
    /compra.*autom[áa]tica/i,
    /me fala.*quando.*bitcoin.*chegar/i,
    /alarme.*para.*eth/i,
    /aviso.*se.*subir.*ou.*cair/i
  ];

  const isAlertCommand = alertPatterns.some(pattern => pattern.test(message));
  
  if (!isAlertCommand) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }

  const cryptoMatch = message.match(/(bitcoin|btc|ethereum|eth|solana|sol|doge|dogecoin|shib|shiba)/i);
  const targetCrypto = cryptoMatch ? getTokenSymbol(cryptoMatch[1]) : null;
  
  const priceMatch = message.match(/([0-9,.]+)/i);
  const alertPrice = priceMatch ? priceMatch[1].replace(/[,.]/g, '') : null;
  
  const direction = /cair|para baixo|below|descer|baixar/i.test(message) ? 'below' : 'above';

  const missingInfo: string[] = [];
  if (!targetCrypto) missingInfo.push('crypto');
  if (!alertPrice) missingInfo.push('price');

  return {
    type: 'price_alert',
    confidence: 0.8,
    targetCrypto: targetCrypto || undefined,
    alertPrice: alertPrice || undefined,
    alertDirection: direction,
    isComplete: missingInfo.length === 0,
    missingInfo,
    rawMessage: message
  };
}

function detectEducationalIntention(message: string): UserIntention {
  const educationalPatterns = [
    /me explique/i,
    /o que [ée]/i,
    /alfred.*explica/i,
    /como funciona/i,
    /qual.*vantagem/i,
    /preciso entender/i,
    /me ensina/i,
    /quero aprender/i,
    /não sei.*o.*que.*é/i,
    /qual.*diferença/i
  ];

  const isEducationalCommand = educationalPatterns.some(pattern => pattern.test(message));
  
  if (!isEducationalCommand) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }

  return {
    type: 'educational',
    confidence: 0.8,
    isComplete: true,
    missingInfo: [],
    rawMessage: message
  };
}

function detectPortfolioCommands(message: string): boolean {
  const portfolioPatterns = [
    /resumo.*portf[óo]lio/i,
    /me mostra.*portf[óo]lio/i,
    /como est[áa].*desempenho/i,
    /resumo.*semanal|mensal|anual/i,
    /hist[óo]rico.*carteira/i,
    /relat[óo]rio/i,
    /meu.*saldo.*total/i,
    /performance.*carteira/i,
    /como.*está.*minha.*carteira/i,
    /situação.*dos.*meus.*investimentos/i
  ];

  return portfolioPatterns.some(pattern => pattern.test(message));
}

function detectBalanceCheckIntention(message: string): UserIntention {
  const balancePattern = /quanto.*tenho.*(?:de|em)\s*(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|doge|dogecoin|shib|shiba)/i;
  
  const match = message.match(balancePattern);
  if (!match) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }

  const targetCrypto = getTokenSymbol(match[1]);

  return {
    type: 'balance_check',
    confidence: 0.8,
    targetCrypto,
    isComplete: true,
    missingInfo: [],
    rawMessage: message
  };
}
