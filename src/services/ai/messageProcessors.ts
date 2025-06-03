
import { getTokenSymbol, getPeriodFromText } from "./utils";
import { ChatMessage } from "./types";

export function handleEducationalQuestion(message: string): string {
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

export function processPortfolioReports(message: string): string | null {
  if (/(?:resumo|relatório|relatorio|análise|analise|mostra|me mostra).*(?:portfólio|portfolio|carteira)/i.test(message)) {
    const periodMatch = message.match(/(diário|diario|semanal|mensal|daily|weekly|monthly)/i);
    const period = periodMatch ? getPeriodFromText(periodMatch[1]) : 'current';
    
    return `Show! Vou pegar o relatório ${period === 'current' ? 'atual' : period} da sua carteira. Bora dar uma olhada? 📊\n\n[ACTION:PORTFOLIO_REPORT] period=${period}`;
  }
  return null;
}

export function processAlerts(message: string): string | null {
  if (/(?:avise|alerte|notifique|crie alerta|me avisa).*(?:quando|se).*(?:bitcoin|btc|ethereum|eth)/i.test(message)) {
    const cryptoMatch = message.match(/(bitcoin|btc|ethereum|eth|sol|solana|ada|cardano)/i);
    const priceMatch = message.match(/(?:cair|subir|chegar|bater).*?(?:para|a|em)\s*r?\$?\s*([0-9,.]+)/i);
    const actionMatch = message.match(/(comprar|compre|vender|venda)/i);
    const amountMatch = message.match(/(?:com|usar|investir)\s*r?\$?\s*([0-9,.]+)/i);
    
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
  return null;
}

export function processInsurance(message: string): string | null {
  if (/(?:ativ[ae]|contrat[ae]|habilit[ae]|adquir[ae]|quero).*seguro/i.test(message)) {
    if (/voo|aéreo|aereo|flight/i.test(message)) {
      return "Opa, seguro de voo é uma boa! Vou ativar pra você se proteger contra cancelamentos e atrasos. Bora fazer? ✈️\n\n[ACTION:ACTIVATE_INSURANCE] type=flight";
    } else if (/viagem|travel/i.test(message)) {
      return "Show! Seguro de viagem é essencial. Vou ativar pra você ficar de boa nas suas aventuras! Bora? 🧳\n\n[ACTION:ACTIVATE_INSURANCE] type=travel";
    } else if (/saúde|saude|health/i.test(message)) {
      return "Massa! Cuidar da saúde é fundamental. Vou ativar seu seguro de saúde agora. Confirma? 🏥\n\n[ACTION:ACTIVATE_INSURANCE] type=health";
    } else if (/cripto|crypto|blockchain/i.test(message)) {
      return "Excelente escolha! Seguro cripto te protege contra hacks e bugs de smart contracts. Vou ativar pra você! Bora? 🔒\n\n[ACTION:ACTIVATE_INSURANCE] type=crypto";
    } else {
      return "Eae! Qual seguro você tá pensando em ativar?\n\n🛩️ Seguro Voo - proteção contra cancelamentos\n🧳 Seguro Viagem - bagagem e emergências\n🏥 Seguro Saúde - despesas médicas\n🔒 Seguro Cripto - proteção contra hacks\n\nSó me falar qual você quer!";
    }
  }
  return null;
}

export function processCommunity(message: string): string | null {
  if (/(?:poste|publique|compartilhe|post[ae]).*(?:comunidade|community|feed)/i.test(message)) {
    const contentMatch = message.match(/(?:"|'|`)(.+?)(?:"|'|`)|(?:que|:)\s*(.+?)(?:\.|$)/);
    if (contentMatch) {
      const content = contentMatch[1] || contentMatch[2];
      return `Massa! Vou postar isso na comunidade: "${content}". A galera vai curtir! Bora? 📱\n\n[ACTION:POST_COMMUNITY] content=${encodeURIComponent(content)}`;
    } else {
      return "Show! O que você quer compartilhar com a galera da comunidade?";
    }
  }
  return null;
}

export function processContextualActions(message: string, messages: ChatMessage[]): string | null {
  if (/agora\s+fa[çc]a\s+staking\s+disso|fa[çc]a\s+staking\s+(?:dele|dela|disso)|coloque\s+(?:ele|isso)\s+em\s+staking/i.test(message)) {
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
  return null;
}
