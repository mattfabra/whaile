
export function isEducationalQuestion(message: string): boolean {
  const questionPatterns = [
    /o que é|como funciona|que tipo|qual o risco|explique|me explique|qual a diferença|pra que serve|para que serve/i,
    /staking|stake|lending|empréstimo|seguro|comunidade|portfólio|carteira|token|moeda|crypto|cripto|blockchain|defi/i
  ];
  
  return questionPatterns[0].test(message) && questionPatterns[1].test(message);
}

export function isGreeting(message: string): boolean {
  return /^(olá|oi|eae|eai|hey|hello|bom dia|boa tarde|boa noite|opa)/i.test(message);
}

export function getTokenSymbol(token: string): string {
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

export function getPeriodFromText(period: string): string {
  const periods: Record<string, string> = {
    'diário': 'daily', 'diario': 'daily', 'daily': 'daily',
    'semanal': 'weekly', 'weekly': 'weekly',
    'mensal': 'monthly', 'monthly': 'monthly'
  };
  
  return periods[period.toLowerCase()] || 'current';
}
