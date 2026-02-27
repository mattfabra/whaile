import React from 'react';
import { TransactionConfirmationDialog } from './TransactionConfirmationDialog';
import { BorrowingConfirmationDialog } from './BorrowingConfirmationDialog';
import { CryptoInsuranceDialog } from '@/components/insurance/dialogs/CryptoInsuranceDialog';
import { P2PInsuranceDialog } from '@/components/insurance/dialogs/P2PInsuranceDialog';
import type { AlfredIntent } from '@/types/alfredIntents';

interface IntentConfirmationRouterProps {
  /** Generic transaction confirmation (swap, staking, lending) */
  pendingConfirmation: any | null;
  onClearConfirmation: () => void;
  /** Borrowing-specific dialog */
  borrowingIntent: any | null;
  showBorrowingDialog: boolean;
  onCloseBorrowing: () => void;
  /** Blockchain insurance dialog */
  blockchainInsurance: any | null;
  showBlockchainInsurance: boolean;
  onCloseBlockchainInsurance: () => void;
  /** P2P insurance dialog */
  p2pInsurance: any | null;
  showP2PInsurance: boolean;
  onCloseP2PInsurance: () => void;
}

/**
 * IntentConfirmationRouter — centralizes all confirmation dialog rendering.
 * Receives pending intent state and renders the appropriate dialog.
 */
export const IntentConfirmationRouter: React.FC<IntentConfirmationRouterProps> = ({
  pendingConfirmation,
  onClearConfirmation,
  borrowingIntent,
  showBorrowingDialog,
  onCloseBorrowing,
  blockchainInsurance,
  showBlockchainInsurance,
  onCloseBlockchainInsurance,
  p2pInsurance,
  showP2PInsurance,
  onCloseP2PInsurance,
}) => {
  return (
    <>
      {/* Transaction Confirmation Dialog — swap, staking, lending */}
      {pendingConfirmation &&
        pendingConfirmation.action !== 'borrowing' &&
        pendingConfirmation.action !== 'insurance' &&
        !showBorrowingDialog && (
          <TransactionConfirmationDialog
            confirmation={pendingConfirmation}
            onClose={onClearConfirmation}
          />
        )}

      {/* Borrowing Confirmation Dialog */}
      {showBorrowingDialog && borrowingIntent && (
        <BorrowingConfirmationDialog
          borrowAsset={borrowingIntent.borrowAsset}
          borrowAmount={borrowingIntent.borrowAmount || borrowingIntent.amount}
          collateralAsset={borrowingIntent.collateralAsset}
          collateralAmount={borrowingIntent.collateralAmount}
          originalUsdAmount={borrowingIntent.originalUsdAmount}
          isOpen={showBorrowingDialog}
          onClose={onCloseBorrowing}
        />
      )}

      {/* Blockchain Insurance Dialog */}
      {showBlockchainInsurance && (
        <CryptoInsuranceDialog
          token={blockchainInsurance?.token || 'USDT'}
          open={showBlockchainInsurance}
          onClose={onCloseBlockchainInsurance}
          initialData={blockchainInsurance}
        />
      )}

      {/* P2P Insurance Dialog */}
      {showP2PInsurance && (
        <P2PInsuranceDialog
          open={showP2PInsurance}
          onClose={onCloseP2PInsurance}
          initialData={p2pInsurance}
        />
      )}
    </>
  );
};
