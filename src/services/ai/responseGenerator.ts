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
    `Salve! 🚀 Aqui é o Alfred. Vi que você tem ${walletInfo}. Em que posso te ajudar?`,
    `Opa! 👋 Alfred na área. Sua carteira tem ${walletInfo}. Bora fazer uns trades?`,
    `Fala! 💪 Tudo certo? Você tem ${walletInfo} disponível. Qual vai ser o movimento?`,
    `Beleza! 🔥 Alfred aqui pra te ajudar. Com ${walletInfo} na carteira, o que vamos fazer?`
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
      return `Perfeito! Vou usar todo seu saldo de ${memory.pendingAction.sourceCrypto} pra comprar ${crypto}. Bora fazer essa parada? 🚀`;
    } else {
      return `Massa! Vou usar ${memory.pendingAction.amount} ${memory.pendingAction.sourceCrypto} pra comprar ${crypto}. Confirma aí? 🚀`;
    }
  }
  
  const responses = [
    `Excelente escolha! ${crypto} é uma ótima moeda. Quanto você quer investir? Você tem ${formatWalletForResponse(walletData)}.`,
    `Show de bola! ${crypto} tá com boa perspectiva. Qual valor você quer colocar?`,
    `Boa! ${crypto} é uma pedrada. Me fala quanto você quer investir nessa belezura?`
  ];
  
  return responses[Math.floor(Math.random() * responses.length)];
}

function generateAmountResponseReply(intention: UserIntention, walletData: WalletSummary): string {
  const { amount, sourceCrypto, targetCrypto } = intention;
  
  if (!targetCrypto) {
    return "Opa! Não lembro qual crypto você quer comprar. Pode me relembrar aí?";
  }
  
  const amountNum = parseFloat(amount!);
  const balanceCheck = checkSufficientBalance(walletData, amountNum, sourceCrypto);
  
  if (!balanceCheck.hasBalance) {
    return `Eita! ${balanceCheck.message}. Quer ajustar o valor ou usar outra moeda pra pagar?`;
  }
  
  if (sourceCrypto) {
    return `Show! Vou usar ${amount} ${sourceCrypto} pra comprar ${targetCrypto}. Bora mandar ver? 🚀`;
  } else {
    return `Perfeito! Vou comprar ${targetCrypto} usando R$ ${amount}. Confirma essa operação? 🚀`;
  }
}

