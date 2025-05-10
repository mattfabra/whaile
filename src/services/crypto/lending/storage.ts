
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { LENDING_POSITIONS_KEY, BORROWING_POSITIONS_KEY } from "./constants";

// Save lending positions to local storage
export const saveLendingPositions = (positions: LendingPosition[]): void => {
  localStorage.setItem(LENDING_POSITIONS_KEY, JSON.stringify(positions));
};

// Load lending positions from local storage
export const loadLendingPositions = (): LendingPosition[] => {
  const positions = localStorage.getItem(LENDING_POSITIONS_KEY);
  return positions ? JSON.parse(positions) : [];
};

// Save borrowing positions to local storage
export const saveBorrowingPositions = (positions: BorrowingPosition[]): void => {
  localStorage.setItem(BORROWING_POSITIONS_KEY, JSON.stringify(positions));
};

// Load borrowing positions from local storage
export const loadBorrowingPositions = (): BorrowingPosition[] => {
  const positions = localStorage.getItem(BORROWING_POSITIONS_KEY);
  return positions ? JSON.parse(positions) : [];
};
