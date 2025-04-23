
import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { executeBuyAction } from "./buy";
import { executeSellAction } from "./sell";
import { executeSwapAction } from "./swap";
import { executeStakeAction } from "./stake";
import { executeWithdrawStakeAction } from "./withdraw-stake";
import { executeLendAction, executeWithdrawLendingAction } from "./lending";
import { executeBorrowAction, executeRepayBorrowingAction } from "./borrowing";
import { executeTransferAction } from "./transfer";
import { WalletContextType } from "@/types/wallet";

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
        return await executeBuyAction(params, executionContext, walletContext.buyAsset);

      case "SELL":
        // Ajuste: sellAsset precisa retornar boolean
        const sellAssetWrapper = (symbol: string, amount: number, price: number): boolean => {
          try {
            walletContext.sellAsset(symbol, amount, price);
            return true;
          } catch (error) {
            console.error("Error in sellAsset wrapper:", error);
            return false;
          }
        };
        return await executeSellAction(params, executionContext, sellAssetWrapper);

      case "SWAP":
        // SWAP já usava o wrapper corretamente
        const swapSellAssetWrapper = (symbol: string, amount: number, price: number): boolean => {
          try {
            walletContext.sellAsset(symbol, amount, price);
            return true;
          } catch (error) {
            console.error("Error in sellAsset wrapper:", error);
            return false;
          }
        };
        return await executeSwapAction(
          params,
          executionContext,
          swapSellAssetWrapper,
          walletContext.buyAsset
        );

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
