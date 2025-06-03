import { ChatMessage } from "./types";
import { HF_API_KEY, HF_MODEL_ID, HF_SYSTEM_PROMPT } from "./huggingface-config";

// Lista de cryptos suportadas para melhor reconhecimento
const SUPPORTED_CRYPTOS = [
  "BTC", "Bitcoin", "ETH", "Ethereum", "SOL", "Solana", 
  "AVAX", "Avalanche", "ADA", "Cardano", "MATIC", "Polygon",
  "DOT", "Polkadot", "LINK", "Chainlink", "XRP", "Ripple",
  "USDT", "Tether", "USDC", "USD Coin", "DAI"
];

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  try {
    console.log("Enviando para Hugging Face API com modelo:", HF_MODEL_ID);
    
    // Verificar se já tem mensagem do sistema
    const hasSystemMessage = messages.some(msg => msg.role === 'system');
    
    // Só adicionar se não existir
    const formattedMessages = hasSystemMessage
      ? messages
      : [{ role: "system", content: HF_SYSTEM_PROMPT }, ...messages];
    
    // Encontrar a última mensagem do usuário
    let lastUserMessage = "";
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserMessage = messages[i].content;
        break;
      }
    }
    
    // Encontrar a última mensagem do assistente
    let lastAssistantMessage = "";
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') {
        lastAssistantMessage = messages[i].content;
        break;
      }
    }
    
    // Verificar se o assistente estava pedindo confirmação
    const actionMatch = lastAssistantMessage.match(/\[ACTION:([^\]]+)\](.*?)($|\[ACTION:)/);
    const isConfirmationResponse = /Bora fazer/.test(lastAssistantMessage);
    const isUserConfirming = /\b(sim|confirmo|confirmar|confirma|pode|confirmado|claro|ok|yes|bora|vamos|vai|dale)\b/i.test(lastUserMessage);
    
    // Se o usuário confirmou e tinha ação pendente, executar
    if (isConfirmationResponse && isUserConfirming && actionMatch) {
      console.log("Usuário confirmou ação, retornando tag:", actionMatch[0]);
      return `Opa, bora lá então! Fazendo isso pra você agora... 🚀\n\n${actionMatch[0]}`;
    }
    
    // Verificar perguntas educacionais primeiro
    if (isEducationalQuestion(lastUserMessage)) {
      return handleEducationalQuestion(lastUserMessage);
    }
    
    // Detectar tipo de comando e gerar resposta apropriada
    if (isGreeting(lastUserMessage)) {
      return "Eae, tudo bem? 😊 Sou o Alfred, seu parceiro de cripto aqui na WhAiLe! Posso te ajudar com trades, staking, seguros, relatórios e muito mais. O que vamos fazer hoje?";
    }
    
    // Detectar comandos de origem de fundos (novo)
    const sourceOnlyCommand = detectSourceOnlyCommand(lastUserMessage);
    if (sourceOnlyCommand) {
      return sourceOnlyCommand;
    }
    
    // Sistema inteligente de detecção de comandos de compra
    const buyCommandResult = detectBuyCommand(lastUserMessage);
    if (buyCommandResult) {
      return buyCommandResult;
    }
    
    // Relatórios de portfólio
    if (/(?:resumo|relatório|relatorio|análise|analise|mostra|me mostra).*(?:portfólio|portfolio|carteira)/i.test(lastUserMessage)) {
      const periodMatch = lastUserMessage.match(/(diário|diario|semanal|mensal|daily|weekly|monthly)/i);
      const period = periodMatch ? getPeriodFromText(periodMatch[1]) : 'current';
      
      return `Show! Vou pegar o relatório ${period === 'current' ? 'atual' : period} da sua carteira. Bora dar uma olhada? 📊\n\n[ACTION:PORTFOLIO_REPORT] period=${period}`;
    }
    
    // Alertas de preço e ordens condicionais
    if (/(?:avise|alerte|notifique|crie alerta|me avisa).*(?:quando|se).*(?:bitcoin|btc|ethereum|eth)/i.test(lastUserMessage)) {
      const cryptoMatch = lastUserMessage.match(/(bitcoin|btc|ethereum|eth|sol|solana|ada|cardano)/i);
      const priceMatch = lastUserMessage.match(/(?:cair|subir|chegar|bater).*?(?:para|a|em)\s*r?\$?\s*([0-9,.]+)/i);
      const actionMatch = lastUserMessage.match(/(comprar|compre|vender|venda)/i);
      const amountMatch = lastUserMessage.match(/(?:com|usar|investir)\s*r?\$?\s*([0-9,.]+)/i);
      
      if (cryptoMatch && priceMatch) {
        const symbol = getTokenSymbol(cryptoMatch[1]);
        const targetPrice = priceMatch[1].replace(/[,.]/g, '');
        const action = actionMatch ? (actionMatch[1].includes('compr') ? 'buy' : 'sell') : 'buy';
        const amount = amountMatch ? amountMatch[1].replace(/[,.]/g, '') : '';
        
        let alertMessage = `Tranquilo! Vou criar um alerta pra ${action === 'buy' ? 'comprar' : 'vender'} ${symbol} quando o preço ${action === 'buy' ? 'cair pra' : 'subir pra'} R$ ${targetPrice}`;
        if (amount) alertMessage += ` usando R$ ${amount}`;
        alertMessage += `. Bora fazer isso? 🔔\n\n[ACTION:CREATE_ALERT] symbol=${symbol} targetPrice=${targetPrice} action=${action}`;
        if (amount) alertMessage += ` amount=${amount}`;
        
        return alertMessage;
      }
    }
    
    // Ativação de seguros
    if (/(?:ativ[ae]|contrat[ae]|habilit[ae]|adquir[ae]|quero).*seguro/i.test(lastUserMessage)) {
      if (/voo|aéreo|aereo|flight/i.test(lastUserMessage)) {
        return "Opa, seguro de voo é uma boa! Vou ativar pra você se proteger contra cancelamentos e atrasos. Bora fazer? ✈️\n\n[ACTION:ACTIVATE_INSURANCE] type=flight";
      } else if (/viagem|travel/i.test(lastUserMessage)) {
        return "Show! Seguro de viagem é essencial. Vou ativar pra você ficar de boa nas suas aventuras! Bora? 🧳\n\n[ACTION:ACTIVATE_INSURANCE] type=travel";
      } else if (/saúde|saude|health/i.test(lastUserMessage)) {
        return "Massa! Cuidar da saúde é fundamental. Vou ativar seu seguro de saúde agora. Confirma? 🏥\n\n[ACTION:ACTIVATE_INSURANCE] type=health";
      } else if (/cripto|crypto|blockchain/i.test(lastUserMessage)) {
        return "Excelente escolha! Seguro cripto te protege contra hacks e bugs de smart contracts. Vou ativar pra você! Bora? 🔒\n\n[ACTION:ACTIVATE_INSURANCE] type=crypto";
      } else {
        return "Eae! Qual seguro você tá pensando em ativar?\n\n🛩️ Seguro Voo - proteção contra cancelamentos\n🧳 Seguro Viagem - bagagem e emergências\n🏥 Seguro Saúde - despesas médicas\n🔒 Seguro Cripto - proteção contra hacks\n\nSó me falar qual você quer!";
      }
    }
    
    // Ações da comunidade
    if (/(?:poste|publique|compartilhe|post[ae]).*(?:comunidade|community|feed)/i.test(lastUserMessage)) {
      const contentMatch = lastUserMessage.match(/(?:"|'|`)(.+?)(?:"|'|`)|(?:que|:)\s*(.+?)(?:\.|$)/);
      if (contentMatch) {
        const content = contentMatch[1] || contentMatch[2];
        return `Massa! Vou postar isso na comunidade: "${content}". A galera vai curtir! Bora? 📱\n\n[ACTION:POST_COMMUNITY] content=${encodeURIComponent(content)}`;
      } else {
        return "Show! O que você quer compartilhar com a galera da comunidade?";
      }
    }
    
    // Comandos de venda
    const sellPattern = /vend[ae][r]?|liquid[ae][r]?|(me\s*desfazer|desfaça).*\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple|posição|posicao)/i;
    
    if (sellPattern.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      if (matches) {
        const symbol = getTokenSymbol(matches[1]);
        const amountMatch = lastUserMessage.match(/([0-9,.]+)/);
        const amount = amountMatch ? amountMatch[1].replace(/[,.]/g, '') : "all";
        
        if (amount === "all") {
          return `Tranquilo! Vou vender toda sua posição de ${symbol}. Confirma essa venda? 💰\n\n[ACTION:SELL] symbol=${symbol} amount=all`;
        } else {
          return `Show! Vou vender ${amount} ${symbol} pra você. Bora fazer isso? 💰\n\n[ACTION:SELL] symbol=${symbol} amount=${amount}`;
        }
      }
    }
    
    // Comandos de troca/swap
    const swapPattern = /troc[ae][r]?|troque|convert[ae][r]?|converta/i;
    
    if (swapPattern.test(lastUserMessage)) {
      const fromMatches = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple|usdt|dai)/i);
      const toMatches = lastUserMessage.match(/(?:por|para|em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple|usdt|dai)/i);
      
      if (fromMatches && toMatches) {
        const fromAmount = fromMatches[1];
        const fromSymbol = getTokenSymbol(fromMatches[2]);
        const toSymbol = getTokenSymbol(toMatches[1]);
        
        return `Show! Você quer trocar ${fromAmount} ${fromSymbol} por ${toSymbol}. Bora fazer essa troca? 🔄\n\n[ACTION:SWAP] fromSymbol=${fromSymbol} fromAmount=${fromAmount} toSymbol=${toSymbol}`;
      } else if (toMatches) {
        const toSymbol = getTokenSymbol(toMatches[1]);
        return `Legal! Entendi que você quer ${toSymbol}. Mas me fala: qual moeda e quanto você quer trocar?`;
      } else {
        return "Opa! Quais moedas você quer trocar e em qual quantidade?";
      }
    }
    
    // Comandos de staking
    if (/stak[e]?|staking|rendimento|aplicar|coloca[r]?.*\s*(em|na).*\s*(staking|rendimento|aplicação)/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/([0-9,.]+)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      if (matches) {
        const amount = matches[1].replace(/[,.]/g, '');
        const symbol = getTokenSymbol(matches[2]);
        return `Massa! Vou colocar ${amount} ${symbol} em staking pra você. Vai render uma graninha! Bora? 📈\n\n[ACTION:STAKE] symbol=${symbol} amount=${amount}`;
      } else {
        return "Show! Qual moeda e quanto você quer colocar em staking?";
      }
    }
    
    // Retirada de staking
    if (/(?:tir(?:e|ar)|sac(?:ar|ue)|retirar|resgatar).*\s*(?:de|do|da)\s*staking/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      if (matches) {
        const amount = matches[1];
        const symbol = getTokenSymbol(matches[2]);
        return `Tranquilo! Vou sacar ${amount} ${symbol} do staking pra você. Bora fazer? 💸\n\n[ACTION:WITHDRAW_STAKE] symbol=${symbol} amount=${amount}`;
      } else {
        return "Beleza! Qual moeda e quanto você quer tirar do staking?";
      }
    }
    
    // Visualizar portfólio
    if (/(?:mostr[ae]|exib[ae]|qual|como está|veja|me mostra).*\s*(?:meu|o meu|o|a minha)\s*(?:portfolio|portfólio|carteira|saldo|posição|posicao|balance)/i.test(lastUserMessage)) {
      return "Opa! Vou mostrar como tá sua carteira agora. Só um instante... 📊\n\n[ACTION:SHOW_PORTFOLIO]";
    }
    
    // Verificar saldo de ativo específico
    if (/quanto\s*(?:eu)?\s*tenho\s*(?:em|de)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      if (matches) {
        const symbol = getTokenSymbol(matches[1]);
        return `Show! Deixa eu verificar quanto você tem de ${symbol}... 🔍\n\n[ACTION:CHECK_BALANCE] symbol=${symbol}`;
      }
    }
    
    // Comandos de transferência
    if (/envi[ae][r]?|transfer[ae][r]?|mand[ae][r]?/i.test(lastUserMessage)) {
      const amountMatch = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      const addressMatch = lastUserMessage.match(/(0x[a-fA-F0-9]{40}|bc1[a-zA-Z0-9]{39,59})/i);
      
      if (amountMatch && addressMatch) {
        const amount = amountMatch[1];
        const symbol = getTokenSymbol(amountMatch[2]);
        const toAddress = addressMatch[1];
        
        // Determinar rede baseado no símbolo
        let network = "";
        if (symbol === "BTC") network = "Bitcoin";
        else if (symbol === "ETH") network = "Ethereum";
        else if (symbol === "SOL") network = "Solana";
        else if (symbol === "AVAX") network = "Avalanche";
        else if (symbol === "ADA") network = "Cardano";
        else if (symbol === "MATIC") network = "Polygon";
        else network = "Ethereum";
        
        return `Opa! Você quer mandar ${amount} ${symbol} pro endereço ${toAddress}. Lembrando que essa operação não tem volta, hein! Confirma? ⚠️\n\n[ACTION:TRANSFER] symbol=${symbol} amount=${amount} toAddress=${toAddress} network=${network}`;
      } else if (amountMatch) {
        const amount = amountMatch[1];
        const symbol = getTokenSymbol(amountMatch[2]);
        return `Beleza! Pra qual endereço você quer enviar ${amount} ${symbol}?`;
      } else {
        return "Show! Me fala: quanto e qual moeda você quer transferir, e pra qual endereço?";
      }
    }
    
    // Ações de seguimento contextuais
    if (/agora\s+fa[çc]a\s+staking\s+disso|fa[çc]a\s+staking\s+(?:dele|dela|disso)|coloque\s+(?:ele|isso)\s+em\s+staking/i.test(lastUserMessage)) {
      // Procurar nas mensagens anteriores pela operação mais recente
      let recentSymbol = null;
      let recentAmount = null;
      
      for (let i = messages.length - 2; i >= 0; i--) {
        if (messages[i].role === 'assistant') {
          const content = messages[i].content;
          if (/Ação concluída: (BUY|SWAP)/i.test(content)) {
            const symbolMatch = content.match(/(?:Moeda|Para):\s*([A-Z]+)/i);
            const amountMatch = content.match(/(?:Quantidade|recebe):\s*([\d.]+)/i);
            
            if (symbolMatch) {
              recentSymbol = symbolMatch[1];
              if (amountMatch) {
                recentAmount = amountMatch[1];
              }
              break;
            }
          }
        }
      }
      
      if (recentSymbol) {
        return `Opa, boa ideia! Você quer fazer staking do ${recentSymbol} que acabou de ${recentAmount ? `comprar (${recentAmount} ${recentSymbol})` : 'pegar'}. Vai render legal! Bora? 📈\n\n[ACTION:STAKE] symbol=${recentSymbol} amount=${recentAmount || "all"}`;
      }
    }
    
    // Fallback amigável para comandos incompletos
    if (/compr[ae][r]?|vend[ae][r]?|troc[ae][r]?|envi[ae][r]?|transfer[ae][r]?/i.test(lastUserMessage)) {
      if (!(/quanto|valor|[0-9]/.test(lastUserMessage))) {
        if (/compr[ae][r]?|adquir[ae][r]?/i.test(lastUserMessage)) {
          if (/btc|bitcoin/i.test(lastUserMessage)) {
            return "Show! Bitcoin é sempre uma boa. Quanto BTC você quer comprar? Ou qual valor em reais você quer investir?";
          } else if (/eth|ethereum/i.test(lastUserMessage)) {
            return "Massa! Ethereum tá sempre em alta. Quanto ETH você quer ou qual valor você quer investir?";
          } else if (/sol|solana/i.test(lastUserMessage)) {
            return "Opa! Solana é uma boa pedida. Quanto SOL você quer ou qual grana você quer colocar?";
          } else {
            return "Tranquilo! Qual crypto você quer comprar e por quanto?";
          }
        }
        else if (/vend[ae][r]?/i.test(lastUserMessage)) {
          return "Beleza! Me fala qual crypto e quanto você quer vender?";
        }
        else if (/troc[ae][r]?/i.test(lastUserMessage)) {
          return "Show! Quais moedas você quer trocar e em qual quantidade?";
        }
      }
    }
    
    // Fallback amigável para comandos não reconhecidos
    return "Eae! Como seu parceiro de cripto, posso te ajudar com:\n\n💰 **Trades**: comprar, vender, trocar\n📈 **Investimentos**: staking, empréstimos\n🛡️ **Seguros**: proteção P2P pra tudo\n📊 **Relatórios**: como tá sua carteira\n🔔 **Alertas**: te aviso quando o preço bater\n👥 **Comunidade**: posts e interações\n\nO que vamos fazer hoje? 😊";
    
  } catch (error) {
    console.error("Erro no serviço Hugging Face:", error);
    throw error;
  }
}

