
import { useEffect } from 'react';
import { Asset, StakingPosition } from "@/types/wallet";
import { saveAssets, saveBalance, saveLendingPositions, saveBorrowingPositions, saveStakingPositions } from "@/services/crypto/portfolioService";

const DUST_THRESHOLD = 0.00001;

export const useWalletPersistence = (
  assets: Asset[],
  balance: number,
  initialized: boolean,
  lendingPositions: any[],
  borrowingPositions: any[],
  stakingPositions: StakingPosition[] = []
) => {
  // Save assets and balance to localStorage whenever they change
  useEffect(() => {
    if (initialized) {
      // Only save assets with non-zero balances that exceed dust threshold
      const filteredAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
      console.log("Saving filtered assets to localStorage:", filteredAssets);
      saveAssets(filteredAssets);
    }
  }, [assets, initialized]);
  
  useEffect(() => {
    if (initialized) {
      saveBalance(balance);
    }
  }, [balance, initialized]);
  
  // Save staking positions to localStorage whenever they change
  useEffect(() => {
    if (stakingPositions && stakingPositions.length > 0) {
      console.log("Saving staking positions to localStorage:", stakingPositions);
      saveStakingPositions(stakingPositions);
    }
  }, [stakingPositions]);
  
  // Save lending and borrowing positions to localStorage whenever they change
  useEffect(() => {
    saveLendingPositions(lendingPositions);
  }, [lendingPositions]);
  
  useEffect(() => {
    saveBorrowingPositions(borrowingPositions);
  }, [borrowingPositions]);
};
