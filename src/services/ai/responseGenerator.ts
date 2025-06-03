
import { UserIntention } from "./intentionDetector";
import { ConversationMemory, getRecentlyMentionedCrypto } from "./conversationMemory";
import { WalletSummary, formatWalletForResponse, checkSufficientBalance } from "./walletIntegration";

/**
 * Gera respostas contextuais baseadas na intenção, memória e dados da carteira
 */
export function generateContextualResponse(
  intention: UserIntention,
  memory: ConversationMemory,
  walletData: WalletSummary,
  originalMessage: string
): string {
  console.log("💬 Gerando resposta contextual:", { intention, walletData });
  
  switch (intention.type) {
    case 'greeting':
      return generateGreetingResponse(walletData);
    
    case 'confirmation':
      return "Show! Fazendo isso pra você agora... 🚀";
    
    case 'crypto_response':
      return generateCryptoResponseReply(intention, memory, walletData);
    
    case 'amount_response':
      return generateAmountResponseReply(intention, walletData);
    
    case 'buy':
      return generateBuyResponse(intention, walletData);
    
    case 'portfolio':
      return generatePortfolioResponse(walletData);
    
    case 'incomplete_command':
      return generateIncompleteCommandResponse(intention, memory, walletData);
    
    default:
      return generateFallbackResponse(walletData);
  }
}

function generateGreetingResponse(walletData: WalletSummary): string {
  const walletInfo = formatWalletForResponse(walletData);
  
  const greetings = [
    `Eae! 😊 Sou o Alfred, seu parceiro de cripto. Você tem ${walletInfo}. O que vamos fazer hoje?`,
    `Olá! 🚀 Aqui é o Alfred. Vi que você tem ${walletInfo}. Em que posso ajudar?`,
    `Opa! 👋 Alfred aqui. Sua carteira tem ${walletInfo}. Bora fazer uns trades?`
  ];
  
  return greetings[Math.floor(Math.random() * greetings.length)];
}

function generateCryptoResponseReply(
  intention: UserIntention,
  memory: ConversationMemory,
  walletData: WalletSummary
): string {
  const crypto = intention.targetCrypto!;
  
  if (memory.pendingAction.amount && memory.pendingAction.sourceCrypto) {
    if (memory.pendingAction.amount === 'all') {
      return `Perfeito! Vou usar todo seu saldo de ${memory.pendingAction.sourceCrypto} pra comprar ${crypto}. Bora fazer? 🚀`;
    } else {
      return `Massa! Vou usar ${memory.pendingAction.amount} ${memory.pendingAction.sourceCrypto} pra comprar ${crypto}. Confirma? 🚀`;
    }
  }
  
  return `Excelente escolha! ${crypto} é uma ótima moeda. Quanto você quer investir? Você tem ${formatWalletForResponse(walletData)}.`;
}

function generateAmountResponseReply(intention: UserIntention, walletData: WalletSummary): string {
  const { amount, sourceCrypto, targetCrypto } = intention;
  
  if (!targetCrypto) {
    return "Ops, não lembro qual crypto você quer comprar. Pode me lembrar?";
  }
  
  const amountNum = parseFloat(amount!);
  const balanceCheck = checkSufficientBalance(walletData, amountNum, sourceCrypto);
  
  if (!balanceCheck.hasBalance) {
    return `Eita! ${balanceCheck.message}. Quer ajustar o valor ou usar outra moeda?`;
  }
  
  if (sourceCrypto) {
    return `Show! Vou usar ${amount} ${sourceCrypto} pra comprar ${targetCrypto}. Bora fazer? 🚀`;
  } else {
    return `Perfeito! Vou comprar ${targetCrypto} usando R$ ${amount}. Confirma? 🚀`;
  }
}

