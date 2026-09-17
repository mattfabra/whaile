import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { useBuyCrypto } from "@/hooks/useBuyCrypto";
import { formatDecimal } from "@/lib/utils";

interface BuyCryptoDialogProps {
  token: string;
  open: boolean;
  onClose: () => void;
}

export function BuyCryptoDialog({
  token,
  open,
  onClose
}: BuyCryptoDialogProps) {
  const {
    usdAmount,
    setUsdAmount,
    cryptoAmount,
    currentPrice,
    usdtBalance,
    loading,
    cryptoData,
    totalCost,
    canPurchase,
    handlePurchase,
    formatNumber
  } = useBuyCrypto(token, onClose);
  
  const handleUsdAmountChange = (value: string) => {
    // Allow empty string or valid numbers
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setUsdAmount(value);
    }
  };
  
  const handleMaxClick = () => {
    setUsdAmount(usdtBalance.toString());
  };
  
  const insufficientBalance = parseFloat(usdAmount || "0") > usdtBalance;
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center space-x-2">
            {cryptoData && (
              <CryptoLogo 
                symbol={cryptoData.symbol} 
                image={cryptoData.image} 
                size="sm" 
              />
            )}
            <span>Comprar {token}</span>
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-4 py-2">
            {/* Current Price */}
            <div className="rounded-lg bg-muted/50 p-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Preço atual</span>
                <span className="font-medium">${formatNumber(currentPrice)}</span>
              </div>
            </div>
            
            {/* USDT Balance */}
            <div className="rounded-lg bg-muted/50 p-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Saldo USDT disponível</span>
                <span className="font-medium">${formatNumber(usdtBalance)}</span>
              </div>
            </div>
            
            <Separator />
            
            {/* Amount Input */}
            <div className="space-y-2">
              <Label htmlFor="usd-amount">Valor a investir (USD)</Label>
              <div className="relative">
                <Input
                  id="usd-amount"
                  type="text"
                  placeholder="0.00"
                  value={usdAmount}
                  onChange={(e) => handleUsdAmountChange(e.target.value)}
                  className={insufficientBalance ? "border-destructive" : ""}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-6 px-2 text-xs"
                  onClick={handleMaxClick}
                >
                  Máx
                </Button>
              </div>
              {insufficientBalance && (
                <p className="text-sm text-destructive">
                  Saldo insuficiente. Disponível: ${formatNumber(usdtBalance)}
                </p>
              )}
            </div>
            
            {/* Amount to Receive */}
            {usdAmount && parseFloat(usdAmount) > 0 && (
              <div className="rounded-lg bg-primary/5 border border-primary/20 p-3">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Você receberá</span>
                    <span className="font-medium">
                      {formatNumber(cryptoAmount)} {token}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Custo total</span>
                    <span className="font-medium">${formatNumber(totalCost)}</span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Transaction Details */}
            {usdAmount && parseFloat(usdAmount) > 0 && (
              <div className="space-y-2 text-xs text-muted-foreground">
                <Separator />
                <div className="flex justify-between">
                  <span>Taxa de transação</span>
                  <span>$0.00</span>
                </div>
                <div className="flex justify-between">
                  <span>Slippage estimado</span>
                  <span>~0.1%</span>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        
        <DialogFooter className="flex-shrink-0">
          <Button onClick={onClose} variant="outline">
            Cancelar
          </Button>
          <Button 
            onClick={handlePurchase} 
            disabled={!canPurchase || loading}
            className="min-w-[120px]"
          >
            {loading && <Spinner className="mr-2 h-4 w-4" />}
            {loading ? "Comprando..." : `Comprar ${token}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}