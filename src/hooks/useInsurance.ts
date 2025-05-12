
import { useState } from 'react';
import { useLending } from './useLending';
import { useBorrowing } from './useBorrowing';
import { useInsurancePools } from './useInsurancePools';
import { useBlockchainInsurance } from './insurance/useBlockchainInsurance';
import { useP2PInsurance } from './insurance/useP2PInsurance';
import { useFullCoverage } from './insurance/useFullCoverage';
import { useInsurancePositions } from './insurance/useInsurancePositions';
import { useTotals } from './insurance/useTotals';
import { UseInsuranceHook, InsurancePosition } from './insurance/types/insuranceTypes';

export type { InsurancePosition } from './insurance/types/insuranceTypes';

export function useInsurance(): UseInsuranceHook {
  // Use all our modular hooks
  const lending = useLending();
  const borrowing = useBorrowing();
  const insurancePools = useInsurancePools();
  const blockchainInsurance = useBlockchainInsurance();
  const p2pInsurance = useP2PInsurance();
  const fullCoverage = useFullCoverage();
  const { insurancePositions, addInsurancePosition, removeInsurancePosition, renewInsurancePosition, loading: positionsLoading } = useInsurancePositions();
  const totals = useTotals();
  
  // Handle creating blockchain insurance
  const createBlockchainInsurance = async (amount: number, coverageType: string) => {
    const position = await blockchainInsurance.createBlockchainInsurance(amount, coverageType);
    if (position) {
      addInsurancePosition(position);
    }
    return position;
  };
  
  // Handle joining P2P insurance pool
  const joinP2PInsurancePool = async (amount: number, asset: string) => {
    const position = await p2pInsurance.joinP2PInsurancePool(amount, asset);
    if (position) {
      addInsurancePosition(position);
    }
    return position;
  };
  
  // Handle creating full coverage pack
  const createFullCoveragePack = async (amount: number) => {
    const position = await fullCoverage.createFullCoveragePack(amount);
    if (position) {
      addInsurancePosition(position);
    }
    return position;
  };
  
  // Handle withdrawing from P2P pool
  const withdrawFromP2PPool = async (positionId: string) => {
    const success = await p2pInsurance.withdrawFromP2PPool(positionId);
    if (success) {
      removeInsurancePosition(positionId);
    }
    return success;
  };
  
  // Combine loading states
  const loading = 
    lending.loading || 
    borrowing.loading || 
    insurancePools.loading || 
    blockchainInsurance.loading || 
    p2pInsurance.loading || 
    fullCoverage.loading || 
    positionsLoading;
  
  return {
    // Lending properties and methods
    lendingPositions: lending.lendingPositions,
    createLendingPosition: lending.createLendingPosition,
    withdrawLending: lending.withdrawLending,
    
    // Borrowing properties and methods
    borrowingPositions: borrowing.borrowingPositions,
    createBorrowingPosition: borrowing.createBorrowingPosition,
    repayBorrowing: borrowing.repayBorrowing,
    
    // Insurance properties and methods
    insurancePools: insurancePools.contributions,
    insurancePositions,
    
    // Insurance operations
    createBlockchainInsurance,
    joinP2PInsurancePool,
    createFullCoveragePack,
    renewInsurancePosition,
    withdrawFromP2PPool,
    
    // Shared properties
    loading,
    totals
  };
}
