
import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

// Fallback exchange rates (used only if API fails)
const fallbackExchangeRates: Record<string, number> = {
  BTC: 50000,
  ETH: 3000,
  SOL: 120,
  DOT: 30,
  AVAX: 80,
  ADA: 2,
  MATIC: 1.5,
  LINK: 25,
  UNI: 20,
  ATOM: 15
};

export const useCryptoPurchase = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { buyAsset } = useWallet();
  const { prices, isLoading: pricesLoading, getPriceBySymbol } = useCryptoPrices();
  const [searchParams] = useSearchParams();
  
  const [amount, setAmount] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [purchasedAmount, setPurchasedAmount] = useState("");
  
  const fromTrends = searchParams.get('from') === 'trends';
  const safeSymbol = symbol ? symbol.toUpperCase() : "BTC";
  
  // Get current price from dynamic prices or fallback
  const getCurrentPrice = () => {
    const priceData = getPriceBySymbol(safeSymbol);
    if (priceData && priceData.price > 0) {
      console.log(`💰 [PRICE] Using dynamic price for ${safeSymbol}: $${priceData.price}`);
      return priceData.price;
    }
    
    const fallbackPrice = fallbackExchangeRates[safeSymbol] || 1;
    console.log(`💰 [PRICE] Using fallback price for ${safeSymbol}: $${fallbackPrice}`);
    return fallbackPrice;
  };
  
  const rate = getCurrentPrice();
  
  // Check if the symbol is valid
  useEffect(() => {
    if (symbol && !fallbackExchangeRates[symbol.toUpperCase()] && !getPriceBySymbol(symbol.toUpperCase())) {
      toast({
        title: "Criptomoeda não encontrada",
        description: "A criptomoeda solicitada não está disponível para compra",
        variant: "destructive",
      });
      navigate("/");
    }
  }, [symbol, navigate, toast, getPriceBySymbol]);
  
  const calculateCrypto = () => {
    if (!amount || isNaN(Number(amount))) return "0";
    return (Number(amount) / rate).toFixed(8);
  };
  
  const handleBuy = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, insira um valor válido para a compra",
        variant: "destructive",
      });
      return;
    }
    
    setShowConfirmation(true);
  };
  
  const confirmPurchase = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setShowConfirmation(false);
    
    // Store the purchased amount BEFORE clearing the form
    const cryptoAmount = calculateCrypto();
    setPurchasedAmount(cryptoAmount);
    
    console.log(`🛒 [PURCHASE] Storing purchased amount: ${cryptoAmount} ${safeSymbol}`);
    
    // Simulate processing with reduced delay
    setTimeout(() => {
      const currentPrice = getCurrentPrice();
      const cryptoAmountNumber = Number(cryptoAmount);
      const totalUsdAmount = Number(amount);
      
      console.log(`🛒 [PURCHASE] Attempting to buy with dynamic pricing:`, {
        symbol: safeSymbol,
        cryptoAmount: cryptoAmountNumber,
        totalUsdAmount,
        currentPrice,
        priceSource: getPriceBySymbol(safeSymbol) ? 'dynamic' : 'fallback',
        calculation: `${totalUsdAmount} USD ÷ ${currentPrice} USD/token = ${cryptoAmountNumber} tokens`
      });
      
      try {
        buyAsset(safeSymbol, safeSymbol, cryptoAmountNumber, currentPrice);
        
        setShowSuccess(true);
        setAmount(""); // Clear form AFTER storing purchased amount
        
        console.log(`✅ [PURCHASE] Buy operation completed successfully with price $${currentPrice}`);
        console.log(`✅ [PURCHASE] Purchased amount stored: ${cryptoAmount} ${safeSymbol}`);
      } catch (error) {
        console.error(`❌ [PURCHASE] Buy operation failed:`, error);
        toast({
          title: "Erro na compra",
          description: "Não foi possível completar a compra. Verifique seu saldo.",
          variant: "destructive",
        });
      }
    }, 500); // Reduced from 1500ms to 500ms
  };
  
  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const urlParams = new URLSearchParams(window.location.search);
    const fromSource = urlParams.get('from');
    
    // Handle navigation based on source
    if (fromSource === 'cryptomarket') {
      navigate('/?openCryptoMarket=true');
    } else if (fromTrends) {
      navigate("/?openTrends=true");
    } else {
      navigate(-1);
    }
  };
  
  const completeTransaction = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setShowSuccess(false);
    navigate("/");
    
    toast({
      title: "Compra concluída",
      description: `Você comprou ${purchasedAmount} ${safeSymbol} com sucesso!`,
    });
  };
  
  const handleCancelConfirmation = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowConfirmation(false);
  };

  return {
    safeSymbol,
    amount,
    setAmount,
    paymentMethod,
    setPaymentMethod,
    showConfirmation,
    setShowConfirmation,
    showSuccess,
    setShowSuccess,
    fromTrends,
    pricesLoading,
    rate,
    purchasedAmount,
    calculateCrypto,
    handleBuy,
    confirmPurchase,
    handleBack,
    completeTransaction,
    handleCancelConfirmation,
    getPriceBySymbol
  };
};
