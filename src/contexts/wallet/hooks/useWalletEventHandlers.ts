
import { useEffect } from 'react';
import { Asset } from '@/types/wallet';

interface UseWalletEventHandlersProps {
  assets: Asset[];
  setAssets: (assets: Asset[]) => void;
}

export const useWalletEventHandlers = ({ assets, setAssets }: UseWalletEventHandlersProps) => {
  useEffect(() => {
    const handleAddFunds = (event: CustomEvent) => {
      const { asset, amount, source } = event.detail;
      console.log(`🔄 [WALLET] Processing fund change: ${amount} ${asset} (source: ${source})`);
      
      if (asset.toUpperCase() === 'USDT') {
        // Add to USDT asset directly
        const existingAssetIndex = assets.findIndex(a => a.symbol.toUpperCase() === 'USDT');
        
        if (existingAssetIndex >= 0) {
          const newAssets = [...assets];
          const currentAmount = newAssets[existingAssetIndex].amount;
          const newAmount = currentAmount + amount;
          
          console.log(`💰 [WALLET] USDT calculation: ${currentAmount} + ${amount} = ${newAmount}`);
          
          // 🔧 BUG FIX: Remove asset completely if amount becomes zero or negative
          if (newAmount <= 0.00001) {
            console.log(`🗑️ [WALLET] Removing USDT asset (amount: ${newAmount} <= 0.00001)`);
            newAssets.splice(existingAssetIndex, 1);
          } else {
            newAssets[existingAssetIndex] = {
              ...newAssets[existingAssetIndex],
              amount: newAmount,
              value: newAmount
            };
            console.log(`📈 [WALLET] USDT updated: ${currentAmount} → ${newAmount} (${amount > 0 ? '+' : ''}${amount})`);
          }
          
          setAssets(newAssets);
        } else if (amount > 0) {
          // Create new USDT asset only if amount is positive
          setAssets([...assets, {
            symbol: 'USDT',
            name: 'Tether',
            amount: amount,
            value: amount
          }]);
          console.log(`✨ [WALLET] New USDT asset created with ${amount} USDT`);
        }
      } else {
        // For other assets, handle them properly
        const existingAssetIndex = assets.findIndex(a => a.symbol.toUpperCase() === asset.toUpperCase());
        
        if (existingAssetIndex >= 0) {
          const newAssets = [...assets];
          const currentAmount = newAssets[existingAssetIndex].amount;
          const newAmount = currentAmount + amount;
          
          console.log(`💰 [WALLET] ${asset} calculation: ${currentAmount} + ${amount} = ${newAmount}`);
          
          // 🔧 BUG FIX: Remove asset completely if amount becomes zero or negative
          if (newAmount <= 0.00001) {
            console.log(`🗑️ [WALLET] Removing ${asset} asset (amount: ${newAmount} <= 0.00001)`);
            newAssets.splice(existingAssetIndex, 1);
            
            // Dispatch event to confirm asset removal
            const assetRemovedEvent = new CustomEvent('asset-removed', {
              detail: { 
                asset, 
                finalAmount: newAmount,
                source: source || 'fund-change'
              }
            });
            window.dispatchEvent(assetRemovedEvent);
          } else {
            newAssets[existingAssetIndex] = {
              ...newAssets[existingAssetIndex],
              amount: newAmount,
              value: newAmount // Simplified - in reality would use market price
            };
            console.log(`📈 [WALLET] ${asset} updated: ${currentAmount} → ${newAmount} (${amount > 0 ? '+' : ''}${amount})`);
          }
          
          setAssets(newAssets);
        } else if (amount > 0) {
          // Create new asset only if amount is positive
          setAssets([...assets, {
            symbol: asset,
            name: asset,
            amount: amount,
            value: amount // Simplified
          }]);
          console.log(`✨ [WALLET] New ${asset} asset created with ${amount} ${asset}`);
        } else {
          console.log(`⚠️ [WALLET] Attempted to create ${asset} with non-positive amount: ${amount}`);
        }
      }
      
      // Dispatch portfolio update after asset changes
      console.log(`📊 [WALLET] Dispatching portfolio update after ${asset} change`);
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { source: `wallet-${source}`, asset, amount }
      }));
    };

    // Handle specific collateral locking events
    const handleLockCollateral = (event: CustomEvent) => {
      const { asset, amount, source, timestamp } = event.detail;
      console.log(`🔒 [WALLET] Processing collateral lock: ${amount} ${asset} (source: ${source}, time: ${timestamp})`);
      
      // Find the asset and ensure it's actually removed/locked
      const existingAssetIndex = assets.findIndex(a => a.symbol.toUpperCase() === asset.toUpperCase());
      
      if (existingAssetIndex >= 0) {
        const newAssets = [...assets];
        const currentAmount = newAssets[existingAssetIndex].amount;
        
        if (currentAmount >= amount) {
          const newAmount = currentAmount - amount;
          
          // 🔧 BUG FIX: Remove asset completely if amount becomes zero after locking
          if (newAmount <= 0.00001) {
            console.log(`🗑️ [WALLET] Removing ${asset} after collateral lock (amount: ${newAmount} <= 0.00001)`);
            newAssets.splice(existingAssetIndex, 1);
          } else {
            newAssets[existingAssetIndex] = {
              ...newAssets[existingAssetIndex],
              amount: newAmount,
              value: newAmount // Simplified
            };
          }
          
          setAssets(newAssets);
          console.log(`🔒 [WALLET] Collateral LOCKED: ${asset} ${currentAmount} → ${newAmount <= 0.00001 ? 'REMOVED' : newAmount} (locked: ${amount})`);
          
          // Confirm the lock was successful
          const confirmEvent = new CustomEvent('collateral-lock-confirmed', {
            detail: { asset, amount, success: true }
          });
          window.dispatchEvent(confirmEvent);
        } else {
          console.error(`❌ [WALLET] Insufficient ${asset} for collateral lock. Available: ${currentAmount}, Required: ${amount}`);
          
          // Dispatch failure event
          const failEvent = new CustomEvent('collateral-lock-confirmed', {
            detail: { asset, amount, success: false, error: 'insufficient_balance' }
          });
          window.dispatchEvent(failEvent);
        }
      } else {
        console.error(`❌ [WALLET] Asset ${asset} not found for collateral lock`);
        
        // Dispatch failure event
        const failEvent = new CustomEvent('collateral-lock-confirmed', {
          detail: { asset, amount, success: false, error: 'asset_not_found' }
        });
        window.dispatchEvent(failEvent);
      }
    };

    window.addEventListener('add-funds-to-wallet', handleAddFunds as EventListener);
    window.addEventListener('lock-collateral', handleLockCollateral as EventListener);
    
    return () => {
      window.removeEventListener('add-funds-to-wallet', handleAddFunds as EventListener);
      window.removeEventListener('lock-collateral', handleLockCollateral as EventListener);
    };
  }, [assets, setAssets]);
};
