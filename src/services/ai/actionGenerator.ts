
import { UserIntention } from "./intentionDetector";
import { WalletSummary, checkSufficientBalance, calculateBuyAmount } from "./walletIntegration";

export interface ActionResult {
  shouldGenerate: boolean;
  actionTag?: string;
  reason?: string;
}

/**
 * Decide se deve gerar uma ação automática baseado na intenção e dados da carteira
 */
export function generateActionIfComplete(
  intention: UserIntention,
  walletData: WalletSummary
): ActionResult {
  console.log("⚡ Verificando se deve gerar ação:", intention);
  
  // Só gerar ações para comandos completos
  if (!intention.isComplete) {
    return { shouldGenerate: false, reason: "Comando incompleto" };
  }
  
  switch (intention.type) {
    case 'buy':
      return generateBuyAction(intention, walletData);
    
    case 'sell':
      return generateSellAction(intention, walletData);
    
    case 'swap':
      return generateSwapAction(intention, walletData);

    case 'stake':
      return generateStakeAction(intention, walletData);

    case 'lend':
      return generateLendAction(intention);

    case 'insurance':
      return generateInsuranceAction(intention);

    case 'price_alert':
      return generatePriceAlertAction(intention);

    case 'portfolio':
      return generatePortfolioAction();

    case 'balance_check':
      return generateBalanceCheckAction(intention);
    
    case 'confirmation':
      // Para confirmações, não gerar nova ação aqui
      return { shouldGenerate: false, reason: "Confirmação será tratada pelo sistema existente" };
    
    default:
      return { shouldGenerate: false, reason: "Tipo de ação não suportado" };
  }
}

function generateBuyAction(intention: UserIntention, walletData: WalletSummary): ActionResult {
  const { targetCrypto, amount, sourceCrypto } = intention;
  
  if (!targetCrypto) {
    return { shouldGenerate: false, reason: "Crypto alvo não especificada" };
  }
  
  // Verificar saldo
  if (amount !== 'all') {
    const amountNum = parseFloat(amount!);
    const balanceCheck = checkSufficientBalance(walletData, amountNum, sourceCrypto);
    
    if (!balanceCheck.hasBalance) {
      return { shouldGenerate: false, reason: balanceCheck.message };
    }
    
    // Calcular quantidade real de crypto que será comprada
    const buyCalculation = calculateBuyAmount(amountNum, targetCrypto);
    
    // Gerar tag de ação com valores calculados
    let actionTag = `[ACTION:BUY] symbol=${targetCrypto} amount=${buyCalculation.amount.toFixed(8)}`;
    
    if (sourceCrypto && amount) {
      actionTag += ` usingCrypto=${sourceCrypto} usingAmount=${amount} price=${buyCalculation.price}`;
    } else if (amount) {
      actionTag += ` usingAmount=${amount} price=${buyCalculation.price}`;
    }
    
    return {
      shouldGenerate: true,
      actionTag
    };
  }
  
  // Para 'all', usar todo o saldo da crypto fonte
  if (sourceCrypto) {
    const sourceAsset = walletData.assets.find(a => a.symbol.toUpperCase() === sourceCrypto.toUpperCase());
    if (!sourceAsset) {
      return { shouldGenerate: false, reason: `Você não tem ${sourceCrypto} na carteira` };
    }
    
    // Calcular quantidade com todo o saldo
    const buyCalculation = calculateBuyAmount(sourceAsset.value, targetCrypto);
    
    const actionTag = `[ACTION:BUY] symbol=${targetCrypto} amount=${buyCalculation.amount.toFixed(8)} usingCrypto=${sourceCrypto} useFullBalance=true price=${buyCalculation.price}`;
    
    return {
      shouldGenerate: true,
      actionTag
    };
  }
  
  return { shouldGenerate: false, reason: "Informações insuficientes para compra" };
}

function generateSellAction(intention: UserIntention, walletData: WalletSummary): ActionResult {
  const { targetCrypto, amount } = intention;
  
  if (!targetCrypto || !amount) {
    return { shouldGenerate: false, reason: "Informações incompletas para venda" };
  }
  
  // Verificar se tem o asset
  const asset = walletData.assets.find(a => a.symbol.toUpperCase() === targetCrypto.toUpperCase());
  if (!asset) {
    return { shouldGenerate: false, reason: `Você não tem ${targetCrypto} na carteira` };
  }
  
  const amountNum = parseFloat(amount);
  if (asset.amount < amountNum) {
    return { 
      shouldGenerate: false, 
      reason: `Você tem apenas ${asset.amount.toFixed(4)} ${targetCrypto}, mas quer vender ${amount}` 
    };
  }
  
  const actionTag = `[ACTION:SELL] symbol=${targetCrypto} amount=${amount}`;
  
  return {
    shouldGenerate: true,
    actionTag
  };
}

