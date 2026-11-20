import { describe, it, expect } from 'vitest';
import { checkNumericGrounding, groundPortfolioResponse, NUMERIC_GROUNDING_REPLACEMENT } from '@/services/alfred/numericGroundingGuard';
import { calculatePortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
import type { UserAssetsSnapshot } from '@/services/alfred/alfredService';
const snapshot: UserAssetsSnapshot = {
  walletStatus: 'connected', solBalance: 2, tokens: [], portfolioTotals: { totalBrl: 1000, totalUsd: 200 },
  portfolioAnalytics: calculatePortfolioAnalytics([{ id: 'sol', symbol: 'SOL', assetClass: 'crypto', valueUsd: 150 }, { id: 'usdc', symbol: 'USDC', assetClass: 'stables', valueUsd: 50 }], 5),
};
describe('numeric grounding against the wallet snapshot', () => {
  it('accepts total BRL 1000 and USD 200', () => expect(checkNumericGrounding('Seu patrimônio total: R$ 1.000,00 / US$ 200,00.', snapshot).valid).toBe(true));
  it('never replaces the whole answer with the blocking message', () => expect(groundPortfolioResponse('Seu patrimônio total: R$ 1.200,00.', snapshot, 'Minha carteira')).not.toBe(NUMERIC_GROUNDING_REPLACEMENT));
  it('passes answers through while wallet data is still loading', () => expect(groundPortfolioResponse('Sua carteira tem R$ 10,00.', undefined, 'Minha carteira')).toBe('Sua carteira tem R$ 10,00.'));
  it('accepts class crypto 75% and BRL 750', () => expect(checkNumericGrounding('Classe cripto: R$ 750,00, 75%.', snapshot, 'Minha carteira').valid).toBe(true));
  it('blocks concentration 25% even when 25 is valid for another field', () => expect(checkNumericGrounding('Concentração do maior ativo: 25%.', snapshot, 'Minha carteira').valid).toBe(false));
  it('accepts concentration 75%', () => expect(checkNumericGrounding('Concentração do maior ativo: 75%.', snapshot, 'Minha carteira').valid).toBe(true));
  it('blocks idle cash incorrectly labeled as total wealth', () => expect(checkNumericGrounding('Seu patrimônio total: R$ 250,00.', snapshot).valid).toBe(false));
  it('accepts idle cash BRL 250 / 25%', () => expect(checkNumericGrounding('Caixa ocioso: R$ 250,00, 25%.', snapshot, 'Minha carteira').valid).toBe(true));
  it('accepts hypothetical gross USDY range 4.5 to 5%', () => expect(checkNumericGrounding('Cenário hipotético bruto: 4,5% a 5%.', snapshot, 'Minha carteira').valid).toBe(true));
  it('blocks invented hypothetical 20% return', () => expect(checkNumericGrounding('Cenário hipotético bruto: 20%.', snapshot, 'Minha carteira').valid).toBe(false));
  it('blocks balances without snapshot', () => expect(checkNumericGrounding('Seu patrimônio total: R$ 1.000,00.', undefined).valid).toBe(false));
  it('blocks fabricated token quantities', () => expect(checkNumericGrounding('Sua carteira tem 99 SOL.', snapshot).valid).toBe(false));
  it('accepts exact SOL quantity', () => expect(checkNumericGrounding('Sua carteira tem 2 SOL.', snapshot).valid).toBe(true));
  it('blocks an invented amount expressed in reais', () => expect(checkNumericGrounding('Seu patrimônio total: 9999 reais.', snapshot).valid).toBe(false));
  it('blocks shorthand instead of silently reading thousands as units', () => expect(checkNumericGrounding('Seu patrimônio total: R$ 1.000 mil.', snapshot).valid).toBe(false));
  it('suppresses percentages on incomplete baselines', () => expect(checkNumericGrounding('Classe cripto: 75%.', { ...snapshot, portfolioAnalytics: { ...snapshot.portfolioAnalytics, complete: false } as NonNullable<UserAssetsSnapshot['portfolioAnalytics']> }, 'Minha carteira').valid).toBe(false));
  it('blocks fabricated P/L without historical cost', () => expect(checkNumericGrounding('Seu lucro: R$ 100,00.', snapshot, 'Meu lucro').valid).toBe(false));
  it('preserves operational payload exactly', () => {
    const raw = 'Troca de R$ 5.000,00. {"type":"confirmation_required","operation":"swap","fromAmount":5000}';
    expect(groundPortfolioResponse(raw, snapshot, 'Minha carteira')).toBe(raw);
  });
  it('leaves independent market data outside portfolio guarding', () => expect(checkNumericGrounding('Bitcoin está em US$ 99.000,00.', snapshot, 'Qual preço do Bitcoin?').checked).toBe(0));
  it('keeps verified sentences and drops only the invented one', () => {
    const out = groundPortfolioResponse('Seu patrimônio total: R$ 1.000,00. Classe cripto: R$ 999,00. Sua carteira está bem distribuída entre ativos diferentes e com boa liquidez.', snapshot, 'Minha carteira');
    expect(out).toContain('R$ 1.000,00');
    expect(out).not.toContain('999');
  });
  it('keeps a SOL holding line rounded to 6 decimals', () => expect(checkNumericGrounding('Você tem 2,000000 SOL.', { ...snapshot, solBalance: 2.0000004 }, 'Qual o meu saldo?').valid).toBe(true));
  it('keeps per-holding values without a known reference', () => expect(groundPortfolioResponse('Você tem 2 SOL, cerca de R$ 850,00.', snapshot, 'Qual o meu saldo?')).toBe('Você tem 2 SOL, cerca de R$ 850,00.'));
});
