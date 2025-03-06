
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";

interface Asset {
  symbol: string;
  name: string;
  amount: number;
  value: number;
}

interface StakingPosition {
  id: string;
  asset: string;
  amount: number;
  apy: number;
  startDate: string;
  endDate?: string;
  rewards: number;
}

interface LendingPosition {
  id: string;
  asset: string;
  amount: number;
  apy: number;
  startDate: string;
  endDate?: string;
  interest: number;
}

interface BorrowingPosition {
  id: string;
  asset: string;
  amount: number;
  apr: number;
  startDate: string;
  endDate?: string;
  interest: number;
  collateral: {
    asset: string;
    amount: number;
    value: number;
  };
}

interface WalletContextType {
  balance: number;
  assets: Asset[];
  stakingPositions: StakingPosition[];
  lendingPositions: LendingPosition[];
  borrowingPositions: BorrowingPosition[];
  addFunds: (amount: number) => void;
  buyAsset: (symbol: string, name: string, amount: number, price: number) => void;
  sellAsset: (symbol: string, amount: number, price: number) => void;
  createStakingPosition: (asset: string, amount: number, apy: number) => void;
  createLendingPosition: (asset: string, amount: number, apy: number) => void;
  createBorrowingPosition: (asset: string, amount: number, apr: number, collateralAsset: string, collateralAmount: number) => void;
  withdrawStaking: (id: string, amount: number) => void;
  withdrawLending: (id: string, amount: number) => void;
  repayBorrowing: (id: string, amount: number) => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [balance, setBalance] = useState(10000); // Start with $10k balance
  const [assets, setAssets] = useState<Asset[]>([
    { symbol: 'BTC', name: 'Bitcoin', amount: 0.05, value: 2100 },
    { symbol: 'ETH', name: 'Ethereum', amount: 1.2, value: 3360 },
    { symbol: 'SOL', name: 'Solana', amount: 15, value: 1470 },
  ]);
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>([
    { 
      id: '1', 
      asset: 'ETH', 
      amount: 0.5, 
      apy: 4.2, 
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), 
      rewards: 0.002
    }
  ]);
  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>([
    { 
      id: '1', 
      asset: 'USDT', 
      amount: 1000, 
      apy: 8.5, 
      startDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(), 
      interest: 10.5
    }
  ]);
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>([
    { 
      id: '1', 
      asset: 'USDT', 
      amount: 500, 
      apr: 12.5, 
      startDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), 
      interest: 2.5,
      collateral: {
        asset: 'ETH',
        amount: 0.2,
        value: 560
      }
    }
  ]);
  const { toast } = useToast();

  const addFunds = (amount: number) => {
    setBalance(prev => prev + amount);
    toast({
      title: "Fundos Adicionados",
      description: `$${amount.toLocaleString()} foram adicionados à sua carteira`,
    });
  };

  const buyAsset = (symbol: string, name: string, amount: number, price: number) => {
    const totalCost = amount * price;
    
    if (totalCost > balance) {
      toast({
        title: "Saldo Insuficiente",
        description: "Você não tem saldo suficiente para esta compra",
        variant: "destructive",
      });
      return;
    }
    
    const existingAssetIndex = assets.findIndex(a => a.symbol === symbol);
    
    if (existingAssetIndex >= 0) {
      const newAssets = [...assets];
      newAssets[existingAssetIndex].amount += amount;
      newAssets[existingAssetIndex].value += totalCost;
      setAssets(newAssets);
    } else {
      setAssets([...assets, { symbol, name, amount, value: totalCost }]);
    }
    
    setBalance(prev => prev - totalCost);
    
    toast({
      title: "Compra Realizada",
      description: `Comprado ${amount} ${symbol} por $${totalCost.toLocaleString()}`,
    });
  };

  const sellAsset = (symbol: string, amount: number, price: number) => {
    const assetIndex = assets.findIndex(a => a.symbol === symbol);
    
    if (assetIndex < 0) {
      toast({
        title: "Ativo não encontrado",
        description: `Você não possui ${symbol} em sua carteira`,
        variant: "destructive",
      });
      return;
    }
    
    const asset = assets[assetIndex];
    
    if (asset.amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você possui apenas ${asset.amount} ${symbol}`,
        variant: "destructive",
      });
      return;
    }
    
    const totalValue = amount * price;
    const newAssets = [...assets];
    
    if (asset.amount === amount) {
      newAssets.splice(assetIndex, 1);
    } else {
      const valuePerUnit = asset.value / asset.amount;
      newAssets[assetIndex].amount -= amount;
      newAssets[assetIndex].value -= amount * valuePerUnit;
    }
    
    setAssets(newAssets);
    setBalance(prev => prev + totalValue);
    
    toast({
      title: "Venda Realizada",
      description: `Vendido ${amount} ${symbol} por $${totalValue.toLocaleString()}`,
    });
  };

  const createStakingPosition = (asset: string, amount: number, apy: number) => {
    const assetIndex = assets.findIndex(a => a.symbol === asset);
    
    if (assetIndex < 0 || assets[assetIndex].amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você não possui ${amount} ${asset} para staking`,
        variant: "destructive",
      });
      return;
    }
    
    // Reduce asset amount
    const newAssets = [...assets];
    newAssets[assetIndex].amount -= amount;
    setAssets(newAssets);
    
    // Create staking position
    const newPosition: StakingPosition = {
      id: Date.now().toString(),
      asset,
      amount,
      apy,
      startDate: new Date().toISOString(),
      rewards: 0
    };
    
    setStakingPositions(prev => [...prev, newPosition]);
    
    toast({
      title: "Staking Iniciado",
      description: `${amount} ${asset} colocados em staking a ${apy}% APY`,
    });
  };

  const createLendingPosition = (asset: string, amount: number, apy: number) => {
    const assetIndex = assets.findIndex(a => a.symbol === asset);
    
    if (assetIndex < 0 || assets[assetIndex].amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você não possui ${amount} ${asset} para emprestar`,
        variant: "destructive",
      });
      return;
    }
    
    // Reduce asset amount
    const newAssets = [...assets];
    newAssets[assetIndex].amount -= amount;
    setAssets(newAssets);
    
    // Create lending position
    const newPosition: LendingPosition = {
      id: Date.now().toString(),
      asset,
      amount,
      apy,
      startDate: new Date().toISOString(),
      interest: 0
    };
    
    setLendingPositions(prev => [...prev, newPosition]);
    
    toast({
      title: "Empréstimo Iniciado",
      description: `${amount} ${asset} emprestados a ${apy}% APY`,
    });
  };

  const createBorrowingPosition = (asset: string, amount: number, apr: number, collateralAsset: string, collateralAmount: number) => {
    const collateralIndex = assets.findIndex(a => a.symbol === collateralAsset);
    
    if (collateralIndex < 0 || assets[collateralIndex].amount < collateralAmount) {
      toast({
        title: "Colateral Insuficiente",
        description: `Você não possui ${collateralAmount} ${collateralAsset} para usar como colateral`,
        variant: "destructive",
      });
      return;
    }
    
    // Reduce collateral asset
    const newAssets = [...assets];
    newAssets[collateralIndex].amount -= collateralAmount;
    setAssets(newAssets);
    
    // Create borrowing position
    const collateralValue = collateralAmount * (assets[collateralIndex].value / assets[collateralIndex].amount);
    const newPosition: BorrowingPosition = {
      id: Date.now().toString(),
      asset,
      amount,
      apr,
      startDate: new Date().toISOString(),
      interest: 0,
      collateral: {
        asset: collateralAsset,
        amount: collateralAmount,
        value: collateralValue
      }
    };
    
    setBorrowingPositions(prev => [...prev, newPosition]);
    
    // Add borrowed asset to wallet
    const existingBorrowedAssetIndex = newAssets.findIndex(a => a.symbol === asset);
    if (existingBorrowedAssetIndex >= 0) {
      newAssets[existingBorrowedAssetIndex].amount += amount;
    } else {
      newAssets.push({
        symbol: asset,
        name: asset, // simplified
        amount,
        value: amount // simplified, assuming stablecoins
      });
    }
    setAssets(newAssets);
    
    toast({
      title: "Empréstimo Obtido",
      description: `Obteve ${amount} ${asset} usando ${collateralAmount} ${collateralAsset} como colateral`,
    });
  };

  const withdrawStaking = (id: string, amount: number) => {
    const positionIndex = stakingPositions.findIndex(p => p.id === id);
    
    if (positionIndex < 0) {
      toast({
        title: "Posição não encontrada",
        description: "Esta posição de staking não existe",
        variant: "destructive",
      });
      return;
    }
    
    const position = stakingPositions[positionIndex];
    
    if (position.amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você tem apenas ${position.amount} ${position.asset} em staking nesta posição`,
        variant: "destructive",
      });
      return;
    }
    
    // Add asset back to wallet
    const assetIndex = assets.findIndex(a => a.symbol === position.asset);
    const newAssets = [...assets];
    
    if (assetIndex >= 0) {
      newAssets[assetIndex].amount += amount;
    } else {
      newAssets.push({
        symbol: position.asset,
        name: position.asset, // simplified
        amount,
        value: amount * 100 // simplified
      });
    }
    
    setAssets(newAssets);
    
    // Update or remove staking position
    const newPositions = [...stakingPositions];
    
    if (position.amount === amount) {
      // Withdraw all and collect rewards
      newPositions.splice(positionIndex, 1);
      
      // Add rewards to wallet
      if (position.rewards > 0) {
        const rewardAssetIndex = newAssets.findIndex(a => a.symbol === position.asset);
        if (rewardAssetIndex >= 0) {
          newAssets[rewardAssetIndex].amount += position.rewards;
        }
      }
    } else {
      // Partial withdrawal
      newPositions[positionIndex].amount -= amount;
    }
    
    setStakingPositions(newPositions);
    setAssets(newAssets);
    
    toast({
      title: "Staking Retirado",
      description: `${amount} ${position.asset} retirados do staking`,
    });
  };

  const withdrawLending = (id: string, amount: number) => {
    const positionIndex = lendingPositions.findIndex(p => p.id === id);
    
    if (positionIndex < 0) {
      toast({
        title: "Posição não encontrada",
        description: "Esta posição de empréstimo não existe",
        variant: "destructive",
      });
      return;
    }
    
    const position = lendingPositions[positionIndex];
    
    if (position.amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você tem apenas ${position.amount} ${position.asset} emprestados nesta posição`,
        variant: "destructive",
      });
      return;
    }
    
    // Add asset back to wallet
    const assetIndex = assets.findIndex(a => a.symbol === position.asset);
    const newAssets = [...assets];
    
    if (assetIndex >= 0) {
      newAssets[assetIndex].amount += amount;
    } else {
      newAssets.push({
        symbol: position.asset,
        name: position.asset, // simplified
        amount,
        value: amount // simplified for stablecoins
      });
    }
    
    setAssets(newAssets);
    
    // Update or remove lending position
    const newPositions = [...lendingPositions];
    
    if (position.amount === amount) {
      // Withdraw all and collect interest
      newPositions.splice(positionIndex, 1);
      
      // Add interest to wallet
      if (position.interest > 0) {
        const interestAssetIndex = newAssets.findIndex(a => a.symbol === position.asset);
        if (interestAssetIndex >= 0) {
          newAssets[interestAssetIndex].amount += position.interest;
        }
      }
    } else {
      // Partial withdrawal
      newPositions[positionIndex].amount -= amount;
    }
    
    setLendingPositions(newPositions);
    setAssets(newAssets);
    
    toast({
      title: "Empréstimo Retirado",
      description: `${amount} ${position.asset} retirados do empréstimo`,
    });
  };

  const repayBorrowing = (id: string, amount: number) => {
    const positionIndex = borrowingPositions.findIndex(p => p.id === id);
    
    if (positionIndex < 0) {
      toast({
        title: "Posição não encontrada",
        description: "Esta posição de empréstimo não existe",
        variant: "destructive",
      });
      return;
    }
    
    const position = borrowingPositions[positionIndex];
    
    // Check if user has enough of the asset to repay
    const assetIndex = assets.findIndex(a => a.symbol === position.asset);
    
    if (assetIndex < 0 || assets[assetIndex].amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você não possui ${amount} ${position.asset} para pagar o empréstimo`,
        variant: "destructive",
      });
      return;
    }
    
    if (position.amount < amount) {
      toast({
        title: "Valor Excessivo",
        description: `Você deve apenas ${position.amount} ${position.asset} neste empréstimo`,
        variant: "destructive",
      });
      return;
    }
    
    // Reduce asset amount
    const newAssets = [...assets];
    newAssets[assetIndex].amount -= amount;
    
    if (newAssets[assetIndex].amount === 0) {
      newAssets.splice(assetIndex, 1);
    }
    
    setAssets(newAssets);
    
    // Update or remove borrowing position
    const newPositions = [...borrowingPositions];
    
    if (position.amount === amount) {
      // Repay all and get collateral back
      newPositions.splice(positionIndex, 1);
      
      // Return collateral to wallet
      const collateralAssetIndex = newAssets.findIndex(a => a.symbol === position.collateral.asset);
      
      if (collateralAssetIndex >= 0) {
        newAssets[collateralAssetIndex].amount += position.collateral.amount;
      } else {
        newAssets.push({
          symbol: position.collateral.asset,
          name: position.collateral.asset, // simplified
          amount: position.collateral.amount,
          value: position.collateral.value
        });
      }
    } else {
      // Partial repayment
      newPositions[positionIndex].amount -= amount;
      
      // For simplicity, we don't return partial collateral here
    }
    
    setBorrowingPositions(newPositions);
    setAssets(newAssets);
    
    toast({
      title: "Empréstimo Pago",
      description: `${amount} ${position.asset} pagos do empréstimo`,
    });
  };

  // Simulate interests and rewards accrual
  useEffect(() => {
    const interval = setInterval(() => {
      // Staking rewards
      setStakingPositions(positions => 
        positions.map(position => {
          const daysSinceStart = (Date.now() - new Date(position.startDate).getTime()) / (1000 * 60 * 60 * 24);
          const dailyRewardRate = position.apy / 365 / 100;
          const newRewards = position.amount * dailyRewardRate * daysSinceStart - position.rewards;
          
          return {
            ...position,
            rewards: position.rewards + newRewards
          };
        })
      );
      
      // Lending interest
      setLendingPositions(positions => 
        positions.map(position => {
          const daysSinceStart = (Date.now() - new Date(position.startDate).getTime()) / (1000 * 60 * 60 * 24);
          const dailyInterestRate = position.apy / 365 / 100;
          const newInterest = position.amount * dailyInterestRate * daysSinceStart - position.interest;
          
          return {
            ...position,
            interest: position.interest + newInterest
          };
        })
      );
      
      // Borrowing interest
      setBorrowingPositions(positions => 
        positions.map(position => {
          const daysSinceStart = (Date.now() - new Date(position.startDate).getTime()) / (1000 * 60 * 60 * 24);
          const dailyInterestRate = position.apr / 365 / 100;
          const newInterest = position.amount * dailyInterestRate * daysSinceStart - position.interest;
          
          return {
            ...position,
            interest: position.interest + newInterest
          };
        })
      );
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, []);

  return (
    <WalletContext.Provider
      value={{
        balance,
        assets,
        stakingPositions,
        lendingPositions,
        borrowingPositions,
        addFunds,
        buyAsset,
        sellAsset,
        createStakingPosition,
        createLendingPosition,
        createBorrowingPosition,
        withdrawStaking,
        withdrawLending,
        repayBorrowing
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};