function generateSwapAction(intention: UserIntention, walletData: WalletSummary): ActionResult {
  const { sourceCrypto, targetCrypto, amount } = intention;
  
  if (!sourceCrypto || !targetCrypto || !amount) {
    return { shouldGenerate: false, reason: "Informações incompletas para swap" };
  }
  
  // Verificar se tem o asset de origem
  const sourceAsset = walletData.assets.find(a => a.symbol.toUpperCase() === sourceCrypto.toUpperCase());
  if (!sourceAsset) {
    return { shouldGenerate: false, reason: `Você não tem ${sourceCrypto} na carteira` };
  }
  
  const amountNum = parseFloat(amount);
  if (sourceAsset.amount < amountNum) {
    return { 
      shouldGenerate: false, 
      reason: `Você tem apenas ${sourceAsset.amount.toFixed(4)} ${sourceCrypto}` 
    };
  }
  
  const actionTag = `[ACTION:SWAP] fromSymbol=${sourceCrypto} fromAmount=${amount} toSymbol=${targetCrypto}`;
  
  return {
    shouldGenerate: true,
    actionTag
  };
}

function generateStakeAction(intention: UserIntention, walletData: WalletSummary): ActionResult {
  const { targetCrypto, amount } = intention;
  
  if (!targetCrypto || !amount) {
    return { shouldGenerate: false, reason: "Informações incompletas para staking" };
  }
  
  // Verificar se tem o asset
  const asset = walletData.assets.find(a => a.symbol.toUpperCase() === targetCrypto.toUpperCase());
  if (!asset) {
    return { shouldGenerate: false, reason: `Você não tem ${targetCrypto} na carteira` };
  }
  
  const amountNum = parseFloat(amount);
  if (asset.amount < amountNum) {
    return { 
      shouldGenerate: false, 
      reason: `Você tem apenas ${asset.amount.toFixed(4)} ${targetCrypto}` 
    };
  }
  
  const actionTag = `[ACTION:STAKE] symbol=${targetCrypto} amount=${amount}`;
  
  return {
    shouldGenerate: true,
    actionTag
  };
}

function generateLendAction(intention: UserIntention): ActionResult {
  // Para empréstimos, geralmente precisamos de mais interação
  // Pode redirecionar para a página de lending
  return { shouldGenerate: false, reason: "Empréstimos precisam de mais configuração" };
}

function generateInsuranceAction(intention: UserIntention): ActionResult {
  const { insuranceType } = intention;
  
  if (!insuranceType || insuranceType === 'general') {
    return { shouldGenerate: false, reason: "Tipo de seguro não especificado" };
  }
  
  const actionTag = `[ACTION:ACTIVATE_INSURANCE] type=${insuranceType}`;
  
  return {
    shouldGenerate: true,
    actionTag
  };
}

function generatePriceAlertAction(intention: UserIntention): ActionResult {
  const { targetCrypto, alertPrice, alertDirection } = intention;
  
  if (!targetCrypto || !alertPrice) {
    return { shouldGenerate: false, reason: "Informações incompletas para alerta" };
  }
  
  const actionTag = `[ACTION:CREATE_ALERT] symbol=${targetCrypto} price=${alertPrice} direction=${alertDirection}`;
  
  return {
    shouldGenerate: true,
    actionTag
  };
}

function generatePortfolioAction(): ActionResult {
  const actionTag = `[ACTION:SHOW_PORTFOLIO]`;
  
  return {
    shouldGenerate: true,
    actionTag
  };
}

function generateBalanceCheckAction(intention: UserIntention): ActionResult {
  const { targetCrypto } = intention;
  
  if (!targetCrypto) {
    return { shouldGenerate: false, reason: "Crypto não especificada" };
  }
  
  const actionTag = `[ACTION:CHECK_BALANCE] symbol=${targetCrypto}`;
  
  return {
    shouldGenerate: true,
    actionTag
  };
}
