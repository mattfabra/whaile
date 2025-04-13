
import { ChatMessage } from "./types";
import { HF_API_KEY, HF_MODEL_ID, HF_SYSTEM_PROMPT } from "./huggingface-config";

// List of supported cryptos for better recognition
const SUPPORTED_CRYPTOS = [
  "BTC", "Bitcoin", "ETH", "Ethereum", "SOL", "Solana", 
  "AVAX", "Avalanche", "ADA", "Cardano", "MATIC", "Polygon",
  "DOT", "Polkadot", "LINK", "Chainlink", "XRP", "Ripple",
  "USDT", "Tether", "USDC", "USD Coin", "DAI"
];

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  try {
    console.log("Sending to Hugging Face API with model:", HF_MODEL_ID);
    
    // Check if the array already contains a system message
    const hasSystemMessage = messages.some(msg => msg.role === 'system');
    
    // Only add the system message if it doesn't already exist
    const formattedMessages = hasSystemMessage
      ? messages
      : [{ role: "system", content: HF_SYSTEM_PROMPT }, ...messages];
    
    // Find the last user message by iterating from the end
    let lastUserMessage = "";
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserMessage = messages[i].content;
        break;
      }
    }
    
    // Find the last assistant message
    let lastAssistantMessage = "";
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') {
        lastAssistantMessage = messages[i].content;
        break;
      }
    }
    
    // Check if the last assistant message was asking for confirmation
    const actionMatch = lastAssistantMessage.match(/\[ACTION:([^\]]+)\](.*?)($|\[ACTION:)/);
    const isConfirmationResponse = /Confirma esta ação\?/.test(lastAssistantMessage);
    const isUserConfirming = /\b(sim|confirmo|confirmar|confirma|pode|confirmado|claro|ok|yes)\b/i.test(lastUserMessage);
    
    // Log para debug
    console.log("isConfirmationResponse:", isConfirmationResponse);
    console.log("isUserConfirming:", isUserConfirming);
    console.log("actionMatch:", actionMatch);
    
    // Se o usuário está confirmando e a mensagem anterior pedia confirmação, retornar ação com parâmetros
    if (isConfirmationResponse && isUserConfirming && actionMatch) {
      console.log("User confirmed action, returning action tag:", actionMatch[0]);
      return `Processando sua solicitação...\n\n${actionMatch[0]}`;
    }
    
    // Check for educational questions first
    if (isEducationalQuestion(lastUserMessage)) {
      return handleEducationalQuestion(lastUserMessage);
    }
    
    // Detect command type and generate appropriate response
    if (isGreeting(lastUserMessage)) {
      return "Olá! Sou o Alfred, seu assistente na plataforma. Como posso ajudar hoje?";
    }
    
    // Check for staking info request
    if (/quais?\s+(?:s[ãa]o)?\s*(?:as)?\s*op[çc][õo]es\s+(?:de|para)\s+staking/i.test(lastUserMessage)) {
      return "Atualmente oferecemos staking para os seguintes tokens:\n\n- Ethereum (ETH): APY de 5.2%\n- Solana (SOL): APY de 7.1%\n- Avalanche (AVAX): APY de 8.4%\n- Polkadot (DOT): APY de 9.3%\n- Cardano (ADA): APY de 5.8%\n\nDeseja fazer staking de algum desses tokens agora?";
    }
    
    // Check for lending info request
    if (/quais?\s+(?:s[ãa]o)?\s*(?:as)?\s*op[çc][õo]es\s+(?:de|para)\s+empr[ée]stimo|lending/i.test(lastUserMessage)) {
      return "Oferecemos empréstimos nos seguintes tokens:\n\n- USDT: Taxa de 3.5% a.a.\n- USDC: Taxa de 3.7% a.a.\n- DAI: Taxa de 4.1% a.a.\n- ETH: Taxa de 1.8% a.a.\n- BTC: Taxa de 1.5% a.a.\n\nDeseja emprestar ou tomar emprestado algum desses tokens agora?";
    }
    
    // Check for insurance info request
    if (/quais?\s+(?:s[ãa]o)?\s*(?:as)?\s*op[çc][õo]es\s+(?:de|para)\s+seguro|insurance/i.test(lastUserMessage)) {
      return "Oferecemos os seguintes tipos de seguro P2P:\n\n- Seguro Viagem: Proteção para despesas médicas e imprevistos durante viagens\n- Seguro Voo: Compensação por atrasos e cancelamentos de voo\n- Seguro Saúde: Cobertura para despesas médicas emergenciais\n- Seguro Cripto: Proteção contra hacks e vulnerabilidades em Smart Contracts\n\nDeseja ativar algum desses seguros agora?";
    }
    
    // Buy command patterns - improved to catch more crypto names
    const buyPattern = /compr[ae][r]?.*?(?:([0-9]+(?:\.[0-9]+)?)\s*(usdt|usd)?.*\s*(?:de|em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)|(?:de|em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple).*?([0-9]+(?:\.[0-9]+)?)\s*(usdt|usd)?)/i;
    
    const buyMatch = lastUserMessage.match(buyPattern);
    if (buyMatch) {
      // Extract amount and symbol regardless of order in the sentence
      const amount = buyMatch[1] || buyMatch[5] || "100";
      const symbol = getTokenSymbol(buyMatch[3] || buyMatch[4]);
      
      return `Você quer comprar ${symbol} usando ${amount} USDT. Confirma esta ação?\n\n[ACTION:BUY] symbol=${symbol} amount=${amount} price=auto usingSymbol=USDT usingAmount=${amount}`;
    }
    
    // Sell command patterns - improved to catch more crypto names
    const sellPattern = /vend[ae][r]?|liquid[ae][r]?|(me\s*desfazer|desfaça).*\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple|posição|posicao)/i;
    
    if (sellPattern.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      if (matches) {
        const symbol = getTokenSymbol(matches[1]);
        // If amount is specified, extract it
        const amountMatch = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)/);
        const amount = amountMatch ? amountMatch[1] : "todo";
        
        if (amount === "todo") {
          return `Você quer vender toda sua posição de ${symbol}. Confirma esta ação?\n\n[ACTION:SELL] symbol=${symbol} amount=all`;
        } else {
          return `Você quer vender ${amount} ${symbol}. Confirma esta ação?\n\n[ACTION:SELL] symbol=${symbol} amount=${amount}`;
        }
      }
    }
    
    // Swap/Trade command patterns - improved to catch more crypto names
    const swapPattern = /troc[ae][r]?|troque|convert[ae][r]?|converta/i;
    
    if (swapPattern.test(lastUserMessage)) {
      const fromMatches = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple|usdt|dai)/i);
      const toMatches = lastUserMessage.match(/(?:por|para|em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple|usdt|dai)/i);
      
      if (fromMatches && toMatches) {
        const fromAmount = fromMatches[1];
        const fromSymbol = getTokenSymbol(fromMatches[2]);
        const toSymbol = getTokenSymbol(toMatches[1]);
        
        return `Você quer trocar ${fromAmount} ${fromSymbol} por ${toSymbol}. Confirma esta ação?\n\n[ACTION:SWAP] fromSymbol=${fromSymbol} fromAmount=${fromAmount} toSymbol=${toSymbol}`;
      } else if (toMatches) {
        // If only target crypto is specified, ask for more details
        const toSymbol = getTokenSymbol(toMatches[1]);
        return `Entendi que você quer trocar por ${toSymbol}. Qual moeda e quanto você gostaria de trocar?`;
      } else {
        // Generic swap request
        return "Qual moeda e quanto você gostaria de trocar, e por qual moeda?";
      }
    }
    
    // Staking command patterns
    if (/stak[e]?|staking|rendimento|aplicar|coloca[r]?.*\s*(em|na).*\s*(staking|rendimento|aplicação)/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      if (matches) {
        const amount = matches[1];
        const symbol = getTokenSymbol(matches[2]);
        return `Você quer fazer staking de ${amount} ${symbol}. Confirma esta ação?\n\n[ACTION:STAKE] symbol=${symbol} amount=${amount}`;
      } else {
        // If no specific details were provided
        return "Qual moeda e quanto você gostaria de colocar em staking?";
      }
    }
    
    // Unstaking/Withdraw staking command patterns
    if (/(?:tir(?:e|ar)|sac(?:ar|ue)|retirar|resgatar).*\s*(?:de|do|da)\s*staking/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      if (matches) {
        const amount = matches[1];
        const symbol = getTokenSymbol(matches[2]);
        return `Você quer sacar ${amount} ${symbol} de staking. Confirma esta ação?\n\n[ACTION:WITHDRAW_STAKE] symbol=${symbol} amount=${amount}`;
      } else {
        // If no specific details were provided
        return "Qual moeda e quanto você gostaria de retirar do staking?";
      }
    }
    
    // Portfolio balance command pattern
    if (/(?:mostr[ae]|exib[ae]|qual|como está|veja).*\s*(?:meu|o meu|o|a minha)\s*(?:portfolio|portfólio|carteira|saldo|posição|posicao|balance)/i.test(lastUserMessage)) {
      return "Vou consultar suas informações de portfólio. Um momento...\n\n[ACTION:SHOW_PORTFOLIO]";
    }
    
    // Asset balance check pattern
    if (/quanto\s*(?:eu)?\s*tenho\s*(?:em|de)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      if (matches) {
        const symbol = getTokenSymbol(matches[1]);
        return `Vou verificar seu saldo de ${symbol}.\n\n[ACTION:CHECK_BALANCE] symbol=${symbol}`;
      }
    }
    
    // Transfer command patterns
    if (/envi[ae][r]?|transfer[ae][r]?|mand[ae][r]?/i.test(lastUserMessage)) {
      const amountMatch = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
      const addressMatch = lastUserMessage.match(/(0x[a-fA-F0-9]{40}|bc1[a-zA-Z0-9]{39,59})/i);
      
      if (amountMatch && addressMatch) {
        const amount = amountMatch[1];
        const symbol = getTokenSymbol(amountMatch[2]);
        const toAddress = addressMatch[1];
        
        // Determine network based on symbol
        let network = "";
        if (symbol === "BTC") network = "Bitcoin";
        else if (symbol === "ETH") network = "Ethereum";
        else if (symbol === "SOL") network = "Solana";
        else if (symbol === "AVAX") network = "Avalanche";
        else if (symbol === "ADA") network = "Cardano";
        else if (symbol === "MATIC") network = "Polygon";
        else network = "Ethereum"; // Default to Ethereum
        
        return `Você quer enviar ${amount} ${symbol} para o endereço ${toAddress}. Esta ação é irreversível. Confirma?\n\n[ACTION:TRANSFER] symbol=${symbol} amount=${amount} toAddress=${toAddress} network=${network}`;
      } else if (amountMatch) {
        // Only amount and symbol found, but no address
        const amount = amountMatch[1];
        const symbol = getTokenSymbol(amountMatch[2]);
        return `Para qual endereço você deseja enviar ${amount} ${symbol}?`;
      } else {
        // Generic transfer request
        return "Quanto e qual moeda você gostaria de transferir, e para qual endereço?";
      }
    }
    
    // Context-aware follow-up actions
    if (/agora\s+fa[çc]a\s+staking\s+disso|fa[çc]a\s+staking\s+(?:dele|dela|disso)|coloque\s+(?:ele|isso)\s+em\s+staking/i.test(lastUserMessage)) {
      // Look through previous messages to find the most recent crypto operation
      let recentSymbol = null;
      let recentAmount = null;
      
      for (let i = messages.length - 2; i >= 0; i--) {
        if (messages[i].role === 'assistant') {
          const content = messages[i].content;
          // Check if this was a confirmation of a crypto operation
          if (/Ação concluída: (BUY|SWAP)/i.test(content)) {
            // Extract the symbol and potentially amount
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
        return `Você quer fazer staking do ${recentSymbol} que acabou de ${recentAmount ? `adquirir (${recentAmount} ${recentSymbol})` : 'adquirir'}. Confirma esta ação?\n\n[ACTION:STAKE] symbol=${recentSymbol} amount=${recentAmount || "all"}`;
      }
    }
    
    // Insurance activation command patterns
    if (/ativ[ae][r]?|contrat[ae][r]?|habilit[ae][r]?|compr[ae][r]?|adquir[ae][r]?.*\s*seguro/i.test(lastUserMessage)) {
      // Flight insurance
      if (/voo|aéreo|aereo|cancelamento\s*de\s*voo/i.test(lastUserMessage)) {
        return "Você quer ativar um seguro contra cancelamento de voos. Confirma esta ação?\n\n[ACTION:ACTIVATE_INSURANCE] type=flight";
      }
      // Travel insurance
      else if (/viagem|bagagem|mala/i.test(lastUserMessage)) {
        return "Você quer ativar um seguro de viagem. Confirma esta ação?\n\n[ACTION:ACTIVATE_INSURANCE] type=travel";
      }
      // Health insurance
      else if (/saúde|saude|médico|medico|hospital/i.test(lastUserMessage)) {
        return "Você quer ativar um seguro de saúde. Confirma esta ação?\n\n[ACTION:ACTIVATE_INSURANCE] type=health";
      }
      // Generic insurance
      else {
        return "Você gostaria de ativar um seguro. Que tipo de seguro você está interessado?\n(1) Seguro Viagem\n(2) Seguro Voo\n(3) Seguro Saúde\n(4) Seguro Cripto";
      }
    }
    
    // Community post command patterns
    if (/poste|publique|compartilhe|comente|post[ae][r]?|publi[cq]ue[r]?/i.test(lastUserMessage) && /comunidade|rede social|feed/i.test(lastUserMessage)) {
      // Extract the content to be posted
      const matches = lastUserMessage.match(/(?:"|'|`)(.+?)(?:"|'|`)/);
      if (matches) {
        const content = matches[1];
        return `Você quer postar na comunidade: "${content}". Confirma esta ação?\n\n[ACTION:POST_COMMUNITY] content=${encodeURIComponent(content)}`;
      } else {
        return "O que você gostaria de compartilhar na comunidade?";
      }
    }
    
    // Fallback para comandos incompletos
    if (/compr[ae][r]?|vend[ae][r]?|troc[ae][r]?|envi[ae][r]?|transfer[ae][r]?/i.test(lastUserMessage)) {
      // Verifica se o comando está incompleto
      if (!(/quanto|valor|[0-9]/.test(lastUserMessage))) {
        // Para compra incompleta
        if (/compr[ae][r]?|adquir[ae][r]?/i.test(lastUserMessage)) {
          if (/btc|bitcoin/i.test(lastUserMessage)) {
            return "Quanto BTC você gostaria de comprar? Ou qual valor em USDT você gostaria de investir?";
          } else if (/eth|ethereum/i.test(lastUserMessage)) {
            return "Quanto ETH você gostaria de comprar? Ou qual valor em USDT você gostaria de investir?";
          } else if (/sol|solana/i.test(lastUserMessage)) {
            return "Quanto SOL você gostaria de comprar? Ou qual valor em USDT você gostaria de investir?";
          } else {
            return "Qual criptomoeda você gostaria de comprar e por qual valor?";
          }
        }
        // Para venda incompleta
        else if (/vend[ae][r]?/i.test(lastUserMessage)) {
          if (/btc|bitcoin/i.test(lastUserMessage)) {
            return "Quanto BTC você gostaria de vender? Ou deseja vender todo o seu saldo?";
          } else if (/eth|ethereum/i.test(lastUserMessage)) {
            return "Quanto ETH você gostaria de vender? Ou deseja vender todo o seu saldo?";
          } else if (/sol|solana/i.test(lastUserMessage)) {
            return "Quanto SOL você gostaria de vender? Ou deseja vender todo o seu saldo?";
          } else {
            return "Qual criptomoeda você gostaria de vender e em qual quantidade?";
          }
        }
        // Para troca incompleta
        else if (/troc[ae][r]?/i.test(lastUserMessage)) {
          const cryptoMatches = lastUserMessage.match(/(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon)/ig);
          if (cryptoMatches && cryptoMatches.length === 2) {
            return `Quanto ${getTokenSymbol(cryptoMatches[0])} você gostaria de trocar por ${getTokenSymbol(cryptoMatches[1])}?`;
          } else if (cryptoMatches && cryptoMatches.length === 1) {
            return `Quanto ${getTokenSymbol(cryptoMatches[0])} você gostaria de trocar e por qual moeda?`;
          } else {
            return "Quais moedas você gostaria de trocar e em qual quantidade?";
          }
        }
      } else {
        // Simula um comando completo com ação que requer confirmação
        if (/compr[ae][r]?|adquir[ae][r]?/i.test(lastUserMessage) && /btc|bitcoin/i.test(lastUserMessage)) {
          return "Você quer comprar Bitcoin. Confirma esta ação?\n\n[ACTION:BUY] symbol=BTC amount=0.1 usingSymbol=USDT usingAmount=1000";
        } else if (/vend[ae][r]?/i.test(lastUserMessage) && /eth|ethereum/i.test(lastUserMessage)) {
          return "Você quer vender Ethereum. Confirma esta ação?\n\n[ACTION:SELL] symbol=ETH amount=0.5";
        } else if (/troc[ae][r]?/i.test(lastUserMessage)) {
          return "Você quer trocar criptomoedas. Confirma esta ação?\n\n[ACTION:SWAP] fromSymbol=BTC fromAmount=0.1 toSymbol=ETH";
        }
      }
    }
    
    // Friendly fallback for unrecognized commands
    return "Ainda estou aprendendo sobre isso. Você pode me explicar melhor o que gostaria de fazer? Posso ajudar com compra, venda, troca, staking, empréstimos e muito mais.";
    
  } catch (error) {
    console.error("Error in Hugging Face service:", error);
    throw error;
  }
}

// Function to determine if the message is an educational question
function isEducationalQuestion(message: string): boolean {
  const questionPatterns = [
    /o que é|como funciona|que tipo|qual o risco|explique|me explique|qual a diferença|pra que serve|para que serve/i,
    /staking|stake|lending|empréstimo|seguro|comunidade|portfólio|carteira|token|moeda|crypto|cripto|blockchain|defi/i
  ];
  
  // Message must contain a question-type phrase AND a crypto-related term
  return questionPatterns[0].test(message) && questionPatterns[1].test(message);
}

// Function to handle educational questions
function handleEducationalQuestion(message: string): string {
  // Staking related questions
  if (/o que é|como funciona|explique|me explique/.test(message) && /staking|stake/.test(message)) {
    return "Staking é quando você bloqueia seus tokens por um período e recebe recompensas por isso. É como um depósito a prazo do mundo cripto. Deseja fazer staking agora?";
  }
  
  // Lending/borrowing related questions
  if (/o que é|como funciona|explique|me explique/.test(message) && /lending|emprestar|empréstimo/.test(message)) {
    return "Lending (empréstimo) permite emprestar seus tokens e receber juros, ou tomar empréstimos usando seus tokens como garantia. Deseja emprestar ou tomar emprestado agora?";
  }
  
  // Insurance related questions
  if (/como funciona|qual o risco|explique|me explique/.test(message) && /seguro/.test(message)) {
    return "Os seguros P2P protegem contra riscos específicos como cancelamento de voo ou perda de bagagem, usando smart contracts para automatizar o processo. Deseja ativar um seguro agora?";
  }
  
  // Community related questions
  if (/como funciona|explique|me explique/.test(message) && /comunidade|social|post/.test(message)) {
    return "A aba comunidade é um espaço social onde você pode compartilhar insights, seguir outros usuários e ganhar pontos por participação. Deseja acessar a comunidade agora?";
  }
  
  // Portfolio related questions
  if (/como funciona|explique|me explique/.test(message) && /portfólio|carteira|saldo/.test(message)) {
    return "Seu portfólio mostra todos os seus ativos, distribuição, rendimentos de staking e empréstimos em tempo real. Deseja visualizar seu portfólio agora?";
  }
  
  // Blockchain/crypto basics
  if (/o que é|como funciona|explique|me explique/.test(message) && /blockchain|cripto|crypto|token|moeda|bitcoin|ethereum/.test(message)) {
    return "Blockchain é uma tecnologia de registro distribuído que permite transações seguras e transparentes sem intermediários. Criptomoedas são ativos digitais que funcionam nessas redes. Deseja comprar alguma criptomoeda agora?";
  }
  
  // DeFi related questions
  if (/o que é|como funciona|explique|me explique/.test(message) && /defi|finanças descentralizadas|yield|apy/.test(message)) {
    return "DeFi (Finanças Descentralizadas) são serviços financeiros que funcionam em blockchain sem intermediários, permitindo empréstimos, staking e trocas de forma transparente. Deseja explorar opções de DeFi agora?";
  }
  
  // Fallback for other educational questions
  return "Essa é uma excelente pergunta sobre o mundo cripto. Posso ajudar com informações específicas ou executar operações na plataforma. Deseja fazer alguma operação relacionada a isso agora?";
}

// Helper functions
function isGreeting(message: string): boolean {
  return /^(olá|oi|bom dia|boa tarde|boa noite|hey|hello)/i.test(message);
}

function getTokenSymbol(token: string): string {
  const symbols: Record<string, string> = {
    'btc': 'BTC',
    'bitcoin': 'BTC',
    'eth': 'ETH',
    'ethereum': 'ETH',
    'sol': 'SOL',
    'solana': 'SOL',
    'avax': 'AVAX',
    'avalanche': 'AVAX',
    'ada': 'ADA',
    'cardano': 'ADA',
    'matic': 'MATIC',
    'polygon': 'MATIC',
    'usdt': 'USDT',
    'dai': 'DAI',
    'dot': 'DOT',
    'polkadot': 'DOT',
    'link': 'LINK',
    'chainlink': 'LINK',
    'xrp': 'XRP',
    'ripple': 'XRP'
  };
  
  return symbols[token.toLowerCase()] || token.toUpperCase();
}
