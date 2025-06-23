import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, CreditCard, Wallet, ArrowRight, Info, Shield } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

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

const CryptoPurchase = () => {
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
  
  // Check if user came from crypto trends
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
    
    // Simulate processing
    setTimeout(() => {
      // Use current dynamic price for purchase
      const currentPrice = getCurrentPrice();
      const cryptoAmount = Number(calculateCrypto());
      const totalUsdAmount = Number(amount);
      
      console.log(`🛒 [PURCHASE] Attempting to buy with dynamic pricing:`, {
        symbol: safeSymbol,
        cryptoAmount,
        totalUsdAmount,
        currentPrice,
        priceSource: getPriceBySymbol(safeSymbol) ? 'dynamic' : 'fallback',
        calculation: `${totalUsdAmount} USD ÷ ${currentPrice} USD/token = ${cryptoAmount} tokens`
      });
      
      // FIXED: Pass correct parameters and handle the operation without checking return value
      try {
        // FIXED: Pass unit price instead of total amount as the last parameter
        buyAsset(safeSymbol, safeSymbol, cryptoAmount, currentPrice);
        
        // If we reach here, the purchase was successful
        setShowSuccess(true);
        setAmount("");
        
        console.log(`✅ [PURCHASE] Buy operation completed successfully with price $${currentPrice}`);
      } catch (error) {
        console.error(`❌ [PURCHASE] Buy operation failed:`, error);
        toast({
          title: "Erro na compra",
          description: "Não foi possível completar a compra. Verifique seu saldo.",
          variant: "destructive",
        });
      }
    }, 1500);
  };
  
  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };
  
  const completeTransaction = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setShowSuccess(false);
    navigate("/");
    
    toast({
      title: "Compra concluída",
      description: `Você comprou ${calculateCrypto()} ${safeSymbol} com sucesso!`,
    });
  };
  
  // Handle explicit cancel action
  const handleCancelConfirmation = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowConfirmation(false);
  };
  
  return (
    <div className="container mx-auto p-4 pb-20">
      <Button
        variant="ghost"
        onClick={handleBack}
        className="mb-6"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="max-w-md mx-auto">
        <Card className="p-6">
          <h1 className="text-2xl font-bold mb-6">Comprar {safeSymbol}</h1>
          
          {/* Show loading state while prices are loading */}
          {pricesLoading && (
            <div className="text-center py-4 mb-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
              <p className="text-sm text-muted-foreground">Carregando preços...</p>
            </div>
          )}
          
          {fromTrends ? (
            // Show only buy form when coming from trends
            <div className="space-y-4">
              <form onSubmit={handleBuy} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Valor (USD)</label>
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    disabled={pricesLoading}
                  />
                </div>
                
                <div className="bg-muted p-3 rounded-md">
                  <div className="flex justify-between text-sm mb-1">
                    <span>Você receberá aproximadamente:</span>
                    <span className="font-medium">{calculateCrypto()} {safeSymbol}</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Taxa de câmbio:</span>
                    <span className="flex items-center gap-1">
                      1 {safeSymbol} = ${rate.toLocaleString()}
                      {getPriceBySymbol(safeSymbol) ? (
                        <span className="text-green-600">●</span>
                      ) : (
                        <span className="text-yellow-600">●</span>
                      )}
                    </span>
                  </div>
                  {!getPriceBySymbol(safeSymbol) && (
                    <div className="text-xs text-yellow-600 mt-1">
                      Preço offline - será atualizado automaticamente
                    </div>
                  )}
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Método de pagamento</label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={paymentMethod === "card" ? "default" : "outline"}
                      className="flex items-center justify-center gap-2"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setPaymentMethod("card");
                      }}
                    >
                      <CreditCard className="h-4 w-4" />
                      Cartão
                    </Button>
                    <Button
                      type="button"
                      variant={paymentMethod === "wallet" ? "default" : "outline"}
                      className="flex items-center justify-center gap-2"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setPaymentMethod("wallet");
                      }}
                    >
                      <Wallet className="h-4 w-4" />
                      Saldo
                    </Button>
                  </div>
                </div>
                
                <div className="flex items-start gap-2 text-sm text-muted-foreground border border-border p-3 rounded-md">
                  <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <p>
                    Compras são processadas instantaneamente. Use seu saldo para transações mais rápidas ou cartão para depósitos maiores.
                  </p>
                </div>
                
                <Button type="submit" className="w-full" disabled={pricesLoading}>
                  Comprar {safeSymbol}
                </Button>
                
                <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                  <Shield className="h-3 w-3" />
                  <span>Transação segura e criptografada</span>
                </div>
              </form>
            </div>
          ) : (
            // Show tabs when coming from other sources
            <Tabs defaultValue="buy" className="mb-6">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="buy">Comprar</TabsTrigger>
                <TabsTrigger value="sell">Vender</TabsTrigger>
              </TabsList>
              <TabsContent value="buy">
                <form onSubmit={handleBuy} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Valor (USD)</label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      disabled={pricesLoading}
                    />
                  </div>
                  
                  <div className="bg-muted p-3 rounded-md">
                    <div className="flex justify-between text-sm mb-1">
                      <span>Você receberá aproximadamente:</span>
                      <span className="font-medium">{calculateCrypto()} {safeSymbol}</span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Taxa de câmbio:</span>
                      <span className="flex items-center gap-1">
                        1 {safeSymbol} = ${rate.toLocaleString()}
                        {getPriceBySymbol(safeSymbol) ? (
                          <span className="text-green-600">●</span>
                        ) : (
                          <span className="text-yellow-600">●</span>
                        )}
                      </span>
                    </div>
                    {!getPriceBySymbol(safeSymbol) && (
                      <div className="text-xs text-yellow-600 mt-1">
                        Preço offline - será atualizado automaticamente
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Método de pagamento</label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant={paymentMethod === "card" ? "default" : "outline"}
                        className="flex items-center justify-center gap-2"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setPaymentMethod("card");
                        }}
                      >
                        <CreditCard className="h-4 w-4" />
                        Cartão
                      </Button>
                      <Button
                        type="button"
                        variant={paymentMethod === "wallet" ? "default" : "outline"}
                        className="flex items-center justify-center gap-2"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setPaymentMethod("wallet");
                        }}
                      >
                        <Wallet className="h-4 w-4" />
                        Saldo
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2 text-sm text-muted-foreground border border-border p-3 rounded-md">
                    <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <p>
                      Compras são processadas instantaneamente. Use seu saldo para transações mais rápidas ou cartão para depósitos maiores.
                    </p>
                  </div>
                  
                  <Button type="submit" className="w-full" disabled={pricesLoading}>
                    Comprar {safeSymbol}
                  </Button>
                  
                  <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                    <Shield className="h-3 w-3" />
                    <span>Transação segura e criptografada</span>
                  </div>
                </form>
              </TabsContent>
              <TabsContent value="sell">
                <div className="py-12 text-center">
                  <p className="text-muted-foreground">
                    A funcionalidade de venda estará disponível em breve
                  </p>
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toast({
                        title: "Em breve",
                        description: "A funcionalidade de venda estará disponível na próxima atualização",
                      });
                    }}
                  >
                    Notifique-me quando disponível
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </Card>
      </main>
      
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar Compra</DialogTitle>
            <DialogDescription>
              Verifique os detalhes antes de prosseguir com a compra
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-muted p-4 rounded-lg space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Você está comprando:</span>
                <span className="font-medium">{calculateCrypto()} {safeSymbol}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Preço unitário:</span>
                <span className="flex items-center gap-1">
                  ${rate.toLocaleString()}
                  {getPriceBySymbol(safeSymbol) ? (
                    <span className="text-green-600 text-xs">●</span>
                  ) : (
                    <span className="text-yellow-600 text-xs">●</span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Método de pagamento:</span>
                <span>{paymentMethod === "card" ? "Cartão" : "Saldo"}</span>
              </div>
              <div className="border-t pt-2 mt-1">
                <div className="flex justify-between font-medium">
                  <span>Total:</span>
                  <span>${amount}</span>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="flex sm:justify-between gap-3">
            <Button 
              variant="outline" 
              onClick={handleCancelConfirmation}
            >
              Cancelar
            </Button>
            <Button onClick={confirmPurchase}>
              Confirmar Compra
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Compra Realizada com Sucesso!</DialogTitle>
          </DialogHeader>
          <div className="py-6 text-center">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                width="32" 
                height="32" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                className="text-green-600 dark:text-green-400"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <h3 className="font-medium text-xl mb-2">Parabéns!</h3>
            <p className="text-muted-foreground mb-4">
              Você acabou de adquirir {calculateCrypto()} {safeSymbol}
            </p>
            <div className="bg-muted p-3 rounded-md inline-block">
              <div className="flex justify-between gap-8">
                <span className="text-muted-foreground">ID da transação:</span>
                <span className="font-mono text-xs">
                  {Math.random().toString(36).substring(2, 10).toUpperCase()}
                </span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button 
              className="w-full" 
              onClick={completeTransaction}
            >
              Concluir
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CryptoPurchase;
