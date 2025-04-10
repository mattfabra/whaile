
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
    
    // Mock implementation - in production this would call the Hugging Face API
    // We're using a pattern matching approach for demonstration
    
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
