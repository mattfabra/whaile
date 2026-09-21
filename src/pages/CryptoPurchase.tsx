
import React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useCryptoPurchase } from "./crypto-purchase/hooks/useCryptoPurchase";
import { PurchaseForm } from "./crypto-purchase/components/PurchaseForm";
import { ConfirmationDialog } from "./crypto-purchase/components/ConfirmationDialog";
import { SuccessDialog } from "./crypto-purchase/components/SuccessDialog";
import { useToast } from "@/hooks/use-toast";

const CryptoPurchase = () => {
  const { toast } = useToast();
  const {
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
  } = useCryptoPurchase();

  return (
    <div className="container mx-auto p-4 pb-20 lg:max-w-6xl lg:px-6 lg:py-8">
      <Button
        variant="ghost"
        onClick={handleBack}
        className="mb-6"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="max-w-md mx-auto lg:max-w-3xl">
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
              <PurchaseForm
                amount={amount}
                setAmount={setAmount}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                safeSymbol={safeSymbol}
                rate={rate}
                calculateCrypto={calculateCrypto}
                handleBuy={handleBuy}
                pricesLoading={pricesLoading}
                getPriceBySymbol={getPriceBySymbol}
              />
            </div>
          ) : (
            // Show tabs when coming from other sources
            <Tabs defaultValue="buy" className="mb-6">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="buy">Comprar</TabsTrigger>
                <TabsTrigger value="sell">Vender</TabsTrigger>
              </TabsList>
              <TabsContent value="buy">
                <PurchaseForm
                  amount={amount}
                  setAmount={setAmount}
                  paymentMethod={paymentMethod}
                  setPaymentMethod={setPaymentMethod}
                  safeSymbol={safeSymbol}
                  rate={rate}
                  calculateCrypto={calculateCrypto}
                  handleBuy={handleBuy}
                  pricesLoading={pricesLoading}
                  getPriceBySymbol={getPriceBySymbol}
                />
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
      
      <ConfirmationDialog
        open={showConfirmation}
        onOpenChange={setShowConfirmation}
        safeSymbol={safeSymbol}
        amount={amount}
        rate={rate}
        paymentMethod={paymentMethod}
        calculateCrypto={calculateCrypto}
        getPriceBySymbol={getPriceBySymbol}
        onConfirm={confirmPurchase}
        onCancel={handleCancelConfirmation}
      />
      
      <SuccessDialog
        open={showSuccess}
        onOpenChange={setShowSuccess}
        safeSymbol={safeSymbol}
        purchasedAmount={purchasedAmount}
        onComplete={completeTransaction}
      />
    </div>
  );
};

export default CryptoPurchase;