function generateBuyResponse(intention: UserIntention, walletData: WalletSummary): string {
  const { targetCrypto, amount, sourceCrypto, isComplete, missingInfo } = intention;
  
  if (isComplete) {
    const amountNum = amount === 'all' ? 0 : parseFloat(amount!);
    
    if (amount !== 'all') {
      const balanceCheck = checkSufficientBalance(walletData, amountNum, sourceCrypto);
      if (!balanceCheck.hasBalance) {
        return `Eita! ${balanceCheck.message}. Quer ajustar o valor ou usar outra grana?`;
      }
    }
    
    if (amount === 'all' && sourceCrypto) {
      const responses = [
        `Show! Vou usar todo seu saldo de ${sourceCrypto} pra comprar ${targetCrypto}. Bora fazer essa compra? 🚀`,
        `Massa! Todo o ${sourceCrypto} virando ${targetCrypto}. Confirma essa jogada? 🔥`,
        `Perfeito! Vou converter todo seu ${sourceCrypto} em ${targetCrypto}. Partiu? 💪`
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    } else if (sourceCrypto) {
      const responses = [
        `Massa! Vou usar ${amount} ${sourceCrypto} pra comprar ${targetCrypto}. Confirma? 🚀`,
        `Show! ${amount} ${sourceCrypto} virando ${targetCrypto}. Bora fazer? 🔥`,
        `Beleza! Comprando ${targetCrypto} com ${amount} ${sourceCrypto}. Partiu? 💎`
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    } else {
      const responses = [
        `Perfeito! Vou comprar ${targetCrypto} usando R$ ${amount}. Bora fazer? 🚀`,
        `Show! Investindo R$ ${amount} em ${targetCrypto}. Confirma? 💰`,
        `Massa! R$ ${amount} direto pro ${targetCrypto}. Partiu? 🔥`
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }
  }
  
  if (!targetCrypto) {
    const responses = [
      `Show! Quer comprar qual crypto? Bitcoin, Ethereum, Solana...? Você tem ${formatWalletForResponse(walletData)} disponível.`,
      `Beleza! Qual moeda você quer pegar hoje? Tenho várias opções massa aqui!`,
      `Massa! Em qual crypto você quer investir? Me conta aí qual tá no seu radar!`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!amount) {
    const stablecoinSuggestion = walletData.primaryStablecoins.length > 0 
      ? ` Você tem ${walletData.primaryStablecoins[0].amount.toFixed(2)} ${walletData.primaryStablecoins[0].symbol} disponível.`
      : '';
    
    const responses = [
      `Beleza! Quer comprar ${targetCrypto}. Quanto você quer investir?${stablecoinSuggestion}`,
      `Show! ${targetCrypto} é uma boa. Qual valor você quer colocar nessa parada?`,
      `Massa! ${targetCrypto} no radar. Me fala quanto você quer aplicar!`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  return `Tranquilo! Só faltam algumas informações: ${missingInfo.join(' e ')}.`;
}

function generateSellResponse(intention: UserIntention, walletData: WalletSummary): string {
  const { targetCrypto, amount, isComplete, missingInfo } = intention;
  
  if (isComplete && targetCrypto && amount) {
    const asset = walletData.assets.find(a => a.symbol.toUpperCase() === targetCrypto.toUpperCase());
    if (!asset) {
      return `Ops! Você não tem ${targetCrypto} na sua carteira pra vender. Quer comprar primeiro? 😅`;
    }
    
    const responses = [
      `Beleza! Vou vender ${amount} ${targetCrypto} pra você. Confirma essa venda? 💰`,
      `Show! Realizando ${amount} ${targetCrypto}. Bora fazer esse profit? 🔥`,
      `Massa! Vendendo ${amount} ${targetCrypto}. Confirma a operação? 💸`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!targetCrypto) {
    const responses = [
      "Show! Qual crypto você quer vender? Me fala aí!",
      "Beleza! Quer realizar qual moeda? Qual você quer vender?",
      "Massa! De qual crypto você quer se desfazer?"
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!amount) {
    const responses = [
      `Tranquilo! Quanto de ${targetCrypto} você quer vender?`,
      `Show! Qual quantidade de ${targetCrypto} você quer realizar?`,
      `Beleza! Quantos ${targetCrypto} você quer converter em grana?`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  return `Preciso de mais informações: ${missingInfo.join(' e ')}.`;
}

function generateSwapResponse(intention: UserIntention, walletData: WalletSummary): string {
  const { sourceCrypto, targetCrypto, amount, isComplete, missingInfo } = intention;
  
  if (isComplete && sourceCrypto && targetCrypto && amount) {
    const responses = [
      `Show! Vou trocar ${amount} ${sourceCrypto} por ${targetCrypto}. Bora fazer essa troca? 🔄`,
      `Massa! Convertendo ${amount} ${sourceCrypto} em ${targetCrypto}. Confirma? 🔀`,
      `Beleza! Swap de ${amount} ${sourceCrypto} para ${targetCrypto}. Partiu? 🔃`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!sourceCrypto) {
    const responses = [
      "Beleza! Qual crypto você quer trocar?",
      "Show! Qual moeda você quer converter?",
      "Massa! De qual crypto você quer se desfazer pra pegar outra?"
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!targetCrypto) {
    const responses = [
      `Massa! Você quer trocar ${sourceCrypto}. Por qual moeda?`,
      `Show! ${sourceCrypto} você já tem. Qual você quer pegar no lugar?`,
      `Beleza! Convertendo ${sourceCrypto}. Qual moeda você quer receber?`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!amount) {
    const responses = [
      `Show! Quanto de ${sourceCrypto} você quer trocar por ${targetCrypto}?`,
      `Massa! Qual quantidade de ${sourceCrypto} vira ${targetCrypto}?`,
      `Beleza! Quantos ${sourceCrypto} você quer converter em ${targetCrypto}?`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  return `Preciso saber: ${missingInfo.join(' e ')}.`;
}

function generateStakingResponse(intention: UserIntention, walletData: WalletSummary): string {
  const { targetCrypto, amount, isComplete, missingInfo } = intention;
  
  if (isComplete && targetCrypto && amount) {
    const responses = [
      `Massa! Vou colocar ${amount} ${targetCrypto} em staking pra você. Vai render uma graninha! Bora? 📈`,
      `Show! ${amount} ${targetCrypto} gerando renda passiva. Confirma essa aplicação? 💰`,
      `Beleza! Stakando ${amount} ${targetCrypto} pra render juros. Partiu? 🔥`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!targetCrypto) {
    const responses = [
      "Show! Qual moeda você quer colocar em staking para render?",
      "Massa! Qual crypto você quer aplicar pra ganhar juros?",
      "Beleza! Qual ativo você quer usar pra gerar renda passiva?"
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!amount) {
    const responses = [
      `Beleza! Quanto de ${targetCrypto} você quer colocar em staking?`,
      `Show! Qual quantidade de ${targetCrypto} você quer aplicar?`,
      `Massa! Quantos ${targetCrypto} você quer usar pra render?`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  return `Preciso saber: ${missingInfo.join(' e ')}.`;
}

function generateLendingResponse(walletData: WalletSummary): string {
  const responses = [
    `Tranquilo! Vou te mostrar as opções de empréstimo baseadas na sua carteira. Você tem ${formatWalletForResponse(walletData)} que pode usar como colateral. 🏦`,
    `Show! Com ${formatWalletForResponse(walletData)} você consegue fazer uns empréstimos massa. Vou te mostrar! 💰`,
    `Beleza! Sua carteira com ${formatWalletForResponse(walletData)} dá pra fazer bons financiamentos. Partiu? 🔥`
  ];
  
  return responses[Math.floor(Math.random() * responses.length)];
}

function generateInsuranceResponse(intention: UserIntention): string {
  const { insuranceType } = intention;
  
  switch (insuranceType) {
    case 'full_coverage':
      const fullCoverageResponses = [
        "Excelente! O Full Coverage Pack oferece proteção completa. Vou te mostrar as opções disponíveis! 🛡️",
        "Show! Cobertura total é sempre uma boa. Vou abrir as opções do Full Coverage! 🔒",
        "Massa! Proteção máxima é o caminho. Partiu Full Coverage Pack? 💪"
      ];
      return fullCoverageResponses[Math.floor(Math.random() * fullCoverageResponses.length)];
    case 'p2p':
      const p2pResponses = [
        "Show! O P2P Insurance Pool é uma ótima opção colaborativa. Vou abrir pra você! 🤝",
        "Massa! Seguro colaborativo é top. Vou te mostrar o P2P Pool! 👥",
        "Beleza! Proteção em comunidade é uma boa. Partiu P2P Insurance? 🌐"
      ];
      return p2pResponses[Math.floor(Math.random() * p2pResponses.length)];
    case 'blockchain':
      const blockchainResponses = [
        "Massa! Blockchain Insurance protege contra falhas de smart contracts. Vou te mostrar! ⛓️",
        "Show! Proteção contra bugs de contrato é essencial. Vou abrir o Blockchain Insurance! 🔐",
        "Beleza! Seguro técnico é fundamental. Partiu Blockchain Insurance? 💻"
      ];
      return blockchainResponses[Math.floor(Math.random() * blockchainResponses.length)];
    default:
      const generalResponses = [
        "Beleza! Temos três tipos de seguro: Blockchain Insurance, P2P Pool e Full Coverage. Qual te interessa? 🛡️",
        "Show! Proteção é essencial! Qual seguro você quer: Blockchain, P2P ou Full Coverage? 🔒",
        "Massa! Segurança primeiro! Temos várias opções de proteção. Qual você prefere? 💪"
      ];
      return generalResponses[Math.floor(Math.random() * generalResponses.length)];
  }
}

function generatePriceAlertResponse(intention: UserIntention): string {
  const { targetCrypto, alertPrice, alertDirection, isComplete } = intention;
  
  if (isComplete && targetCrypto && alertPrice) {
    const direction = alertDirection === 'below' ? 'cair para' : 'subir para';
    const responses = [
      `Show! Vou criar um alerta quando ${targetCrypto} ${direction} ${alertPrice}. Você será notificado! 🔔`,
      `Massa! Alerta criado: ${targetCrypto} ${direction} ${alertPrice}. Te aviso quando rolar! 📢`,
      `Beleza! Monitorando ${targetCrypto} pra te avisar quando ${direction} ${alertPrice}! 👀`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!targetCrypto) {
    const responses = [
      "Beleza! Para qual crypto você quer criar o alerta de preço?",
      "Show! Qual moeda você quer monitorar?",
      "Massa! De qual crypto você quer ficar de olho no preço?"
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (!alertPrice) {
    const responses = [
      `Tranquilo! Qual preço de ${targetCrypto} você quer monitorar?`,
      `Show! Em qual valor de ${targetCrypto} você quer ser avisado?`,
      `Massa! Qual preço-alvo do ${targetCrypto} te interessa?`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  return "Preciso de mais informações para criar seu alerta.";
}

function generateEducationalResponse(message: string): string {
  // Detectar sobre o que a pessoa quer aprender
  if (/staking/i.test(message)) {
    const responses = [
      "Staking é quando você 'trava' suas cryptos para ajudar a validar transações na rede e ganhar recompensas! É como um rendimento passivo. Quer saber mais alguma coisa? 📚",
      "Show! Staking é basicamente você emprestar suas moedas pra rede funcionar e ganhar juros por isso. É tipo uma poupança cripto! 💰",
      "Massa! No staking você bloqueia suas cryptos pra ajudar a rede e recebe recompensas. É renda passiva pura! 🔥"
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (/seguro|insurance/i.test(message)) {
    const responses = [
      "Os seguros cripto protegem seus ativos contra vários riscos: falhas de smart contracts, hacks, volatilidade extrema... É uma proteção extra para seu portfólio! 🛡️",
      "Show! Seguro cripto é tipo um 'plano de saúde' pros seus investimentos. Te protege contra bugs, hacks e outras paradas ruins! 🔒",
      "Massa! Insurance cripto é sua rede de segurança. Se der ruim com contratos ou exchanges, você tá protegido! 💪"
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (/(bitcoin|btc)/i.test(message)) {
    const responses = [
      "Bitcoin é a primeira e maior criptomoeda! É conhecida como 'ouro digital' - uma reserva de valor descentralizada. Funciona numa rede peer-to-peer sem bancos centrais. ₿",
      "Show! Bitcoin é o pai de todas as cryptos. É tipo o ouro digital - limitado, seguro e sem governo controlando! 🔥",
      "Massa! BTC é a moeda original. Funciona sem banco central, é super segura e todo mundo aceita como reserva de valor! 💎"
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  if (/(ethereum|eth)/i.test(message)) {
    const responses = [
      "Ethereum é uma plataforma que permite smart contracts e aplicações descentralizadas (DApps). É como um computador mundial onde você pode rodar programas! 🔗",
      "Show! Ethereum é tipo o 'smartphone' das cryptos. Além de ser moeda, roda aplicativos descentralizados! 📱",
      "Massa! ETH não é só moeda, é uma plataforma inteira! NFTs, DeFi, jogos... tudo roda no Ethereum! 🌐"
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  const fallbackResponses = [
    "Opa! Me manda uma pergunta mais específica que eu te explico direitinho. Posso falar sobre cryptos, staking, seguros, DeFi... 🤓",
    "Beleza! Sobre o que você quer saber? Tenho conhecimento sobre várias paradas do mundo cripto! 💡",
    "Show! Me conta qual assunto te interessa que eu te ensino tudo! Cryptos, DeFi, NFTs... 📚"
  ];
  
  return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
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
