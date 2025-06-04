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
        console.log(`🛒 Executando compra: ${cryptoAmount} ${symbol} por ${spendAmount} ${usingCrypto || 'USDT'}`);
        
        // Verificar se tem USDT suficiente
        const usdtAsset = walletContext.assets.find(a => a.symbol === 'USDT');
        if (!usdtAsset || usdtAsset.amount < spendAmount) {
          return {
            success: false,
            message: `Saldo insuficiente de ${usingCrypto || 'USDT'}. Você precisa de ${spendAmount.toFixed(2)}.`,
          };
        }
        
        // Executar compra e verificar sucesso
        try {
          const buyResult = walletContext.buyAsset(symbol, symbol, cryptoAmount, cryptoPrice);
          
          // Verificar se a compra foi bem-sucedida checando se o asset foi adicionado
          const newAsset = walletContext.assets.find(a => a.symbol === symbol);
          if (newAsset && newAsset.amount >= cryptoAmount * 0.99) { // Permitir pequena tolerância
            console.log(`✅ Compra bem-sucedida: ${symbol} adicionado à carteira`);
            
            // Disparar evento imediato de atualização
            const updateEvent = new CustomEvent('alfred-wallet-updated', {
              detail: { action: 'buy', symbol, amount: cryptoAmount }
            });
            window.dispatchEvent(updateEvent);
            
            return {
              success: true,
              message: `Compra realizada com sucesso! Você comprou ${cryptoAmount.toFixed(6)} ${symbol} por ${spendAmount.toFixed(2)} ${usingCrypto || 'USDT'}.`,
            };
          } else {
            return {
              success: false,
              message: "Falha ao executar a compra. O asset não foi adicionado à carteira.",
            };
          }
        } catch (error) {
          console.error("Erro na compra:", error);
          return {
            success: false,
            message: "Falha ao executar a compra. Tente novamente.",
          };
        }
        
      case "SELL":
        console.log(`💰 Executando venda: ${cryptoAmount} ${symbol}`);
        
        // Verificar se tem a crypto para vender
        const assetToSell = walletContext.assets.find(a => a.symbol === symbol);
        if (!assetToSell || assetToSell.amount < cryptoAmount) {
          return {
            success: false,
            message: `Você não tem ${symbol} suficiente para vender.`,
          };
        }
        
        // Executar venda e verificar sucesso
        try {
          const sellResult = walletContext.sellAsset(symbol, cryptoAmount, cryptoPrice);
          
          // Verificar se a venda foi bem-sucedida checando se o amount diminuiu
          const updatedAsset = walletContext.assets.find(a => a.symbol === symbol);
          const expectedNewAmount = assetToSell.amount - cryptoAmount;
          
          if (!updatedAsset || updatedAsset.amount <= expectedNewAmount * 1.01) { // Permitir pequena tolerância
            console.log(`✅ Venda bem-sucedida: ${symbol} removido/reduzido na carteira`);
            
            // Disparar evento imediato de atualização
            const updateEvent = new CustomEvent('alfred-wallet-updated', {
              detail: { action: 'sell', symbol, amount: cryptoAmount }
            });
            window.dispatchEvent(updateEvent);
            
            return {
              success: true,
              message: `Venda realizada com sucesso! Você vendeu ${cryptoAmount.toFixed(6)} ${symbol}.`,
            };
          } else {
            return {
              success: false,
              message: "Falha ao executar a venda. O asset não foi removido da carteira.",
            };
          }
        } catch (error) {
          console.error("Erro na venda:", error);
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
