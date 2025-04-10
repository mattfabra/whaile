import { ChatMessage } from "./types";
import { HF_API_KEY, HF_MODEL_ID, HF_SYSTEM_PROMPT } from "./huggingface-config";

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
    const isConfirmationResponse = /Confirma esta ação\?/.test(lastAssistantMessage);
    const isUserConfirming = /\b(sim|confirmo|confirmar|confirma|pode|confirmado|claro|ok|yes)\b/i.test(lastUserMessage);
    
    // If user is confirming and the previous message was asking for confirmation, return action with parameters
    if (isConfirmationResponse && isUserConfirming) {
      // Extract the action tag from the previous message
      const actionMatch = lastAssistantMessage.match(/\[ACTION:([^\]]+)\](.*?)($|\[ACTION:)/);
      if (actionMatch) {
        // Return the action tag as is - this will trigger the confirmation dialog
        const fullAction = actionMatch[0];
        console.log("User confirmed action, returning action tag:", fullAction);
        return `Processando sua solicitação...\n\n${fullAction}`;
      }
    }
    
    // Mock implementation - in production this would call the Hugging Face API
    // We're using a pattern matching approach for demonstration
    
    // Check for educational questions first
    if (isEducationalQuestion(lastUserMessage)) {
      return handleEducationalQuestion(lastUserMessage);
    }
    
    // Detect command type and generate appropriate response
    if (isGreeting(lastUserMessage)) {
      return "Olá! Sou o Alfred, seu assistente na plataforma. Como posso ajudar hoje?";
    }
    
    // Buy command patterns
    if (/compr[ae].*([0-9]+(?:\.[0-9]+)?)\s*(usdt|usd)?.*\s*(de|em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon)/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(usdt|usd)?.*\s*(?:de|em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon)/i);
      if (matches) {
        const amount = matches[1];
        const symbol = getTokenSymbol(matches[3]);
        return `Você quer comprar ${symbol} usando ${amount} USDT. Confirma esta ação?\n\n[ACTION:BUY] symbol=${symbol} usingSymbol=USDT usingAmount=${amount}`;
      }
    }
    
    // Sell command patterns
    if (/vend[ae]|liquid[ae]|(me\s*desfazer|desfaça).*\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|posição|posicao)/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon)/i);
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
    
    // Swap/Trade command patterns
    if (/troc[ae]|troque|convert[ae]|converta/i.test(lastUserMessage)) {
      const fromMatches = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|usdt|dai)/i);
      const toMatches = lastUserMessage.match(/(?:por|para|em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|usdt|dai)/i);
      
      if (fromMatches && toMatches) {
        const fromAmount = fromMatches[1];
        const fromSymbol = getTokenSymbol(fromMatches[2]);
        const toSymbol = getTokenSymbol(toMatches[1]);
        
        return `Você quer trocar ${fromAmount} ${fromSymbol} por ${toSymbol}. Confirma esta ação?\n\n[ACTION:SWAP] fromSymbol=${fromSymbol} fromAmount=${fromAmount} toSymbol=${toSymbol}`;
      }
    }
    
    // Staking command patterns
    if (/stak(e|ing)|staking|rendimento|aplicar|colocar.*\s*(em|na).*\s*(staking|rendimento|aplicação)/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon)/i);
      if (matches) {
        const amount = matches[1];
        const symbol = getTokenSymbol(matches[2]);
        return `Você quer fazer staking de ${amount} ${symbol}. Confirma esta ação?\n\n[ACTION:STAKE] symbol=${symbol} amount=${amount}`;
      }
    }
    
    // Unstaking/Withdraw staking command patterns
    if (/(?:tir(?:e|ar)|sac(?:ar|ue)|retirar|resgatar).*\s*(?:de|do|da)\s*staking/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon)/i);
      if (matches) {
        const amount = matches[1];
        const symbol = getTokenSymbol(matches[2]);
        return `Você quer sacar ${amount} ${symbol} de staking. Confirma esta ação?\n\n[ACTION:WITHDRAW_STAKE] symbol=${symbol} amount=${amount}`;
      }
    }
    
    // Portfolio balance command pattern
    if (/(?:mostr[ae]|exib[ae]|qual|como está|veja).*\s*(?:meu|o meu|o|a minha)\s*(?:portfolio|portfólio|carteira|saldo|posição|posicao|balance)/i.test(lastUserMessage)) {
      return "Vou consultar suas informações de portfólio. Um momento...\n\n[ACTION:SHOW_PORTFOLIO]";
    }
    
    // Asset balance check pattern
    if (/quanto\s*(?:eu)?\s*tenho\s*(?:em|de)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon)/i.test(lastUserMessage)) {
      const matches = lastUserMessage.match(/(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon)/i);
      if (matches) {
        const symbol = getTokenSymbol(matches[1]);
        return `Vou verificar seu saldo de ${symbol}.\n\n[ACTION:CHECK_BALANCE] symbol=${symbol}`;
      }
    }
    
    // Transfer command patterns
    if (/envi[ae]|transfer[ae]|mand[ae]/i.test(lastUserMessage)) {
      const amountMatch = lastUserMessage.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon)/i);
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
      }
    }
    
    // Insurance activation command patterns
    if (/ativ[ae]|contrat[ae]|habilit[ae]|compre|adquira.*\s*seguro/i.test(lastUserMessage)) {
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
        return "Você gostaria de ativar um seguro. Que tipo de seguro você está interessado?\n(1) Seguro Viagem\n(2) Seguro Voo\n(3) Seguro Saúde\n(4) Outro";
      }
    }
    
    // Community post command patterns
    if (/poste|publique|compartilhe|comente|post[ae]|publi[cq]ue/i.test(lastUserMessage) && /comunidade|rede social|feed/i.test(lastUserMessage)) {
      // Extract the content to be posted
      const matches = lastUserMessage.match(/(?:"|'|`)(.+?)(?:"|'|`)/);
      if (matches) {
        const content = matches[1];
        return `Você quer postar na comunidade: "${content}". Confirma esta ação?\n\n[ACTION:POST_COMMUNITY] content=${encodeURIComponent(content)}`;
      } else {
        return "O que você gostaria de compartilhar na comunidade?";
      }
    }
    
    // Verifica se parece ser um comando para comprar/vender/trocar cripto (fallback para padrões anteriores)
    if (/compr[ae]|vend[ae]|troc[ae]|envi[ae]|transfer/i.test(lastUserMessage)) {
      // Verifica se o comando está incompleto
      if (!(/quanto|valor|[0-9]/.test(lastUserMessage))) {
        return "Por favor, especifique a quantidade que deseja operar. Quanto você gostaria de processar?";
      } else {
        // Simula um comando completo com ação que requer confirmação
        if (/compr[ae]|adquir[ae]/i.test(lastUserMessage) && /btc|bitcoin/i.test(lastUserMessage)) {
          return "Você quer comprar Bitcoin. Confirma esta ação?\n\n[ACTION:BUY] symbol=BTC amount=0.1 usingSymbol=USDT usingAmount=1000";
        } else if (/vend[ae]/i.test(lastUserMessage) && /eth|ethereum/i.test(lastUserMessage)) {
          return "Você quer vender Ethereum. Confirma esta ação?\n\n[ACTION:SELL] symbol=ETH amount=0.5";
        } else if (/troc[ae]/i.test(lastUserMessage)) {
          return "Você quer trocar criptomoedas. Confirma esta ação?\n\n[ACTION:SWAP] fromSymbol=BTC fromAmount=0.1 toSymbol=ETH";
        }
      }
    }
    
    // Resposta padrão
    return "Estou aqui para ajudar com suas operações de cripto. Posso ajudar com compra, venda, troca, staking, empréstimos e muito mais. Como posso ajudar hoje?";
    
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
    'dai': 'DAI'
  };
  
  return symbols[token.toLowerCase()] || token.toUpperCase();
}
