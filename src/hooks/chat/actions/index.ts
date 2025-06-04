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

// Nova função para executar ações de trading incluindo SWAP
async function executeTradingAction(
  actionType: string,
  params: Record<string, string>,
  walletContext: WalletContextType
): Promise<ActionExecutionResult> {
  const { symbol, amount, usingCrypto, usingAmount, price, fromSymbol, toSymbol, fromAmount, toAmount } = params;
  
  try {
    switch (actionType) {
      case "BUY":
        if (!symbol || !amount) {
          return {
            success: false,
            message: "Parâmetros insuficientes para a operação de compra",
          };
        }
        
        const cryptoAmount = parseFloat(amount);
        const cryptoPrice = price ? parseFloat(price) : 1;
        const spendAmount = usingAmount ? parseFloat(usingAmount) : cryptoAmount * cryptoPrice;
        
        console.log(`🛒 Executando compra: ${cryptoAmount} ${symbol} por ${spendAmount} ${usingCrypto || 'USDT'}`);
        
        // CORREÇÃO: Capturar estado antes da operação
        const initialAssets = [...walletContext.assets];
        
        // Verificar se tem USDT suficiente ANTES da operação
        const usdtAsset = walletContext.assets.find(a => a.symbol === 'USDT');
        if (!usdtAsset || usdtAsset.amount < spendAmount) {
          console.log(`❌ Saldo insuficiente: tem ${usdtAsset?.amount || 0} USDT, precisa de ${spendAmount}`);
          return {
            success: false,
            message: `Saldo insuficiente de ${usingCrypto || 'USDT'}. Você precisa de ${spendAmount.toFixed(2)}.`,
          };
        }
        
        // Executar compra
        try {
          const buyResult = walletContext.buyAsset(symbol, symbol, cryptoAmount, cryptoPrice);
          
          // Verificar se o asset foi realmente adicionado
          const newAsset = walletContext.assets.find(a => a.symbol === symbol);
          const expectedAmount = (initialAssets.find(a => a.symbol === symbol)?.amount || 0) + cryptoAmount;
          
          if (!newAsset || newAsset.amount < expectedAmount * 0.99) {
            console.log(`❌ Asset não foi adicionado corretamente - rollback`);
            walletContext.setAssets(initialAssets);
            return {
              success: false,
              message: "Falha ao adicionar o asset à carteira. Operação cancelada.",
            };
          }
          
          console.log(`✅ Compra bem-sucedida: ${symbol} adicionado à carteira`);
          
          // Disparar evento apenas em caso de sucesso
          const updateEvent = new CustomEvent('alfred-wallet-updated', {
            detail: { action: 'buy', symbol, amount: cryptoAmount }
          });
          window.dispatchEvent(updateEvent);
          
          return {
            success: true,
            message: `Compra realizada com sucesso! Você comprou ${cryptoAmount.toFixed(6)} ${symbol} por ${spendAmount.toFixed(2)} ${usingCrypto || 'USDT'}.`,
          };
        } catch (error) {
          console.log(`❌ Falha na função buyAsset - rollback necessário`);
          walletContext.setAssets(initialAssets);
          return {
            success: false,
            message: "Falha ao executar a compra. Tente novamente.",
          };
        }
        
      case "SELL":
        if (!symbol || !amount) {
          return {
            success: false,
            message: "Parâmetros insuficientes para a operação de venda",
          };
        }
        
        const sellAmount = parseFloat(amount);
        const sellPrice = price ? parseFloat(price) : 1;
        
        console.log(`💰 Executando venda: ${sellAmount} ${symbol}`);
        
        // CORREÇÃO: Capturar estado antes da operação
        const initialSellAssets = [...walletContext.assets];
        
        // Verificar se tem a crypto para vender ANTES da operação
        const assetToSell = walletContext.assets.find(a => a.symbol === symbol);
        if (!assetToSell || assetToSell.amount < sellAmount) {
          console.log(`❌ Saldo insuficiente: tem ${assetToSell?.amount || 0} ${symbol}, precisa de ${sellAmount}`);
          return {
            success: false,
            message: `Você não tem ${symbol} suficiente para vender.`,
          };
        }
        
        // Executar venda
        try {
          const sellResult = walletContext.sellAsset(symbol, sellAmount, sellPrice);
          
          // Verificar se o asset foi realmente removido/reduzido
          const updatedAsset = walletContext.assets.find(a => a.symbol === symbol);
          const expectedNewAmount = assetToSell.amount - sellAmount;
          
          // Se era para remover completamente mas ainda existe
          if (expectedNewAmount <= 0.00001 && updatedAsset && updatedAsset.amount > 0.00001) {
            console.log(`❌ Asset não foi removido corretamente - rollback`);
            walletContext.setAssets(initialSellAssets);
            return {
              success: false,
              message: "Falha ao processar a venda. Operação cancelada.",
            };
          }
          
          // Se era para reduzir mas não reduziu o suficiente
          if (expectedNewAmount > 0.00001 && (!updatedAsset || updatedAsset.amount > expectedNewAmount * 1.01)) {
            console.log(`❌ Asset não foi reduzido corretamente - rollback`);
            walletContext.setAssets(initialSellAssets);
            return {
              success: false,
              message: "Falha ao processar a venda. Operação cancelada.",
            };
          }
          
          console.log(`✅ Venda bem-sucedida: ${symbol} removido/reduzido na carteira`);
          
          // Disparar evento apenas em caso de sucesso
          const sellUpdateEvent = new CustomEvent('alfred-wallet-updated', {
            detail: { action: 'sell', symbol, amount: sellAmount }
          });
          window.dispatchEvent(sellUpdateEvent);
          
          return {
            success: true,
            message: `Venda realizada com sucesso! Você vendeu ${sellAmount.toFixed(6)} ${symbol}.`,
          };
        } catch (error) {
          console.log(`❌ Falha na função sellAsset - rollback necessário`);
          walletContext.setAssets(initialSellAssets);
          return {
            success: false,
            message: "Falha ao executar a venda. Tente novamente.",
          };
        }
        
      case "SWAP":
        if (!fromSymbol || !toSymbol || !fromAmount) {
          return {
            success: false,
            message: "Parâmetros insuficientes para a operação de swap",
          };
        }
        
        const swapFromAmount = parseFloat(fromAmount);
        const swapToAmount = toAmount ? parseFloat(toAmount) : 0;
        
        console.log(`🔃 Executando swap: ${swapFromAmount} ${fromSymbol} → ${swapToAmount} ${toSymbol}`);
        
        // CORREÇÃO: Capturar estado antes da operação
        const initialSwapAssets = [...walletContext.assets];
        
        // Verificar se tem a crypto de origem ANTES da operação
        const fromAsset = walletContext.assets.find(a => a.symbol === fromSymbol);
        if (!fromAsset || fromAsset.amount < swapFromAmount) {
          console.log(`❌ Saldo insuficiente para swap: tem ${fromAsset?.amount || 0} ${fromSymbol}, precisa de ${swapFromAmount}`);
          return {
            success: false,
            message: `Você não tem ${fromSymbol} suficiente para o swap. Você tem ${fromAsset?.amount.toFixed(6) || '0'} ${fromSymbol}.`,
          };
        }
        
        // Executar swap (vender origem + comprar destino)
        try {
          const swapSellResult = walletContext.sellAsset(fromSymbol, swapFromAmount, 1);
          
          try {
            const swapBuyResult = walletContext.buyAsset(toSymbol, toSymbol, swapToAmount, 1);
            
            // Verificar se o swap foi realmente executado corretamente
            const finalFromAsset = walletContext.assets.find(a => a.symbol === fromSymbol);
            const finalToAsset = walletContext.assets.find(a => a.symbol === toSymbol);
            
            // Verificar se fromAsset foi reduzido adequadamente
            const expectedFromReduction = fromAsset.amount - swapFromAmount;
            if (expectedFromReduction <= 0.00001) {
              // Asset deveria ter sido removido
              if (finalFromAsset && finalFromAsset.amount > 0.00001) {
                console.log(`❌ Swap falhou: asset origem não foi removido - rollback`);
                walletContext.setAssets(initialSwapAssets);
                return {
                  success: false,
                  message: "Falha ao processar o swap. Operação cancelada.",
                };
              }
            }
            
            // Verificar se toAsset foi adicionado
            if (!finalToAsset || finalToAsset.amount < swapToAmount * 0.99) {
              console.log(`❌ Swap falhou: asset destino não foi adicionado corretamente - rollback`);
              walletContext.setAssets(initialSwapAssets);
              return {
                success: false,
                message: "Falha ao processar o swap. Operação cancelada.",
              };
            }
            
            console.log(`✅ Swap bem-sucedido: ${swapFromAmount} ${fromSymbol} → ${swapToAmount} ${toSymbol}`);
            
            // Disparar evento apenas em caso de sucesso
            const swapUpdateEvent = new CustomEvent('alfred-wallet-updated', {
              detail: { action: 'swap', fromSymbol, toSymbol, fromAmount: swapFromAmount, toAmount: swapToAmount }
            });
            window.dispatchEvent(swapUpdateEvent);
            
            return {
              success: true,
              message: `Swap realizado com sucesso! Você trocou ${swapFromAmount.toFixed(6)} ${fromSymbol} por ${swapToAmount.toFixed(6)} ${toSymbol}.`,
            };
          } catch (buyError) {
            console.log(`❌ Falha na segunda parte do swap (buy) - rollback completo`);
            walletContext.setAssets(initialSwapAssets);
            return {
              success: false,
              message: "Falha ao executar o swap. Operação cancelada.",
            };
          }
        } catch (sellError) {
          console.log(`❌ Falha na primeira parte do swap (sell) - rollback`);
          walletContext.setAssets(initialSwapAssets);
          return {
            success: false,
            message: "Falha ao executar o swap. Tente novamente.",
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
