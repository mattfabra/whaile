
import { useState } from "react";
import { BorrowingPosition, Asset } from "@/types/wallet";
import { initialBorrowingPositions } from "../initialState";
import { useBorrowingOperationsService } from "./borrowing/borrowingOperationsService";
import { useRepaymentOperationsService } from "./borrowing/repaymentOperationsService";

export const useBorrowingOperations = (balance: number, assets: Asset[]) => {
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>(initialBorrowingPositions);
  
  const { createBorrowingPosition: createBorrowingPositionService } = useBorrowingOperationsService();
  const { repayBorrowing: repayBorrowingService } = useRepaymentOperationsService();

  const createBorrowingPosition = async (
    asset: string, 
    amount: number, 
    apr: number,
    collateralAsset: string,
    collateralAmount: number,
    assets: any[]
  ): Promise<boolean> => {
    return createBorrowingPositionService(
      asset, 
      amount, 
      apr, 
      collateralAsset, 
      collateralAmount, 
      assets,
      setBorrowingPositions
    );
  };
  
  const repayBorrowing = async (id: string, amount: number): Promise<boolean> => {
    return repayBorrowingService(id, amount, borrowingPositions, setBorrowingPositions, balance, assets);
  };

  return {
    borrowingPositions,
    setBorrowingPositions,
    createBorrowingPosition,
    repayBorrowing
  };
};
