/**
 * Validation Engine for Alfred Intents (PR 3)
 * Validates intents before opening confirmation dialogs.
 * Checks balances, calculates risk metrics, estimates gas.
 */

import type {
  AlfredIntent,
  SwapIntent,
  StakingIntent,
  LendingIntent,
  BorrowIntent,
  InsuranceIntent,
} from '@/types/alfredIntents';
import { priceStore } from '@/services/crypto/price/priceStore';

// ── Types ──

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  estimatedGas?: number;
  priceImpact?: number;
  healthFactor?: number;
  ltv?: number;
}

interface BalanceProvider {
  getBalance: (symbol: string) => number;
}

// ── Constants ──

const LTV_RATIO = 0.45; // 45% max LTV (from WhaileLending spec)
const LIQUIDATION_THRESHOLD = 0.80; // 80%
const MIN_STAKING_DAYS = 1;
const MAX_STAKING_DAYS = 365;
const MIN_INSURANCE_DAYS = 7;
const MAX_INSURANCE_DAYS = 365;
const ESTIMATED_GAS_ETH = 0.002; // ~2M gas at moderate gwei
const MAX_SWAP_AMOUNT = 1_000_000; // USD equivalent safety cap
const MAX_PRICE_IMPACT_WARN = 0.03; // 3%
const MAX_PRICE_IMPACT_BLOCK = 0.10; // 10%

// ── Price helper ──

function getPrice(symbol: string): number {
  const p = priceStore.prices.find(p => p.symbol === symbol)?.price;
  if (p) return p;
  if (['USDT', 'USDC', 'DAI', 'BUSD'].includes(symbol)) return 1.0;
  return 0;
}

// ── Validators ──

