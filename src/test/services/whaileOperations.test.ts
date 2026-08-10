/**
 * Testes das regras de negócio das operações da Whaile.
 * Travam as decisões já tomadas para que nenhuma mudança futura as quebre
 * silenciosamente. Sem rede — apenas funções puras.
 */
import { describe, it, expect } from 'vitest';
import {
  LIQUIDITY_SOL_TOTAL_RESERVE,
  LIQUIDITY_MIN_HARD_BRL,
  LIQUIDITY_MIN_RECOMMENDED_BRL,
  validateZapInBalance,
} from '@/services/solana/liquidityRules';
import {
  SWAP_FEE_RATE,
  YIELD_FEE_RATE,
  BORROW_FEE_RATE,
  calculateSwapFee,
  calculateBorrowFee,
  calculateYieldFee,
} from '@/services/solana/whaileFeeService';
import { fmtBRL, fmtUSD, isStablecoin, formatMoneyDisplay } from '@/utils/moneyDisplay';

describe('Taxas da Whaile', () => {
  it('estão zeradas em todas as operações', () => {
    expect(SWAP_FEE_RATE).toBe(0);
    expect(YIELD_FEE_RATE).toBe(0);
    expect(BORROW_FEE_RATE).toBe(0);
  });

  it('não cobra nada mesmo em valores altos', () => {
    expect(calculateSwapFee(10_000)).toBe(0);
    expect(calculateBorrowFee(10_000)).toBe(0);
    expect(calculateYieldFee(500)).toBe(0);
  });
});

describe('Buffer de SOL na liquidez', () => {
  it('mantém 0,07 SOL para caução e custos operacionais', () => {
    expect(LIQUIDITY_SOL_TOTAL_RESERVE).toBe(0.07);
  });

  it('nunca deixa o usuário gastar a reserva quando paga com SOL', () => {
    const solBalance = 1;
    const r = validateZapInBalance('SOL', 0.95, solBalance, 0, 0, true);
    expect(r.ok).toBe(false);
    expect(r.maxDepositable).toBeCloseTo(solBalance - LIQUIDITY_SOL_TOTAL_RESERVE, 6);
  });

  it('aceita depósito quando sobra a reserva', () => {
    const r = validateZapInBalance('SOL', 0.5, 1, 0, 0, true);
    expect(r.ok).toBe(true);
  });

  it('aceita carteira com 0,2068 SOL quando o depósito mantém 0,07 SOL livres', () => {
    const r = validateZapInBalance('SOL', 0.1368, 0.2068, 0, 0, true);
    expect(r.ok).toBe(true);
  });

  it('explica depósito e reserva quando o total necessário excede o saldo', () => {
    const r = validateZapInBalance('SOL', 0.14, 0.2068, 0, 0, true);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('Para depositar 0.1400 SOL precisaria de 0.2100 SOL');
  });

  it('bloqueia carteira sem SOL para taxa mesmo pagando com stablecoin', () => {
    const r = validateZapInBalance('USDC', 50, 0.001, 100, 0, true);
    expect(r.ok).toBe(false);
  });

  it('bloqueia stablecoin sem saldo suficiente', () => {
    const r = validateZapInBalance('USDC', 200, 0.5, 100, 0, true);
    expect(r.ok).toBe(false);
    expect(r.maxDepositable).toBe(100);
  });

  it('rejeita valor zero ou negativo', () => {
    expect(validateZapInBalance('SOL', 0, 1, 0, 0).ok).toBe(false);
    expect(validateZapInBalance('SOL', -1, 1, 0, 0).ok).toBe(false);
  });
});

describe('Valor mínimo de liquidez', () => {
  it('mantém o bloqueio duro em R$ 50 e o aviso em R$ 150', () => {
    expect(LIQUIDITY_MIN_HARD_BRL).toBe(50);
    expect(LIQUIDITY_MIN_RECOMMENDED_BRL).toBe(150);
    expect(LIQUIDITY_MIN_RECOMMENDED_BRL).toBeGreaterThan(LIQUIDITY_MIN_HARD_BRL);
  });
});

describe('Rendimento com sinal', () => {
  // Regra: rendimento = valor de mercado − investido. Pode ser negativo.
  const yieldOf = (current: number, invested: number) => current - invested;

  it('mostra prejuízo quando o valor de mercado cai', () => {
    expect(yieldOf(30.01, 30.09)).toBeCloseTo(-0.08, 4);
  });

  it('mostra lucro quando o valor de mercado sobe', () => {
    expect(yieldOf(35.05, 27.88)).toBeCloseTo(7.17, 4);
  });

  it('nunca é truncado em zero', () => {
    const v = yieldOf(9.9, 10);
    expect(v).toBeLessThan(0);
    expect(Math.max(0, v)).not.toBe(v);
  });
});

describe('Formatação de valores', () => {
  it('formata BRL no padrão brasileiro', () => {
    expect(fmtBRL(1234.5)).toBe('R$ 1.234,50');
  });

  it('formata USD no padrão americano', () => {
    expect(fmtUSD(1234.5)).toBe('$1,234.50');
  });

  it('reconhece stablecoins', () => {
    expect(isStablecoin('usdc')).toBe(true);
    expect(isStablecoin('SOL')).toBe(false);
  });

  it('usa BRL como principal para tokens voláteis', () => {
    const d = formatMoneyDisplay(100, { symbol: 'SOL', rate: 5 });
    expect(d.primary).toBe('R$ 500,00');
    expect(d.secondary).toBe('$100.00');
  });

  it('usa USD como principal para stablecoins', () => {
    const d = formatMoneyDisplay(100, { symbol: 'USDC', rate: 5 });
    expect(d.primary).toBe('$100.00');
    expect(d.secondary).toBe('≈ R$ 500,00');
  });

  it('cai para USD quando não há cotação', () => {
    const d = formatMoneyDisplay(100, { symbol: 'SOL', rate: null });
    expect(d.primary).toBe('$100.00');
    expect(d.secondary).toBeUndefined();
  });
});