function generateBuyResponse(intention: UserIntention, walletData: WalletSummary): string {
  const { targetCrypto, amount, sourceCrypto, isComplete, missingInfo } = intention;
  
  if (isComplete) {
    // Comando completo - verificar saldo e gerar confirmação
    const amountNum = amount === 'all' ? 0 : parseFloat(amount!);
    
    if (amount !== 'all') {
      const balanceCheck = checkSufficientBalance(walletData, amountNum, sourceCrypto);
      if (!balanceCheck.hasBalance) {
        return `Eita! ${balanceCheck.message}. Quer ajustar o valor?`;
      }
    }
    
    if (amount === 'all' && sourceCrypto) {
      return `Show! Vou usar todo seu saldo de ${sourceCrypto} pra comprar ${targetCrypto}. Bora fazer? 🚀`;
    } else if (sourceCrypto) {
      return `Massa! Vou usar ${amount} ${sourceCrypto} pra comprar ${targetCrypto}. Confirma? 🚀`;
    } else {
      return `Perfeito! Vou comprar ${targetCrypto} usando R$ ${amount}. Bora fazer? 🚀`;
    }
  }
  
  // Comando incompleto
  if (!targetCrypto) {
    return `Show! Quer comprar qual crypto? Bitcoin, Ethereum, Solana...? Você tem ${formatWalletForResponse(walletData)} disponível.`;
  }
  
  if (!amount) {
    const stablecoinSuggestion = walletData.primaryStablecoins.length > 0 
      ? ` Você tem ${walletData.primaryStablecoins[0].amount.toFixed(2)} ${walletData.primaryStablecoins[0].symbol} disponível.`
      : '';
    
    return `Beleza! Quer comprar ${targetCrypto}. Quanto você quer investir?${stablecoinSuggestion}`;
  }
  
  return `Tranquilo! Faltam algumas informações. ${missingInfo.join(' e ')}.`;
}

function generatePortfolioResponse(walletData: WalletSummary): string {
  if (!walletData.hasBalance) {
    return "Sua carteira está vazia. Que tal começar comprando algumas cryptos? 💰";
  }
  
  let response = `Sua carteira tem ${formatWalletForResponse(walletData)}! 📊\n\n`;
  
  if (walletData.topAssets.length > 0) {
    response += "Seus principais ativos:\n";
    walletData.topAssets.forEach((asset, index) => {
      response += `${index + 1}. ${asset.amount.toFixed(4)} ${asset.symbol} (R$ ${asset.value.toFixed(2)})\n`;
    });
  }
  
  if (walletData.stakingCount > 0) {
    response += `\n🎯 Você tem ${walletData.stakingCount} posição(ões) em staking gerando rendimento!`;
  }
  
  return response;
}

function generateIncompleteCommandResponse(
  intention: UserIntention,
  memory: ConversationMemory,
  walletData: WalletSummary
): string {
  const recentCrypto = getRecentlyMentionedCrypto(memory);
  
  if (recentCrypto) {
    return `Show! Quer comprar ${recentCrypto}. Quanto você quer investir? Você tem ${formatWalletForResponse(walletData)}.`;
  }
  
  const responses = [
    `Massa! Qual crypto você quer comprar? Você tem ${formatWalletForResponse(walletData)} disponível. 🚀`,
    `Beleza! Me fala qual moeda você quer pegar e quanto vai investir? 💰`,
    `Show! Em qual crypto você quer aplicar? Bitcoin, Ethereum, Solana...? 📈`
  ];
  
  return responses[Math.floor(Math.random() * responses.length)];
}

function generateFallbackResponse(walletData: WalletSummary): string {
  const responses = [
    `Opa! Não entendi direito. Quer comprar, vender, ou ver sua carteira? Você tem ${formatWalletForResponse(walletData)}. 🤔`,
    `Eae! Me explica melhor o que você quer fazer? Posso ajudar com trades, staking, seguros... 💡`,
    `Show! Pode detalhar? Assim consigo te ajudar certinho. Sua carteira tem ${formatWalletForResponse(walletData)}. ✨`
  ];
  
  return responses[Math.floor(Math.random() * responses.length)];
}