// Nova função para detectar comandos onde usuário especifica apenas origem dos fundos
function detectSourceOnlyCommand(message: string): string | null {
  // Detectar comandos que especificam origem mas não destino
  const sourceOnlyPatterns = [
    /(?:use|usar|utiliz[ae])\s+(?:todo|toda|tudo).*(?:meu|minha)\s+saldo\s+(?:de|do|da)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i,
    /(?:use|usar|utiliz[ae])\s+(?:meu|minha)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i,
    /(?:investe?|invest[ae])\s+(?:meu|minha)\s+([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i,
    /(?:gaste?|gastar)\s+(?:todo|toda|tudo).*(?:meu|minha)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i
  ];
  
  for (const pattern of sourceOnlyPatterns) {
    const match = message.match(pattern);
    if (match) {
      // Extrair a moeda de origem
      let sourceCrypto = null;
      let isFullBalance = false;
      let sourceAmount = null;
      
      // Detectar se é todo o saldo
      if (/(?:todo|toda|tudo)/i.test(message)) {
        isFullBalance = true;
      }
      
      // Extrair moeda de origem
      const cryptoMatch = message.match(/(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i);
      if (cryptoMatch) {
        sourceCrypto = getTokenSymbol(cryptoMatch[1]);
      }
      
      // Extrair quantidade específica se houver
      const amountMatch = message.match(/([0-9,.]+)/);
      if (amountMatch && !isFullBalance) {
        sourceAmount = amountMatch[1].replace(/[,.]/g, '');
      }
      
      if (sourceCrypto) {
        if (isFullBalance) {
          return `Beleza! Quer usar todo seu saldo de ${sourceCrypto} pra comprar qual crypto? Bitcoin, Ethereum, Solana... me fala aí! 😊`;
        } else if (sourceAmount) {
          return `Show! Quer investir ${sourceAmount} ${sourceCrypto}. Em qual crypto você quer aplicar essa grana? BTC, ETH, SOL...? 💰`;
        } else {
          return `Tranquilo! Quer usar seu ${sourceCrypto}. Qual crypto você quer comprar com ele? Me fala qual te interessa! 🚀`;
        }
      }
    }
  }
  
  return null;
}

// Sistema inteligente de detecção de comandos de compra
function detectBuyCommand(message: string): string | null {
  // Detectar se é comando de compra
  const isBuyCommand = /compr[ae][r]?|adquir[ae][r]?|invest[ae][r]?|peg[ae][r]?|coloc[ae][r]?.*dinheiro|aplic[ae][r]?.*em/i.test(message);
  
  if (!isBuyCommand) return null;
  
  // Extrair informações do comando
  const cryptoInfo = extractCryptoFromMessage(message);
  const amountInfo = extractAmountFromMessage(message);
  const sourceInfo = extractSourceFromMessage(message);
  
  console.log("Detectou comando de compra:", { cryptoInfo, amountInfo, sourceInfo });
  
  // Se não identificou qual crypto comprar
  if (!cryptoInfo.symbol) {
    return "Eae! Vi que você quer fazer uma compra. Qual criptomoeda você quer comprar? Bitcoin, Ethereum, Solana... me fala aí! 😊";
  }
  
  // Se não especificou quanto nem origem
  if (!amountInfo.hasAmount && !sourceInfo.hasSource) {
    return `Show! Você quer comprar ${cryptoInfo.symbol}. Agora me fala: quanto você quer investir? Pode ser um valor em reais ou usar seu saldo de alguma moeda como USDT, DAI...`;
  }
  
  // Se especificou "todo saldo" mas não disse de qual moeda
  if (amountInfo.isFullBalance && !sourceInfo.sourceCrypto) {
    return `Tranquilo! Quer usar todo seu saldo pra comprar ${cryptoInfo.symbol}. De qual moeda? USDT, DAI, ou alguma outra que você tem?`;
  }
  
  // Se especificou quantidade específica mas não disse com que pagar
  if (amountInfo.specificAmount && !sourceInfo.hasSource) {
    return `Beleza! Você quer ${amountInfo.specificAmount} ${cryptoInfo.symbol}. Com qual moeda você quer pagar? USDT, reais, ou outra?`;
  }
  
  // Se especificou valor em reais
  if (amountInfo.reaisAmount) {
    return `Massa! Vou comprar ${cryptoInfo.symbol} usando R$ ${amountInfo.reaisAmount}. Bora fazer? 🚀\n\n[ACTION:BUY] symbol=${cryptoInfo.symbol} usingAmount=${amountInfo.reaisAmount}`;
  }
  
  // Se quer usar todo saldo de uma crypto específica
  if (amountInfo.isFullBalance && sourceInfo.sourceCrypto) {
    return `Show! Vou usar todo seu saldo de ${sourceInfo.sourceCrypto} pra comprar ${cryptoInfo.symbol}. Bora fazer essa compra? 🚀\n\n[ACTION:BUY] symbol=${cryptoInfo.symbol} usingCrypto=${sourceInfo.sourceCrypto} useFullBalance=true`;
  }
  
  // Se especificou quantidade específica de uma crypto para usar
  if (sourceInfo.sourceCrypto && sourceInfo.sourceAmount) {
    return `Tranquilo! Vou usar ${sourceInfo.sourceAmount} ${sourceInfo.sourceCrypto} pra comprar ${cryptoInfo.symbol}. Bora? 🚀\n\n[ACTION:BUY] symbol=${cryptoInfo.symbol} usingCrypto=${sourceInfo.sourceCrypto} usingAmount=${sourceInfo.sourceAmount}`;
  }
  
  // Se especificou quantidade específica do ativo alvo
  if (amountInfo.specificAmount) {
    return `Legal! Você quer ${amountInfo.specificAmount} ${cryptoInfo.symbol}. Com qual moeda você quer pagar? USDT, reais...?`;
  }
  
  return null;
}

// Extração de informações sobre crypto alvo
function extractCryptoFromMessage(message: string): { symbol: string | null, name: string | null } {
  const cryptoPattern = /(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp)/i;
  const match = message.match(cryptoPattern);
  
  if (match) {
    const symbol = getTokenSymbol(match[1]);
    return { symbol, name: match[1] };
  }
  
  return { symbol: null, name: null };
}

// Extração de informações sobre quantidade
function extractAmountFromMessage(message: string): {
  hasAmount: boolean;
  isFullBalance: boolean;
  specificAmount: string | null;
  reaisAmount: string | null;
} {
  // Detectar "todo saldo", "tudo", "usar tudo"
  const fullBalancePattern = /(?:todo|toda|tudo).*(?:saldo|que tenho)|usar.*(?:todo|tudo)|(?:todo|tudo).*(?:meu|minha)/i;
  const isFullBalance = fullBalancePattern.test(message);
  
  // Detectar valores em reais
  const reaisPattern = /(?:r\$|reais?)\s*([0-9,.]+)|([0-9,.]+)\s*(?:r\$|reais?)/i;
  const reaisMatch = message.match(reaisPattern);
  const reaisAmount = reaisMatch ? (reaisMatch[1] || reaisMatch[2]).replace(/[,.]/g, '') : null;
  
  // Detectar quantidade específica
  const specificPattern = /([0-9]+(?:\.[0-9]+)?)\s*(?:de\s*)?(?:bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada)/i;
  const specificMatch = message.match(specificPattern);
  const specificAmount = specificMatch ? specificMatch[1] : null;
  
  const hasAmount = isFullBalance || !!reaisAmount || !!specificAmount;
  
  return {
    hasAmount,
    isFullBalance,
    specificAmount,
    reaisAmount
  };
}

// Extração de informações sobre moeda de origem
function extractSourceFromMessage(message: string): {
  hasSource: boolean;
  sourceCrypto: string | null;
  sourceAmount: string | null;
} {
  // Detectar "usando", "com", "de", "saldo de"
  const sourcePattern = /(?:usando|com|usar|saldo de|meu)\s+(?:([0-9,.]+)\s+)?(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i;
  const sourceMatch = message.match(sourcePattern);
  
  if (sourceMatch) {
    const sourceAmount = sourceMatch[1] ? sourceMatch[1].replace(/[,.]/g, '') : null;
    const sourceCrypto = getTokenSymbol(sourceMatch[2]);
    
    return {
      hasSource: true,
      sourceCrypto,
      sourceAmount
    };
  }
  
  // Detectar apenas menção a valor em reais
  const reaisPattern = /reais?|r\$/i;
  const hasReais = reaisPattern.test(message);
  
  return {
    hasSource: hasReais,
    sourceCrypto: hasReais ? "BRL" : null,
    sourceAmount: null
  };
}

// Funções auxiliares
function isEducationalQuestion(message: string): boolean {
  const questionPatterns = [
    /o que é|como funciona|que tipo|qual o risco|explique|me explique|qual a diferença|pra que serve|para que serve/i,
    /staking|stake|lending|empréstimo|seguro|comunidade|portfólio|carteira|token|moeda|crypto|cripto|blockchain|defi/i
  ];
  
  return questionPatterns[0].test(message) && questionPatterns[1].test(message);
}

function handleEducationalQuestion(message: string): string {
  if (/o que é|como funciona|explique|me explique/.test(message) && /staking|stake/.test(message)) {
    return "Opa! Staking é tipo um depósito a prazo do mundo cripto, cara. Você bloqueia seus tokens por um tempo e ganha recompensas. É uma boa! Quer fazer staking de alguma coisa?";
  }
  
  if (/o que é|como funciona|explique|me explique/.test(message) && /lending|emprestar|empréstimo/.test(message)) {
    return "Tranquilo! No lending você pode emprestar seus tokens e ganhar juros, ou pegar emprestado usando seus tokens como garantia. É tipo um banco, mas descentralizado! Quer tentar?";
  }
  
  if (/como funciona|qual o risco|explique|me explique/.test(message) && /seguro/.test(message)) {
    return "Show! Os seguros P2P usam smart contracts pra te proteger contra perrengues como cancelamento de voo ou perda de bagagem. É automatizado e transparente! Quer ativar algum?";
  }
  
  return "Boa pergunta! O mundo cripto tem muito coisa legal. Posso te explicar mais sobre algo específico ou prefere partir pra ação? O que você quer fazer?";
}

function isGreeting(message: string): boolean {
  return /^(olá|oi|eae|eai|hey|hello|bom dia|boa tarde|boa noite|opa)/i.test(message);
}

function getTokenSymbol(token: string): string {
  const symbols: Record<string, string> = {
    'btc': 'BTC', 'bitcoin': 'BTC',
    'eth': 'ETH', 'ethereum': 'ETH',
    'sol': 'SOL', 'solana': 'SOL',
    'avax': 'AVAX', 'avalanche': 'AVAX',
    'ada': 'ADA', 'cardano': 'ADA',
    'matic': 'MATIC', 'polygon': 'MATIC',
    'usdt': 'USDT', 'dai': 'DAI',
    'dot': 'DOT', 'polkadot': 'DOT',
    'link': 'LINK', 'chainlink': 'LINK',
    'xrp': 'XRP', 'ripple': 'XRP',
    'usdc': 'USDC'
  };
  
  return symbols[token.toLowerCase()] || token.toUpperCase();
}

function getPeriodFromText(period: string): string {
  const periods: Record<string, string> = {
    'diário': 'daily', 'diario': 'daily', 'daily': 'daily',
    'semanal': 'weekly', 'weekly': 'weekly',
    'mensal': 'monthly', 'monthly': 'monthly'
  };
  
  return periods[period.toLowerCase()] || 'current';
}
