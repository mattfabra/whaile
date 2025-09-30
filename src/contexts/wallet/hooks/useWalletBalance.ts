
import { Asset } from '@/types/wallet';

interface UseWalletBalanceProps {
  assets: Asset[];
  setAssets: (assets: Asset[]) => void;
  balance: number;
  addFunds: (amount: number) => void;
}

export const useWalletBalance = ({ assets, setAssets, balance, addFunds }: UseWalletBalanceProps) => {
  // Calculate effective balance from USDT assets
  const calculateEffectiveBalance = (): number => {
    const usdtAsset = assets.find(asset => asset.symbol.toUpperCase() === 'USDT');
    const usdtAmount = usdtAsset ? usdtAsset.amount : 0;
    return balance + usdtAmount;
  };
  
  // Enhanced addFunds that handles both balance and USDT assets with detailed logging
  const enhancedAddFunds = (amount: number) => {
    console.log(`💰 [WALLET] Balance Update: ${amount > 0 ? '+' : ''}${amount.toFixed(2)}`);
    
    // If we have negative amount (spending), try to use USDT first
    if (amount < 0) {
      const absAmount = Math.abs(amount);
      const usdtAssetIndex = assets.findIndex(asset => asset.symbol.toUpperCase() === 'USDT');
      
      if (usdtAssetIndex >= 0) {
        const usdtAsset = assets[usdtAssetIndex];
        
        if (usdtAsset.amount >= absAmount) {
          // Deduct from USDT
          const newAssets = [...assets];
          newAssets[usdtAssetIndex] = {
            ...usdtAsset,
            amount: usdtAsset.amount - absAmount,
            value: (usdtAsset.amount - absAmount)
          };
          setAssets(newAssets);
          
          console.log(`💸 [WALLET] Deducted ${absAmount} from USDT. New USDT balance: ${newAssets[usdtAssetIndex].amount}`);
        } else {
          // Partial deduction from USDT, rest from balance
          const remainingAmount = absAmount - usdtAsset.amount;
          
          // Clear USDT
          const newAssets = [...assets];
          newAssets[usdtAssetIndex] = {
            ...usdtAsset,
            amount: 0,
            value: 0
          };
          setAssets(newAssets);
          
          // Deduct remaining from balance
          addFunds(-remainingAmount);
          
          console.log(`💸 [WALLET] Deducted all USDT (${usdtAsset.amount}) and ${remainingAmount} from balance`);
        }
      } else {
        // No USDT, use regular balance
        addFunds(amount);
      }
    } else {
      // Positive amount (adding funds), add to balance
      addFunds(amount);
    }
    
    // Dispatch balance update event for real-time UI updates
    const newEffectiveBalance = calculateEffectiveBalance();
    const event = new CustomEvent('dex-balance-updated', {
      detail: { newBalance: newEffectiveBalance, change: amount }
    });
    window.dispatchEvent(event);
  };

  const addAssetToWallet = (symbol: string, amount: number, value: number) => {
    console.log(`➕ [WALLET] Adding asset: ${amount} ${symbol}`);
    const existingAssetIndex = assets.findIndex(a => a.symbol === symbol);
    
    if (existingAssetIndex >= 0) {
      const newAssets = [...assets];
      newAssets[existingAssetIndex].amount += amount;
      newAssets[existingAssetIndex].value += value;
      setAssets(newAssets);
      console.log(`📈 [WALLET] ${symbol} increased by ${amount}`);
    } else {
      setAssets([...assets, { 
        symbol, 
        name: symbol,
        amount, 
        value 
      }]);
      console.log(`✨ [WALLET] New ${symbol} asset created`);
    }
  };

  // Deduct amount from specific asset
  const deductFromAsset = (symbol: string, amount: number): boolean => {
    console.log(`💸 [WALLET] Attempting to deduct ${amount} from ${symbol}`);
    const assetIndex = assets.findIndex(a => a.symbol.toUpperCase() === symbol.toUpperCase());
    
    if (assetIndex < 0) {
      console.error(`❌ [WALLET] Asset ${symbol} not found`);
      return false;
    }
    
    const asset = assets[assetIndex];
    if (asset.amount < amount) {
      console.error(`❌ [WALLET] Insufficient ${symbol}. Required: ${amount}, Available: ${asset.amount}`);
      return false;
    }
    
    // Deduct from asset
    const newAssets = [...assets];
    newAssets[assetIndex] = {
      ...asset,
      amount: asset.amount - amount,
      value: asset.value - amount // Assuming 1:1 for stablecoins or will be recalculated
    };
    setAssets(newAssets);
    
    console.log(`✅ [WALLET] Deducted ${amount} from ${symbol}. New balance: ${newAssets[assetIndex].amount}`);
    return true;
  };

  return {
    calculateEffectiveBalance,
    enhancedAddFunds,
    addAssetToWallet,
    deductFromAsset
  };
};
