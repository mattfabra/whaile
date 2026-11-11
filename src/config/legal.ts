export const LEGAL_LAST_UPDATED = "Última atualização: novembro de 2026.";
export const LEGAL_EMAILS = ["matfabra@whaile.com.br", "whailecripto@gmail.com"] as const;
export const GENERAL_DISCLAIMER =
  "A whaile é uma interface de software. Não é instituição financeira nem garante rendimento. Preços e retornos são variáveis e dependem do mercado.";
export const RAMP_PARTNER_NOTICE =
  "A conversão entre reais (BRL) e ativos na rede Solana via Pix é processada por instituição parceira, responsável pela liquidação e pela verificação cadastral (KYC/AML).";
export const EXPORT_KEY_WARNING =
  "Sua chave privada dá acesso total aos seus ativos na Solana. Nunca compartilhe sua chave privada com ninguém, nem mesmo com a equipe da whaile.";
export const xStockDescription = (symbol: string, company: string, ticker: string) =>
  `${symbol} – token da Backed Assets (JE) Ltd. que acompanha o preço de ${company} (${ticker})`;
