
import { LendingPosition, BorrowingPosition } from "@/types/wallet";

// Keys for localStorage
const LENDING_POSITIONS_STORAGE_KEY = 'whale_lending_positions';
const BORROWING_POSITIONS_STORAGE_KEY = 'whale_borrowing_positions';

// Load lending positions from localStorage
export const loadLendingPositions = (): LendingPosition[] => {
  try {
    const storedPositions = localStorage.getItem(LENDING_POSITIONS_STORAGE_KEY);
    if (storedPositions) {
      return JSON.parse(storedPositions);
    }
  } catch (error) {
    console.error("Error loading lending positions:", error);
  }
  return [];
};

// Save lending positions to localStorage
export const saveLendingPositions = (positions: LendingPosition[]): void => {
  try {
    localStorage.setItem(LENDING_POSITIONS_STORAGE_KEY, JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving lending positions:", error);
  }
};

// Load borrowing positions from localStorage
export const loadBorrowingPositions = (): BorrowingPosition[] => {
  try {
    const storedPositions = localStorage.getItem(BORROWING_POSITIONS_STORAGE_KEY);
    if (storedPositions) {
      return JSON.parse(storedPositions);
    }
  } catch (error) {
    console.error("Error loading borrowing positions:", error);
  }
  return [];
};

// Save borrowing positions to localStorage
export const saveBorrowingPositions = (positions: BorrowingPosition[]): void => {
  try {
    localStorage.setItem(BORROWING_POSITIONS_STORAGE_KEY, JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving borrowing positions:", error);
  }
};
