import { priceStore } from '@/services/crypto/price/priceStore';
import { stakingConfig } from '@/components/staking/config';

// Remove accents and normalize text
const stripAccents = (str: string): string => {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
};

// Normalize text for comparison
const normalizeText = (text: string): string => {
  if (!text) return '';
  
  let normalized = stripAccents(text.toLowerCase().trim());
  
  // Remove common plurals
  normalized = normalized.replace(/s$/, '');
  
  return normalized;
};

// Levenshtein distance for fuzzy matching
const levenshteinDistance = (a: string, b: string): number => {
  const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));
  
  for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= b.length; j++) matrix[j][0] = j;
  
  for (let j = 1; j <= b.length; j++) {
    for (let i = 1; i <= a.length; i++) {
      const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,     // deletion
        matrix[j - 1][i] + 1,     // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }
  
  return matrix[b.length][a.length];
};

// Calculate similarity score (0-1, higher is better)
const computeSimilarity = (input: string, target: string): number => {
  if (!input || !target) return 0;
  
  const inputNorm = normalizeText(input);
  const targetNorm = normalizeText(target);
  
  if (inputNorm === targetNorm) return 1;
  if (inputNorm.includes(targetNorm) || targetNorm.includes(inputNorm)) return 0.9;
  
  const maxLength = Math.max(inputNorm.length, targetNorm.length);
  if (maxLength === 0) return 0;
  
  const distance = levenshteinDistance(inputNorm, targetNorm);
  return 1 - (distance / maxLength);
};

// Comprehensive token dictionary
const getTokenDictionary = (): Map<string, string> => {
  const tokenMap = new Map<string, string>();
  
  // Get tokens from price store
  const availableTokens = priceStore.prices || [];
  
  // Add symbols and names from price data
  availableTokens.forEach(token => {
    tokenMap.set(normalizeText(token.symbol), token.symbol);
    tokenMap.set(normalizeText(token.name), token.symbol);
  });
  
  // Add tokens from staking config
  stakingConfig.stakingPools.forEach(pool => {
    tokenMap.set(normalizeText(pool.symbol), pool.symbol);
    tokenMap.set(normalizeText(pool.name), pool.symbol);
  });
  
  // Comprehensive aliases dictionary
  const aliases = {
    // Bitcoin aliases
    'bitcoin': 'BTC',
    'bitcoins': 'BTC',
    'bitcon': 'BTC',
    'bitcoim': 'BTC',
    'bitocin': 'BTC',
    'btc': 'BTC',
    
    // Ethereum aliases  
    'ethereum': 'ETH',
    'ether': 'ETH',
    'etherium': 'ETH',
    'etherrum': 'ETH',
    'etararaum': 'ETH',
    'etereum': 'ETH',
    'eterium': 'ETH',
    'eth': 'ETH',
    
    // Ripple/XRP aliases
    'ripple': 'XRP',
    'xrp': 'XRP',
    'riple': 'XRP',
    'rippe': 'XRP',
    
    // USDT aliases
    'tether': 'USDT',
    'usdt': 'USDT',
    'usd': 'USDT',
    'dolar': 'USDT',
    'dollar': 'USDT',
    'dólar': 'USDT',
    'dolares': 'USDT',
    'dólares': 'USDT',
    
    // USDC aliases
    'usdc': 'USDC',
    'usd coin': 'USDC',
    'usdcoin': 'USDC',
    
    // Binance Coin aliases
    'binance coin': 'BNB',
    'binance': 'BNB',
    'bnb': 'BNB',
    'binance smart chain': 'BNB',
    
    // Solana aliases
    'solana': 'SOL',
    'sol': 'SOL',
    'solanna': 'SOL',
    'solona': 'SOL',
    
    // Cardano aliases
    'cardano': 'ADA',
    'ada': 'ADA',
    'cardano ada': 'ADA',
    
    // Polkadot aliases
    'polkadot': 'DOT',
    'dot': 'DOT',
    'polka': 'DOT',
    'polkadott': 'DOT',
    
    // Dogecoin aliases
    'dogecoin': 'DOGE',
    'doge': 'DOGE',
    'dogge': 'DOGE',
    
    // Avalanche aliases
    'avalanche': 'AVAX',
    'avax': 'AVAX',
    'avalance': 'AVAX',
    'avalanch': 'AVAX',
    
    // Chainlink aliases
    'chainlink': 'LINK',
    'link': 'LINK',
    'chain link': 'LINK',
    
    // Uniswap aliases
    'uniswap': 'UNI',
    'uni': 'UNI',
    'uniswapp': 'UNI',
    
    // Litecoin aliases
    'litecoin': 'LTC',
    'ltc': 'LTC',
    'lite coin': 'LTC',
    
    // Tron aliases
    'tron': 'TRX',
    'trx': 'TRX',
    'tronix': 'TRX',
    
    // Stellar aliases
    'stellar': 'XLM',
    'xlm': 'XLM',
    'stellar lumens': 'XLM',
    
    // Monero aliases
    'monero': 'XMR',
    'xmr': 'XMR',
    'monero xmr': 'XMR',
    
    // Cosmos aliases
    'cosmos': 'ATOM',
    'atom': 'ATOM',
    'cosmos atom': 'ATOM',
    
    // Aave aliases
    'aave': 'AAVE',
    'aave protocol': 'AAVE',
    
    // Polygon aliases
    'polygon': 'MATIC',
    'matic': 'MATIC',
    'polygon matic': 'MATIC',
    'poligon': 'MATIC',
    'poligono': 'MATIC',
  };
  
  // Add all aliases to the token map
  Object.entries(aliases).forEach(([alias, symbol]) => {
    tokenMap.set(normalizeText(alias), symbol);
  });
  
  return tokenMap;
};

// Get list of supported tokens
export const getSupportedTokens = (): string[] => {
  const availableTokens = priceStore.prices || [];
  const stakingTokens = stakingConfig.stakingPools.map(pool => pool.symbol);
  
  return Array.from(new Set([
    ...availableTokens.map(token => token.symbol),
    ...stakingTokens
  ])).sort();
};

// Token resolution result types
export interface TokenResolutionResult {
  type: 'exact' | 'ambiguous' | 'unknown';
  symbol?: string;
  confidence?: number;
  candidates?: Array<{ symbol: string; similarity: number }>;
  originalInput?: string;
}

// Stopwords that should never be resolved as tokens
const STOPWORDS = new Set([
  'swap', 'trocar', 'converter', 'para', 'to', 'de', 'from', 'com', 'with',
  'tomar', 'emprestado', 'borrow', 'emprestar', 'lending', 'lend',
  'staking', 'stake', 'alocar', 'aplicar', 'dias', 'day', 'days',
  'pra', 'p/', 'em', 'por',
  'usd', 'dólar', 'dólares', 'dolar', 'dolares', 'dollar', 'dollars', '$'
]);

// Main token resolution function
export const resolveTokenFromText = (text: string): TokenResolutionResult => {
  if (!text) return { type: 'unknown', originalInput: text };
  
  const tokenMap = getTokenDictionary();
  const normalizedInput = normalizeText(text);
  
  // Check if this is a stopword - never resolve stopwords as tokens
  if (STOPWORDS.has(normalizedInput)) {
    return { type: 'unknown', originalInput: text };
  }
  
  // Strategy 1: Exact match
  if (tokenMap.has(normalizedInput)) {
    return {
      type: 'exact',
      symbol: tokenMap.get(normalizedInput)!,
      confidence: 1.0,
      originalInput: text
    };
  }
  
  // Strategy 2: Fuzzy matching
  const candidates: Array<{ symbol: string; similarity: number }> = [];
  const minSimilarity = 0.6; // Minimum similarity threshold
  
  for (const [key, symbol] of tokenMap.entries()) {
    const similarity = computeSimilarity(normalizedInput, key);
    
    if (similarity >= minSimilarity) {
      // Check if we already have this symbol with a higher score
      const existingIndex = candidates.findIndex(c => c.symbol === symbol);
      if (existingIndex >= 0) {
        if (similarity > candidates[existingIndex].similarity) {
          candidates[existingIndex].similarity = similarity;
        }
      } else {
        candidates.push({ symbol, similarity });
      }
    }
  }
  
  // Sort by similarity (highest first)
  candidates.sort((a, b) => b.similarity - a.similarity);
  
  if (candidates.length === 0) {
    return { type: 'unknown', originalInput: text, candidates: [] };
  }
  
  // If we have one clear winner (significantly higher score)
  const topCandidate = candidates[0];
  const secondBest = candidates[1];
  
  if (!secondBest || topCandidate.similarity > secondBest.similarity + 0.2) {
    return {
      type: 'exact',
      symbol: topCandidate.symbol,
      confidence: topCandidate.similarity,
      originalInput: text
    };
  }
  
  // Multiple similar candidates - ambiguous
  return {
    type: 'ambiguous',
    originalInput: text,
    candidates: candidates.slice(0, 3) // Top 3 candidates
  };
};

// Handle ambiguous cases - common misspellings that could be multiple tokens
export const getAmbiguousCandidates = (text: string): Array<{ symbol: string; reason: string }> => {
  const normalizedInput = normalizeText(text);
  
  const ambiguousPatterns = {
    'crp': [
      { symbol: 'XRP', reason: 'Ripple (XRP)' },
      { symbol: 'XLM', reason: 'Stellar Lumens (XLM)' }
    ],
    'ada': [
      { symbol: 'ADA', reason: 'Cardano (ADA)' }
    ],
    'bnb': [
      { symbol: 'BNB', reason: 'Binance Coin (BNB)' }
    ]
  };
  
  return ambiguousPatterns[normalizedInput] || [];
};

// Generate clarification message for ambiguous tokens
export const generateTokenClarificationMessage = (result: TokenResolutionResult): string => {
  if (result.type !== 'ambiguous' || !result.candidates?.length) {
    return `Não consegui identificar o token "${result.originalInput}". Você poderia repetir o nome da moeda?`;
  }
  
  const candidateList = result.candidates
    .map(c => `${c.symbol} (${getTokenName(c.symbol)})`)
    .join(', ');
    
  return `Você quis dizer ${candidateList}? Por favor, confirme qual token você deseja usar.`;
};

// Generate message for unknown tokens
export const generateUnknownTokenMessage = (result: TokenResolutionResult): string => {
  const supportedTokens = getSupportedTokens();
  const examples = supportedTokens.slice(0, 8).join(', ');
  
  return `Não consegui identificar o token "${result.originalInput}". ` +
         `Por favor, use um dos tokens suportados como: ${examples}. ` +
         `Você pode me dizer novamente qual token deseja usar?`;
};

// Get token full name
export const getTokenName = (symbol: string): string => {
  const availableTokens = priceStore.prices || [];
  const token = availableTokens.find(t => t.symbol === symbol);
  if (token) return token.name;
  
  const stakingPool = stakingConfig.stakingPools.find(p => p.symbol === symbol);
  if (stakingPool) return stakingPool.name;
  
  return symbol;
};