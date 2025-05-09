
import { LendingPosition, BorrowingPosition } from '@/types/wallet';

export const getLendingRates = () => {
  return {
    lending: {
      BTC: 3.5,
      ETH: 4.2,
      USDC: 8.1,
      DAI: 8.4,
      SOL: 5.7,
      AVAX: 6.9
    },
    borrowing: {
      BTC: 5.5,
      ETH: 6.2,
      USDC: 10.1,
      DAI: 10.4,
      SOL: 7.7,
      AVAX: 8.9
    }
  };
};

export const saveLendingPositions = (positions: LendingPosition[]) => {
  try {
    localStorage.setItem('lending_positions', JSON.stringify(positions));
  } catch (error) {
    console.error('Error saving lending positions:', error);
  }
};

export const loadLendingPositions = (): LendingPosition[] => {
  try {
    const storedPositions = localStorage.getItem('lending_positions');
    if (storedPositions) {
      return JSON.parse(storedPositions);
    }
  } catch (error) {
    console.error('Error loading lending positions:', error);
  }
  return [];
};

export const saveBorrowingPositions = (positions: BorrowingPosition[]) => {
  try {
    localStorage.setItem('borrowing_positions', JSON.stringify(positions));
  } catch (error) {
    console.error('Error saving borrowing positions:', error);
  }
};

export const loadBorrowingPositions = (): BorrowingPosition[] => {
  try {
    const storedPositions = localStorage.getItem('borrowing_positions');
    if (storedPositions) {
      return JSON.parse(storedPositions);
    }
  } catch (error) {
    console.error('Error loading borrowing positions:', error);
  }
  return [];
};
