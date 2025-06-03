
import { getTokenSymbol } from "./utils";
import { extractCryptoFromMessage, extractAmountFromMessage, extractSourceFromMessage } from "./extractors";

// Detectar comandos onde usuário especifica apenas origem dos fundos
export function detectSourceOnlyCommand(message: string): string | null {
  // Novos padrões para detectar comandos específicos com valores
  const specificAmountPatterns = [
    /(?:use|usar|utiliz[ae])\s+([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)(?:\s+do\s+meu\s+saldo)?/i,
    /(?:use|usar|utiliz[ae])\s+(?:meus?|minhas?)\s+([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i,
    /(?:investe?|invest[ae])\s+([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i,
    /(?:gaste?|gastar)\s+([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i
  ];
  
  // Verificar padrões com valores específicos primeiro
  for (const pattern of specificAmountPatterns) {
    const match = message.match(pattern);
    if (match) {
      const sourceAmount = match[1].replace(/[,.]/g, '');
      const sourceCrypto = getTokenSymbol(match[2]);
      
      const questions = [
        `Show! Quer investir ${sourceAmount} ${sourceCrypto}. Em qual crypto você quer aplicar essa grana? 💰`,
        `Massa! ${sourceAmount} ${sourceCrypto} pra investir. Qual moeda você quer comprar?`,
        `Beleza! Vou usar ${sourceAmount} ${sourceCrypto}. Qual crypto você quer pegar?`
      ];
      
      return questions[Math.floor(Math.random() * questions.length)];
    }
  }
  
  // Padrões para "todo saldo" (mantendo os existentes)
  const sourceOnlyPatterns = [
    /(?:use|usar|utiliz[ae])\s+(?:todo|toda|tudo).*(?:meu|minha)\s+saldo\s+(?:de|do|da)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i,
    /(?:use|usar|utiliz[ae])\s+(?:meu|minha)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i,
    /(?:gaste?|gastar)\s+(?:todo|toda|tudo).*(?:meu|minha)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i
  ];
  
  for (const pattern of sourceOnlyPatterns) {
    const match = message.match(pattern);
    if (match) {
      // Extrair a moeda de origem
      let sourceCrypto = null;
      let isFullBalance = false;
      
      // Detectar se é todo o saldo
      if (/(?:todo|toda|tudo)/i.test(message)) {
        isFullBalance = true;
      }
      
      // Extrair moeda de origem
      const cryptoMatch = message.match(/(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i);
      if (cryptoMatch) {
        sourceCrypto = getTokenSymbol(cryptoMatch[1]);
      }
      
      if (sourceCrypto) {
        if (isFullBalance) {
          const questions = [
            `Beleza! Quer usar todo seu saldo de ${sourceCrypto}. Qual crypto você quer comprar? 😊`,
            `Show! Todo o ${sourceCrypto} pra investir. Em qual moeda você quer aplicar?`,
            `Massa! Vou usar todo seu ${sourceCrypto}. Qual crypto te interessa?`
          ];
          return questions[Math.floor(Math.random() * questions.length)];
        } else {
          const questions = [
            `Tranquilo! Quer usar seu ${sourceCrypto}. Qual crypto você quer comprar? 🚀`,
            `Show! Vou usar seu ${sourceCrypto}. Qual moeda você quer pegar?`,
            `Beleza! Com o ${sourceCrypto}. Qual crypto te interessa?`
          ];
          return questions[Math.floor(Math.random() * questions.length)];
        }
      }
    }
  }
  
  return null;
}

// Detectar comandos completos com todas as informações
export function detectCompleteBuyCommand(message: string): string | null {
  // Padrões para comandos completos: usar X crypto para comprar Y crypto
  const completePatterns = [
    /(?:use|usar|utiliz[ae])\s+(?:os\s+)?(?:meus?\s+)?([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)\s+(?:para|pra)\s+compr[ae]r?\s+(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp)/i,
    /compr[ae]r?\s+(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp)\s+(?:com|usando)\s+([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i,
    /(?:invest[ae]r?|aplicar)\s+([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)\s+(?:em|para|pra)\s+(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp)/i
  ];

  for (const pattern of completePatterns) {
    const match = message.match(pattern);
    if (match) {
      let sourceAmount, sourceCrypto, targetCrypto;
      
      // Diferentes grupos baseados no padrão
      if (pattern === completePatterns[0] || pattern === completePatterns[2]) {
        // usar X crypto para comprar Y / investir X em Y
        sourceAmount = match[1].replace(/[,.]/g, '');
        sourceCrypto = getTokenSymbol(match[2]);
        targetCrypto = getTokenSymbol(match[3]);
      } else {
        // comprar Y com X crypto
        targetCrypto = getTokenSymbol(match[1]);
        sourceAmount = match[2].replace(/[,.]/g, '');
        sourceCrypto = getTokenSymbol(match[3]);
      }
      
      return `Massa! Vou usar ${sourceAmount} ${sourceCrypto} pra comprar ${targetCrypto}. Bora fazer essa compra? 🚀\n\n[ACTION:BUY] symbol=${targetCrypto} usingCrypto=${sourceCrypto} usingAmount=${sourceAmount}`;
    }
  }
  
  return null;
}

// Sistema inteligente de detecção de comandos de compra
export function detectBuyCommand(message: string): string | null {
  // Primeiro, verificar se é um comando completo
  const completeCommand = detectCompleteBuyCommand(message);
  if (completeCommand) {
    return completeCommand;
  }
  
  // Detectar se é comando de compra
  const isBuyCommand = /compr[ae][r]?|adquir[ae][r]?|invest[ae][r]?|peg[ae][r]?|coloc[ae][r]?.*dinheiro|aplic[ae][r]?.*em/i.test(message);
  
  if (!isBuyCommand) return null;
  
  // Extrair informações do comando
  const cryptoInfo = extractCryptoFromMessage(message);
  const amountInfo = extractAmountFromMessage(message);
  const sourceInfo = extractSourceFromMessage(message);
  
  console.log("Detectou comando de compra:", { cryptoInfo, amountInfo, sourceInfo });
  
  // Se comando completo: tem crypto + valor/origem, gerar ação diretamente
  if (cryptoInfo.symbol && (amountInfo.reaisAmount || (sourceInfo.sourceCrypto && sourceInfo.sourceAmount))) {
    if (amountInfo.reaisAmount) {
      return `Massa! Vou comprar ${cryptoInfo.symbol} usando R$ ${amountInfo.reaisAmount}. Bora fazer? 🚀\n\n[ACTION:BUY] symbol=${cryptoInfo.symbol} usingAmount=${amountInfo.reaisAmount}`;
    } else if (sourceInfo.sourceCrypto && sourceInfo.sourceAmount) {
      return `Show! Vou usar ${sourceInfo.sourceAmount} ${sourceInfo.sourceCrypto} pra comprar ${cryptoInfo.symbol}. Confirma? 🚀\n\n[ACTION:BUY] symbol=${cryptoInfo.symbol} usingCrypto=${sourceInfo.sourceCrypto} usingAmount=${sourceInfo.sourceAmount}`;
    }
  }
  
  // Se comando completo: tem crypto + todo saldo de origem
  if (cryptoInfo.symbol && amountInfo.isFullBalance && sourceInfo.sourceCrypto) {
    return `Show! Vou usar todo seu saldo de ${sourceInfo.sourceCrypto} pra comprar ${cryptoInfo.symbol}. Bora fazer essa compra? 🚀\n\n[ACTION:BUY] symbol=${cryptoInfo.symbol} usingCrypto=${sourceInfo.sourceCrypto} useFullBalance=true`;
  }
  
  // Se não identificou qual crypto comprar
  if (!cryptoInfo.symbol) {
    const questions = [
      "Show! Qual crypto você quer comprar? Bitcoin, Ethereum, Solana...?",
      "Massa! Me fala qual moeda você quer pegar?",
      "Beleza! Qual criptomoeda tá no seu radar hoje?"
    ];
    return questions[Math.floor(Math.random() * questions.length)];
  }
  
  // Se especificou crypto mas não quanto nem origem
  if (!amountInfo.hasAmount && !sourceInfo.hasSource) {
    const questions = [
      `Show! Você quer comprar ${cryptoInfo.symbol}. Quanto você quer investir?`,
      `Massa! ${cryptoInfo.symbol} é uma boa. Qual valor você quer colocar?`,
      `Beleza! ${cryptoInfo.symbol}. Me fala quanto você quer investir?`
    ];
    return questions[Math.floor(Math.random() * questions.length)];
  }
  
  // Se especificou "todo saldo" mas não disse de qual moeda
  if (amountInfo.isFullBalance && !sourceInfo.sourceCrypto) {
    return `Tranquilo! Quer usar todo seu saldo pra comprar ${cryptoInfo.symbol}. De qual moeda? USDT, DAI, ou alguma outra que você tem?`;
  }
  
  // Se especificou quantidade específica mas não disse com que pagar
  if (amountInfo.specificAmount && !sourceInfo.hasSource) {
    return `Beleza! Você quer ${amountInfo.specificAmount} ${cryptoInfo.symbol}. Com qual moeda você quer pagar? USDT, reais, ou outra?`;
  }
  
  return null;
}
