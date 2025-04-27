
import { CryptoPrice } from '../types';

// Check if there's a significant change between old and new prices
export const hasSignificantChange = (
  oldPrices: CryptoPrice[], 
  newPrices: CryptoPrice[], 
  threshold: number
): boolean => {
  for (const newPrice of newPrices) {
    const oldPrice = oldPrices.find(p => p.symbol === newPrice.symbol);
    if (!oldPrice) continue;
    
    const percentChange = Math.abs((newPrice.price - oldPrice.price) / oldPrice.price * 100);
    if (percentChange >= threshold) {
      console.log(`Significant price change detected for ${newPrice.symbol}: ${percentChange.toFixed(2)}%`);
      return true;
    }
  }
  return false;
};
