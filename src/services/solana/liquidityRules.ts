/**
 * Regras puras de liquidez (sem dependência do SDK Meteora).
 * Isolado para poder ser testado e importado sem carregar o DLMM.
 */

export type ZapSourceToken = 'SOL' | 'USDC' | 'USDT';

/**
 * Total SOL reservation used at deposit time (rent buffer + priority-fee headroom
 * + last-mile cushion). Mirrors the constants used inside `executeZapIn` so the
 * upstream validators and UI advertise the SAME cap the runtime enforces.
 */
export const LIQUIDITY_SOL_TOTAL_RESERVE = 0.07;

/**
 * Custos de uma posição Meteora DLMM, separados por natureza:
 *
 * - RENT_DEPOSIT_SOL: aluguel (rent) da conta de posição + bin arrays.
 *   NÃO é taxa: fica bloqueado na rede e VOLTA para a carteira quando a
 *   posição é encerrada.
 * - NETWORK_FEE_SOL: taxa de rede realmente gasta (2 swaps + add liquidity),
 *   com folga para priority fee. Irrecuperável, mas de centavos.
 * - SWAP_SPREAD_PCT: spread/slippage das conversões, proporcional ao valor.
 *
 * Mínimo em R$: com custo irrecuperável ~1% do valor, o que limita valores
 * pequenos é o rent bloqueado (~0,06 SOL). Abaixo de R$ 50 o capital travado
 * como caução fica desproporcional à posição.
 */
export const LIQUIDITY_RENT_DEPOSIT_SOL = 0.06;
export const LIQUIDITY_NETWORK_FEE_SOL = 0.002;
export const LIQUIDITY_SWAP_SPREAD_PCT = 0.01;

export const LIQUIDITY_MIN_HARD_BRL = 50;
export const LIQUIDITY_MIN_RECOMMENDED_BRL = 150;
export const LIQUIDITY_FIXED_COST_SOL_ESTIMATE = 0.07;


/**
 * Validate user has enough balance for the zap-in.
 *
 * When the pool contains SOL and the user pays with SOL, the wallet must retain
 * TOTAL_RESERVE **on top of** the amount that will leave (half swapped, half
 * deposited as the SOL leg).
 */
export function validateZapInBalance(
  source: ZapSourceToken,
  sourceAmount: number,
  solBalance: number,
  usdcBalance: number,
  usdtBalance: number,
  poolContainsSol: boolean = true,
): { ok: boolean; error?: string; maxDepositable?: number } {
  if (sourceAmount <= 0) return { ok: false, error: 'Valor inválido.' };

  const RESERVE = LIQUIDITY_SOL_TOTAL_RESERVE;

  if (source === 'SOL') {
    if (solBalance < RESERVE) {
      return {
        ok: false,
        maxDepositable: 0,
        error: `Você precisa de pelo menos ${RESERVE.toFixed(2)} SOL livre na carteira só para taxa de rede e aluguel da posição. Saldo atual: ${solBalance.toFixed(4)} SOL.`,
      };
    }
    const needed = sourceAmount + RESERVE;
    if (solBalance < needed) {
      const maxDepositable = Math.max(0, solBalance - RESERVE);
      const extraHint = poolContainsSol
        ? ' Como este par contém SOL, metade fica como perna SOL do depósito e metade é convertida no outro token — os dois lados saem do seu saldo.'
        : '';
      return {
        ok: false,
        maxDepositable,
        error: `Você tem ${solBalance.toFixed(4)} SOL. Para depositar ${sourceAmount.toFixed(4)} SOL precisaria de ${needed.toFixed(4)} SOL (depósito + ${RESERVE.toFixed(2)} reservados para rede/rent).${extraHint} Reduza para no máximo ${maxDepositable.toFixed(4)} SOL.`,
      };
    }
    return { ok: true, maxDepositable: Math.max(0, solBalance - RESERVE) };
  }

  if (solBalance < RESERVE) {
    return {
      ok: false,
      error: `Você precisa de pelo menos ${RESERVE.toFixed(2)} SOL na carteira para pagar a taxa de rede e o aluguel da posição. Saldo atual: ${solBalance.toFixed(4)} SOL.`,
    };
  }
  const balance = source === 'USDC' ? usdcBalance : usdtBalance;
  if (balance < sourceAmount) {
    return {
      ok: false,
      maxDepositable: balance,
      error: `Saldo insuficiente de ${source}. Você tem ${balance.toFixed(2)} e precisa de ${sourceAmount.toFixed(2)}.`,
    };
  }
  return { ok: true, maxDepositable: balance };
}

/**
 * Moedas aceitas como origem ("Pagar com") em cada par de liquidez.
 * Restringe rotas de swap ruins/desnecessárias: cada par só aceita as moedas
 * que fazem parte dele (ou SOL, quando o par tem SOL).
 */
export const LIQUIDITY_ALLOWED_SOURCES: Record<string, ZapSourceToken[]> = {
  'SOL/USDT': ['SOL', 'USDT'],
  'SOL/USDC': ['SOL', 'USDC'],
  'USDT/USDC': ['SOL', 'USDC', 'USDT'],
  'Bitcoin/USDC': ['SOL', 'USDC'],
  'Bitcoin/SOL': ['SOL'],
  'Ethereum/USDC': ['USDC'],
  'Ethereum/SOL': ['SOL'],
};

export function getAllowedSources(poolKey?: string | null): ZapSourceToken[] {
  if (!poolKey) return ['SOL', 'USDC', 'USDT'];
  return LIQUIDITY_ALLOWED_SOURCES[poolKey] ?? ['SOL', 'USDC', 'USDT'];
}

export function isSourceAllowed(poolKey: string | null | undefined, source: ZapSourceToken): boolean {
  return getAllowedSources(poolKey).includes(source);
}

/**
 * Largura da faixa de preço da posição (bins ao redor do preço atual).
 *
 * - 'padrao': ±10 bins (21 bins). Concentra o capital perto do preço, rende
 *   mais taxa por real investido, mas sai da faixa mais rápido.
 * - 'larga': ±30 bins (61 bins). Espalha o capital, reduz muito a chance de
 *   sair da faixa, em troca de menos taxa por real investido.
 */
export type LiquidityRangeWidth = 'padrao' | 'larga';

export const LIQUIDITY_RANGE_BINS: Record<LiquidityRangeWidth, number> = {
  padrao: 10,
  larga: 30,
};

/** Aluguel (rent) extra bloqueado por faixa larga — mais bin arrays por posição. */
export const LIQUIDITY_RANGE_EXTRA_RENT_SOL: Record<LiquidityRangeWidth, number> = {
  padrao: 0,
  larga: 0.01,
};
