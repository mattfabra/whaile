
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

    case 'sell':
      return generateSellResponse(intention, walletData);

    case 'swap':
      return generateSwapResponse(intention, walletData);

    case 'stake':
      return generateStakingResponse(intention, walletData);

    case 'lend':
      return generateLendingResponse(walletData);

    case 'insurance':
      return generateInsuranceResponse(intention);

    case 'price_alert':
      return generatePriceAlertResponse(intention);

    case 'educational':
      return generateEducationalResponse(originalMessage);

    case 'portfolio':
      return generatePortfolioResponse(walletData);

    case 'balance_check':
      return generateBalanceCheckResponse(intention, walletData);
    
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

function generateSellResponse(intention: UserIntention, walletData: WalletSummary): string {
  const { targetCrypto, amount, isComplete, missingInfo } = intention;
  
  if (isComplete && targetCrypto && amount) {
    // Verificar se tem o asset
    const asset = walletData.assets.find(a => a.symbol.toUpperCase() === targetCrypto.toUpperCase());
    if (!asset) {
      return `Ops! Você não tem ${targetCrypto} na sua carteira para vender.`;
    }
    
    return `Beleza! Vou vender ${amount} ${targetCrypto} pra você. Confirma essa venda? 💰`;
  }
  
  if (!targetCrypto) {
    return "Show! Qual crypto você quer vender? Me fala aí!";
  }
  
  if (!amount) {
    return `Tranquilo! Quanto de ${targetCrypto} você quer vender?`;
  }
  
  return `Preciso de mais informações: ${missingInfo.join(' e ')}.`;
}

function generateSwapResponse(intention: UserIntention, walletData: WalletSummary): string {
  const { sourceCrypto, targetCrypto, amount, isComplete, missingInfo } = intention;
  
  if (isComplete && sourceCrypto && targetCrypto && amount) {
    return `Show! Vou trocar ${amount} ${sourceCrypto} por ${targetCrypto}. Bora fazer essa troca? 🔄`;
  }
  
  if (!sourceCrypto) {
    return "Beleza! Qual crypto você quer trocar?";
  }
  
  if (!targetCrypto) {
    return `Massa! Você quer trocar ${sourceCrypto}. Por qual moeda?`;
  }
  
  if (!amount) {
    return `Show! Quanto de ${sourceCrypto} você quer trocar por ${targetCrypto}?`;
  }
  
  return `Preciso saber: ${missingInfo.join(' e ')}.`;
}

function generateStakingResponse(intention: UserIntention, walletData: WalletSummary): string {
  const { targetCrypto, amount, isComplete, missingInfo } = intention;
  
  if (isComplete && targetCrypto && amount) {
    return `Massa! Vou colocar ${amount} ${targetCrypto} em staking pra você. Vai render uma graninha! Bora? 📈`;
  }
  
  if (!targetCrypto) {
    return "Show! Qual moeda você quer colocar em staking para render?";
  }
  
  if (!amount) {
    return `Beleza! Quanto de ${targetCrypto} você quer colocar em staking?`;
  }
  
  return `Preciso saber: ${missingInfo.join(' e ')}.`;
}

function generateLendingResponse(walletData: WalletSummary): string {
  return `Tranquilo! Vou te mostrar as opções de empréstimo baseadas na sua carteira. Você tem ${formatWalletForResponse(walletData)} que pode usar como colateral. 🏦`;
}

function generateInsuranceResponse(intention: UserIntention): string {
  const { insuranceType } = intention;
  
  switch (insuranceType) {
    case 'full_coverage':
      return "Excelente! O Full Coverage Pack oferece proteção completa. Vou te mostrar as opções disponíveis! 🛡️";
    case 'p2p':
      return "Show! O P2P Insurance Pool é uma ótima opção colaborativa. Vou abrir pra você! 🤝";
    case 'blockchain':
      return "Massa! Blockchain Insurance protege contra falhas de smart contracts. Vou te mostrar! ⛓️";
    default:
      return "Beleza! Temos três tipos de seguro: Blockchain Insurance, P2P Pool e Full Coverage. Qual te interessa? 🛡️";
  }
}

function generatePriceAlertResponse(intention: UserIntention): string {
  const { targetCrypto, alertPrice, alertDirection, isComplete } = intention;
  
  if (isComplete && targetCrypto && alertPrice) {
    const direction = alertDirection === 'below' ? 'cair para' : 'subir para';
    return `Show! Vou criar um alerta quando ${targetCrypto} ${direction} ${alertPrice}. Você será notificado! 🔔`;
  }
  
  if (!targetCrypto) {
    return "Beleza! Para qual crypto você quer criar o alerta de preço?";
  }
  
  if (!alertPrice) {
    return `Tranquilo! Qual preço de ${targetCrypto} você quer monitorar?`;
  }
  
  return "Preciso de mais informações para criar seu alerta.";
}

function generateEducationalResponse(message: string): string {
  // Detectar sobre o que a pessoa quer aprender
  if (/staking/i.test(message)) {
    return "Staking é quando você 'trava' suas cryptos para ajudar a validar transações na rede e ganhar recompensas! É como um rendimento passivo. Quer saber mais alguma coisa? 📚";
  }
  
  if (/seguro|insurance/i.test(message)) {
    return "Os seguros cripto protegem seus ativos contra vários riscos: falhas de smart contracts, hacks, volatilidade extrema... É uma proteção extra para seu portfólio! 🛡️";
  }
  
  if (/(bitcoin|btc)/i.test(message)) {
    return "Bitcoin é a primeira e maior criptomoeda! É conhecida como 'ouro digital' - uma reserva de valor descentralizada. Funciona numa rede peer-to-peer sem bancos centrais. ₿";
  }
  
  if (/(ethereum|eth)/i.test(message)) {
    return "Ethereum é uma plataforma que permite smart contracts e aplicações descentralizadas (DApps). É como um computador mundial onde você pode rodar programas! 🔗";
  }
  
  return "Opa! Me manda uma pergunta mais específica que eu te explico direitinho. Posso falar sobre cryptos, staking, seguros, DeFi... 🤓";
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

function generateBalanceCheckResponse(intention: UserIntention, walletData: WalletSummary): string {
  const { targetCrypto } = intention;
  
  if (!targetCrypto) {
    return "Me fala qual crypto você quer saber o saldo?";
  }
  
  const asset = walletData.assets.find(a => a.symbol.toUpperCase() === targetCrypto.toUpperCase());
  
  if (!asset) {
    return `Você não tem ${targetCrypto} na sua carteira no momento.`;
  }
  
  return `Você tem ${asset.amount.toFixed(6)} ${asset.symbol} na sua carteira, que vale aproximadamente R$ ${asset.value.toFixed(2)}! 💰`;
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
    `Opa! Não entendi direito. Quer comprar, vender, fazer staking, ou ver sua carteira? Você tem ${formatWalletForResponse(walletData)}. 🤔`,
    `Eae! Me explica melhor o que você quer fazer? Posso ajudar com trades, seguros, empréstimos... 💡`,
    `Show! Pode detalhar? Assim consigo te ajudar certinho. Sua carteira tem ${formatWalletForResponse(walletData)}. ✨`
  ];
  
  return responses[Math.floor(Math.random() * responses.length)];
}
