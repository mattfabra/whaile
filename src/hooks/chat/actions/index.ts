
import { ActionExecutionContext, ActionExecutionResult } from "./types";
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
      case "SELL":
      case "SWAP":
        return {
          success: false,
          message: "Funcionalidade de trading temporariamente indisponível.",
        };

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