export function validateSwapIntent(
  intent: SwapIntent,
  balances: BalanceProvider
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const params = intent.parameters;

  const amount = params.amount!;
  const tokenIn = params.token_in!;
  const tokenOut = params.token_out!;

  // Balance check
  const balance = balances.getBalance(tokenIn);
  if (amount > balance) {
    errors.push(`Saldo insuficiente de ${tokenIn}. Disponível: ${balance.toFixed(6)}, necessário: ${amount}.`);
  }

  // Same token check
  if (tokenIn === tokenOut) {
    errors.push(`Token de origem e destino são iguais (${tokenIn}).`);
  }

  // Price check
  const fromPrice = getPrice(tokenIn);
  const toPrice = getPrice(tokenOut);

  if (fromPrice === 0) {
    warnings.push(`Preço de ${tokenIn} não encontrado. Estimativas podem ser imprecisas.`);
  }
  if (toPrice === 0) {
    warnings.push(`Preço de ${tokenOut} não encontrado. Estimativas podem ser imprecisas.`);
  }

  // USD value safety cap
  const usdValue = amount * fromPrice;
  if (usdValue > MAX_SWAP_AMOUNT) {
    warnings.push(`Valor elevado (~$${usdValue.toLocaleString('pt-BR')}). Confirme com atenção.`);
  }

  // Simulated price impact (simplified — real would query pool reserves)
  const priceImpact = usdValue > 50000 ? 0.05 : usdValue > 10000 ? 0.02 : 0.005;

  if (priceImpact >= MAX_PRICE_IMPACT_BLOCK) {
    errors.push(`Price impact estimado muito alto (~${(priceImpact * 100).toFixed(1)}%). Operação bloqueada.`);
  } else if (priceImpact >= MAX_PRICE_IMPACT_WARN) {
    warnings.push(`Price impact estimado de ~${(priceImpact * 100).toFixed(1)}%. Considere reduzir o valor.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    estimatedGas: ESTIMATED_GAS_ETH,
    priceImpact,
  };
}

export function validateStakingIntent(
  intent: StakingIntent,
  balances: BalanceProvider
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const params = intent.parameters;

  const amount = params.amount!;
  const token = params.token!;
  const lockDays = params.lock_days || 30;

  // Balance check
  const balance = balances.getBalance(token);
  if (amount > balance) {
    errors.push(`Saldo insuficiente de ${token}. Disponível: ${balance.toFixed(6)}, necessário: ${amount}.`);
  }

  // Lock period validation
  if (lockDays < MIN_STAKING_DAYS) {
    errors.push(`Período mínimo de staking: ${MIN_STAKING_DAYS} dia(s).`);
  }
  if (lockDays > MAX_STAKING_DAYS) {
    errors.push(`Período máximo de staking: ${MAX_STAKING_DAYS} dias.`);
  }

  // Large amount warning
  const usdValue = amount * getPrice(token);
  if (usdValue > 100_000) {
    warnings.push(`Valor elevado (~$${usdValue.toLocaleString('pt-BR')}). Seus tokens ficarão bloqueados por ${lockDays} dias.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    estimatedGas: ESTIMATED_GAS_ETH,
  };
}

export function validateLendingIntent(
  intent: LendingIntent,
  balances: BalanceProvider
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const params = intent.parameters;

  const amount = params.amount!;
  const token = params.token!;

  // Balance check
  const balance = balances.getBalance(token);
  if (amount > balance) {
    errors.push(`Saldo insuficiente de ${token}. Disponível: ${balance.toFixed(6)}, necessário: ${amount}.`);
  }

  // Large amount warning
  const usdValue = amount * getPrice(token);
  if (usdValue > 100_000) {
    warnings.push(`Valor elevado (~$${usdValue.toLocaleString('pt-BR')}). Revise com atenção.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    estimatedGas: ESTIMATED_GAS_ETH,
  };
}

export function validateBorrowIntent(
  intent: BorrowIntent,
  balances: BalanceProvider
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const params = intent.parameters;

  const amount = params.amount!;
  const tokenOut = params.token_out!;
  const collateralToken = params.collateral_token!;

  // Price lookups
  const borrowPrice = getPrice(tokenOut);
  const collateralPrice = getPrice(collateralToken);

  if (borrowPrice === 0) {
    errors.push(`Preço de ${tokenOut} não encontrado. Não é possível calcular LTV.`);
    return { valid: false, errors, warnings };
  }

  if (collateralPrice === 0) {
    errors.push(`Preço de ${collateralToken} não encontrado. Não é possível calcular colateral.`);
    return { valid: false, errors, warnings };
  }

  // Calculate required collateral (using LTV ratio)
  const borrowValueUsd = amount * borrowPrice;
  const requiredCollateralUsd = borrowValueUsd / LTV_RATIO;
  const requiredCollateral = requiredCollateralUsd / collateralPrice;

  // Collateral balance check
  const collateralBalance = balances.getBalance(collateralToken);
  if (requiredCollateral > collateralBalance) {
    errors.push(
      `Colateral insuficiente. Necessário: ~${requiredCollateral.toFixed(6)} ${collateralToken} ` +
      `(~$${requiredCollateralUsd.toFixed(2)}), disponível: ${collateralBalance.toFixed(6)} ${collateralToken}.`
    );
  }

  // Calculate LTV and health factor
  const ltv = LTV_RATIO;
  const healthFactor = collateralBalance > 0
    ? (collateralBalance * collateralPrice * LIQUIDATION_THRESHOLD) / borrowValueUsd
    : 0;

  if (healthFactor > 0 && healthFactor < 1.2) {
    warnings.push(`Health factor baixo (~${healthFactor.toFixed(2)}). Risco de liquidação elevado.`);
  }

  // Same token check
  if (tokenOut === collateralToken) {
    errors.push(`Token de empréstimo e colateral não podem ser iguais.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    estimatedGas: ESTIMATED_GAS_ETH,
    healthFactor,
    ltv,
  };
}

export function validateInsuranceIntent(
  intent: InsuranceIntent,
  _balances: BalanceProvider
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const params = intent.parameters;

  const coverageUsd = params.coverage_amount_usd!;
  const durationDays = params.duration_days!;
  const paymentToken = params.payment_token;

  // Coverage amount validation
  if (coverageUsd <= 0) {
    errors.push(`Valor de cobertura deve ser positivo.`);
  }
  if (coverageUsd > 1_000_000) {
    warnings.push(`Cobertura alta ($${coverageUsd.toLocaleString('pt-BR')}). Prêmio será proporcionalmente elevado.`);
  }

  // Duration validation
  if (durationDays < MIN_INSURANCE_DAYS) {
    errors.push(`Duração mínima de seguro: ${MIN_INSURANCE_DAYS} dias.`);
  }
  if (durationDays > MAX_INSURANCE_DAYS) {
    errors.push(`Duração máxima de seguro: ${MAX_INSURANCE_DAYS} dias.`);
  }

  // Payment token balance check (if provided)
  if (paymentToken) {
    const price = getPrice(paymentToken);
    if (price === 0) {
      warnings.push(`Preço de ${paymentToken} não encontrado. Verifique se o token é suportado.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// ── Main dispatcher ──

export function validateIntent(
  intent: AlfredIntent,
  balances: BalanceProvider
): ValidationResult {
  switch (intent.intent) {
    case 'swap':
      return validateSwapIntent(intent, balances);
    case 'staking':
      return validateStakingIntent(intent, balances);
    case 'lending':
      return validateLendingIntent(intent, balances);
    case 'borrow':
      return validateBorrowIntent(intent, balances);
    case 'insurance':
      return validateInsuranceIntent(intent, balances);
    default:
      return { valid: true, errors: [], warnings: [] };
  }
}
