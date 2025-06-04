import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { executeStakeAction } from "./stake";
import { executeWithdrawStakeAction } from "./withdraw-stake";
import { executeLendAction, executeWithdrawLendingAction } from "./lending";
import { executeBorrowAction, executeRepayBorrowingAction } from "./borrowing";
import { executeTransferAction } from "./transfer";
import { executeInsuranceAction } from "./insurance";
import { executeCommunityAction } from "./community";
import { executeAlertAction } from "./alerts";
import { executePortfolioAction } from "./portfolio";
import { WalletContextType } from "@/types/wallet";

// Nova função para executar ações de trading
async function executeTradingAction(
  actionType: string,
  params: Record<string, string>,
  walletContext: WalletContextType
): Promise<ActionExecutionResult> {
  const { symbol, amount, usingCrypto, usingAmount, price } = params;
  
  if (!symbol || !amount) {
    return {
      success: false,
      message: "Parâmetros insuficientes para a operação de trading",
    };
  }
  
  try {
    const cryptoAmount = parseFloat(amount);
    const cryptoPrice = price ? parseFloat(price) : 1;
    const spendAmount = usingAmount ? parseFloat(usingAmount) : cryptoAmount * cryptoPrice;
    
    switch (actionType) {
      case "BUY":
        // Verificar se tem USDT suficiente
        const usdtAsset = walletContext.assets.find(a => a.symbol === 'USDT');
        if (!usdtAsset || usdtAsset.amount < spendAmount) {
          return {
            success: false,
            message: `Saldo insuficiente de ${usingCrypto || 'USDT'}. Você precisa de ${spendAmount.toFixed(2)}.`,
          };
        }
        
        // Executar compra (buyAsset retorna void, então assumimos sucesso se não houve erro)
        try {
          walletContext.buyAsset(symbol, symbol, cryptoAmount, cryptoPrice);
          return {
            success: true,
            message: `Compra realizada com sucesso! Você comprou ${cryptoAmount.toFixed(6)} ${symbol} por ${spendAmount.toFixed(2)} ${usingCrypto || 'USDT'}.`,
          };
        } catch (error) {
          return {
            success: false,
            message: "Falha ao executar a compra. Tente novamente.",
          };
        }
        
      case "SELL":
        // Verificar se tem a crypto para vender
        const assetToSell = walletContext.assets.find(a => a.symbol === symbol);
        if (!assetToSell || assetToSell.amount < cryptoAmount) {
          return {
            success: false,
            message: `Você não tem ${symbol} suficiente para vender.`,
          };
        }
        
        // Executar venda (sellAsset retorna void, então assumimos sucesso se não houve erro)
        try {
          walletContext.sellAsset(symbol, cryptoAmount, cryptoPrice);
          return {
            success: true,
            message: `Venda realizada com sucesso! Você vendeu ${cryptoAmount.toFixed(6)} ${symbol}.`,
          };
        } catch (error) {
          return {
            success: false,
            message: "Falha ao executar a venda. Tente novamente.",
          };
        }
        
      default:
        return {
          success: false,
          message: `Ação de trading desconhecida: ${actionType}`,
        };
    }
  } catch (error) {
    console.error("Erro ao executar ação de trading:", error);
    return {
      success: false,
      message: "Erro interno ao processar a operação de trading.",
    };
  }
}

export async function executeAction(
  actionType: string | null,
  params: Record<string, string>,
  walletContext: WalletContextType,
  executionContext: ActionExecutionContext
): Promise<ActionExecutionResult> {
  if (!actionType) {
    return {
      success: false,
      message: "Tipo de ação não especificado",
    };
  }

  try {
    switch (actionType) {
      case "BUY":
      case "SELL":
      case "SWAP":
        return executeTradingAction(actionType, params, walletContext);

      case "STAKE":
        return executeStakeAction(params, executionContext, walletContext.createStakingPosition);

      case "WITHDRAW_STAKE":
        return executeWithdrawStakeAction(
          params,
          executionContext,
          walletContext.withdrawStaking,
          walletContext.stakingPositions
        );

      case "LEND":
        return executeLendAction(params, executionContext, walletContext.createLendingPosition);

      case "WITHDRAW_LENDING":
        return executeWithdrawLendingAction(params, executionContext, walletContext.withdrawLending);

      case "BORROW":
        return executeBorrowAction(params, executionContext, walletContext.createBorrowingPosition);

      case "REPAY_BORROWING":
        return executeRepayBorrowingAction(params, executionContext, walletContext.repayBorrowing);

      case "TRANSFER":
        return executeTransferAction(params, executionContext, walletContext.assets);

      case "ACTIVATE_INSURANCE":
        return executeInsuranceAction(params, executionContext);

      case "POST_COMMUNITY":
        return executeCommunityAction({ action: "post", ...params }, executionContext);

      case "LIKE_POST":
        return executeCommunityAction({ action: "like", ...params }, executionContext);

      case "COMMENT_POST":
        return executeCommunityAction({ action: "comment", ...params }, executionContext);

      case "CREATE_ALERT":
        return executeAlertAction(params, executionContext);

      case "SHOW_PORTFOLIO":
        return executePortfolioAction(params, executionContext, walletContext.assets);

      case "PORTFOLIO_REPORT":
        return executePortfolioAction(params, executionContext, walletContext.assets);

      default:
        return {
          success: false,
          message: `Ação desconhecida: ${actionType}`,
        };
    }
  } catch (error) {
    console.error("Erro ao executar ação:", error);

    return {
      success: false,
      message: "Ocorreu um erro ao processar sua transação",
      errorMessage: error instanceof Error ? error.message : "Erro desconhecido"
    };
  }
}
