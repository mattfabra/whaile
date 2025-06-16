
import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { 
  calculateRequiredCollateral,
  FIXED_LTV_RATIO
} from "@/services/crypto/ltvService";
import { 
  getTokenAPR, 
  calculateProjectedCost 
} from "@/services/crypto/lending/lendingService";

export const useBorrowingForm = (token: string) => {
  const [amount, setAmount] = useState("");
  const [invalidAmount, setInvalidAmount] = useState(false);
  const [collateralAsset, setCollateralAsset] = useState("");
  const [collateralAmount, setCollateralAmount] = useState("");
  const [invalidCollateral, setInvalidCollateral] = useState(false);
  const [minRequiredCollateral, setMinRequiredCollateral] = useState(0);
  const [projectedCost, setProjectedCost] = useState(0);
  const [loading, setLoading] = useState(false);
  
  const { assets } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Get APR for the token
  const apr = getTokenAPR(token);
  
  // Filter out the currently selected token from collateral options
  const collateralOptions = assets.filter(asset => 
    asset.symbol !== token && asset.amount > 0
  );
  
  // Set default collateral asset if available
  useEffect(() => {
    if (collateralOptions.length > 0 && !collateralAsset) {
      setCollateralAsset(collateralOptions[0].symbol);
    }
  }, [collateralOptions, collateralAsset]);
  
  // Find user's selected collateral asset
  const selectedCollateralAsset = assets.find(asset => asset.symbol === collateralAsset);
  const maxCollateral = selectedCollateralAsset?.amount || 0;
  
  // Calculate projected cost whenever amount changes
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    if (numAmount > 0) {
      const cost = calculateProjectedCost(numAmount, apr);
      setProjectedCost(cost);
    } else {
      setProjectedCost(0);
    }
  }, [amount, apr]);
  
  // Calculate minimum required collateral based on 45% LTV ratio
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    
    if (numAmount > 0 && collateralAsset && prices.length > 0) {
      const requiredCollateral = calculateRequiredCollateral(
        token,
        numAmount,
        collateralAsset,
        prices
      );
      
      setMinRequiredCollateral(requiredCollateral);
      
      // Update validation if collateral amount has been entered
      if (collateralAmount) {
        const numCollateral = parseFloat(collateralAmount);
        setInvalidCollateral(numCollateral < requiredCollateral || numCollateral > maxCollateral);
      }
    }
  }, [amount, collateralAsset, prices, token, maxCollateral, collateralAmount]);
  
  // Handle amount change
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Only allow numbers and one decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setAmount(value);
      setInvalidAmount(parseFloat(value) <= 0);
    }
  };
  
  // Handle collateral amount change
  const handleCollateralChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Only allow numbers and one decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setCollateralAmount(value);
      
      // Validate collateral amount against minimum required and max available
      const numValue = parseFloat(value) || 0;
      setInvalidCollateral(numValue < minRequiredCollateral || numValue > maxCollateral);
    }
  };
  
  // Handle min collateral button click (sets exactly the required amount)
  const handleMinCollateralClick = () => {
    if (minRequiredCollateral > 0 && minRequiredCollateral <= maxCollateral) {
      // Round up slightly to ensure we meet requirements
      const safeAmount = (minRequiredCollateral * 1.01).toFixed(6);
      setCollateralAmount(safeAmount);
      setInvalidCollateral(false);
    }
  };
  
  // Handle max collateral button click
  const handleMaxCollateralClick = () => {
    if (maxCollateral > 0) {
      setCollateralAmount(maxCollateral.toString());
      setInvalidCollateral(minRequiredCollateral > maxCollateral);
    }
  };
  
  return {
    // Form state
    amount,
    setAmount,
    invalidAmount,
    collateralAsset,
    setCollateralAsset,
    collateralAmount,
    setCollateralAmount,
    invalidCollateral,
    minRequiredCollateral,
    projectedCost,
    loading,
    setLoading,
    
    // Data
    apr,
    collateralOptions,
    maxCollateral,
    prices,
    
    // Handlers
    handleAmountChange,
    handleCollateralChange,
    handleMinCollateralClick,
    handleMaxCollateralClick
  };
};
