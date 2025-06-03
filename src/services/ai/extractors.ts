
import { getTokenSymbol } from "./utils";

export interface CryptoInfo {
  symbol: string | null;
  name: string | null;
}

export interface AmountInfo {
  hasAmount: boolean;
  isFullBalance: boolean;
  specificAmount: string | null;
  reaisAmount: string | null;
}

export interface SourceInfo {
  hasSource: boolean;
  sourceCrypto: string | null;
  sourceAmount: string | null;
}

// Extração de informações sobre crypto alvo
export function extractCryptoFromMessage(message: string): CryptoInfo {
  const cryptoPattern = /(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp)/i;
  const match = message.match(cryptoPattern);
  
  if (match) {
    const symbol = getTokenSymbol(match[1]);
    return { symbol, name: match[1] };
  }
  
  return { symbol: null, name: null };
}

// Extração de informações sobre quantidade
export function extractAmountFromMessage(message: string): AmountInfo {
  // Detectar "todo saldo", "tudo", "usar tudo"
  const fullBalancePattern = /(?:todo|toda|tudo).*(?:saldo|que tenho)|usar.*(?:todo|tudo)|(?:todo|tudo).*(?:meu|minha)/i;
  const isFullBalance = fullBalancePattern.test(message);
  
  // Detectar valores em reais
  const reaisPattern = /(?:r\$|reais?)\s*([0-9,.]+)|([0-9,.]+)\s*(?:r\$|reais?)/i;
  const reaisMatch = message.match(reaisPattern);
  const reaisAmount = reaisMatch ? (reaisMatch[1] || reaisMatch[2]).replace(/[,.]/g, '') : null;
  
  // Detectar quantidade específica de crypto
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
export function extractSourceFromMessage(message: string): SourceInfo {
  // Padrão melhorado para detectar valores específicos com crypto
  const specificAmountPattern = /(?:usar?|use|utiliz[ae]|com|saldo\s+de|meu[s]?)\s+(?:meu[s]?\s+)?([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i;
  const specificMatch = message.match(specificAmountPattern);
  
  if (specificMatch) {
    const sourceAmount = specificMatch[1].replace(/[,.]/g, '');
    const sourceCrypto = getTokenSymbol(specificMatch[2]);
    
    return {
      hasSource: true,
      sourceCrypto,
      sourceAmount
    };
  }
  
  // Detectar "usando", "com", "de", "saldo de" (padrão original)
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
