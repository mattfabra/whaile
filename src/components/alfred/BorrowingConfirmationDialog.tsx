import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, Info, Target } from 'lucide-react';
import { calculateRequiredCollateral } from '@/services/crypto/ltvService';
import { useWallet } from '@/contexts/WalletContext';
import { priceStore } from '@/services/crypto/price/priceStore';
import { useToast } from '@/hooks/use-toast';

interface BorrowingConfirmationDialogProps {
  borrowAsset: string;
  borrowAmount: number;
  collateralAsset: string;
  collateralAmount?: number;
  originalUsdAmount?: number;
  isOpen: boolean;
  onClose: () => void;
}

export const BorrowingConfirmationDialog: React.FC<BorrowingConfirmationDialogProps> = ({
  borrowAsset,
  borrowAmount,
  collateralAsset,
  collateralAmount: propCollateralAmount,
  originalUsdAmount,
  isOpen,
  onClose,
}) => {
  const { assets, createBorrowingPosition } = useWallet();
  const { toast } = useToast();
  
  
  // Calculate minimum required collateral with fallback prices for stablecoins
  const minRequiredCollateral = useMemo(() => {
    const prices = [...priceStore.prices];
    
    // Add fallback prices for common stablecoins if not present
    const stablecoins = ['USDT', 'USDC', 'DAI', 'BUSD'];
    stablecoins.forEach(coin => {
      if (!prices.find(p => p.symbol === coin)) {
        prices.push({ 
          symbol: coin, 
          price: 1.0, 
          name: coin, 
          change24h: 0, 
          volume24h: 0,
          marketCap: 0,
          lastUpdated: new Date().toISOString()
        });
      }
    });
    
    return calculateRequiredCollateral(borrowAsset, borrowAmount, collateralAsset, prices);
  }, [borrowAsset, borrowAmount, collateralAsset]);

  const [collateralAmount, setCollateralAmount] = useState(
    propCollateralAmount ? propCollateralAmount.toString() : ''
  );
  const [isLoading, setIsLoading] = useState(false);

  // Get user's balance of the collateral asset
  const userCollateralBalance = useMemo(() => {
    const asset = assets.find(a => a.symbol === collateralAsset);
    return asset?.amount || 0;
  }, [assets, collateralAsset]);

  // Validation with epsilon tolerance for floating-point comparisons
  const EPSILON = 0.01; // Tolerance for floating-point comparisons
  const collateralValue = parseFloat(collateralAmount) || 0;
  const isInsufficientCollateral = collateralValue < (minRequiredCollateral - EPSILON);
  const isInsufficientBalance = collateralValue > (userCollateralBalance + EPSILON);
  const canProceed = collateralValue >= (minRequiredCollateral - EPSILON) && collateralValue <= (userCollateralBalance + EPSILON) && collateralValue > 0;

  // Calculate USD values for display with fallback prices
  const prices = [...priceStore.prices];
  const stablecoins = ['USDT', 'USDC', 'DAI', 'BUSD'];
  stablecoins.forEach(coin => {
    if (!prices.find(p => p.symbol === coin)) {
      prices.push({ 
        symbol: coin, 
        price: 1.0, 
        name: coin, 
        change24h: 0, 
        volume24h: 0,
        marketCap: 0,
        lastUpdated: new Date().toISOString()
      });
    }
  });
  
  const borrowPrice = prices.find(p => p.symbol === borrowAsset)?.price || 0;
  const collateralPrice = prices.find(p => p.symbol === collateralAsset)?.price || (stablecoins.includes(collateralAsset) ? 1.0 : 0);
  const borrowValueUSD = borrowAmount * borrowPrice;
  const collateralValueUSD = collateralValue * collateralPrice;

  const handleConfirm = async () => {
    if (!canProceed) return;

    setIsLoading(true);
    try {
      // Get dynamic APR (you can enhance this with real-time rates)
      const apr = 8.5; // This should come from your lending service
      
      const success = await createBorrowingPosition(
        borrowAsset,
        borrowAmount,
        apr,
        collateralAsset,
        collateralValue
      );

      if (success) {
        toast({
          title: "Empréstimo realizado com sucesso!",
          description: `Você tomou emprestado ${borrowAmount} ${borrowAsset}. Colateral de ${collateralValue} ${collateralAsset} foi bloqueado.`,
        });
        onClose();
      }
    } catch (error) {
      console.error('Error creating borrowing position:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Info className="h-5 w-5 text-primary" />
            Confirmação de Empréstimo
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Borrow Asset Info */}
          <div className="space-y-2">
            <Label>Token a tomar emprestado</Label>
            <div className="p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="font-medium">{borrowAmount} {borrowAsset}</span>
                <span className="text-sm text-muted-foreground">
                  ~${borrowValueUSD.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                </span>
              </div>
              {originalUsdAmount && (
                <div className="text-sm text-muted-foreground mt-1">
                  Valor informado: ${originalUsdAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (~{borrowAmount.toFixed(6)} {borrowAsset})
                </div>
              )}
            </div>
          </div>

          {/* Collateral Asset Info */}
          <div className="space-y-2">
            <Label>Token de colateral</Label>
            <div className="p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="font-medium">{collateralAsset}</span>
                <span className="text-sm text-muted-foreground">
                  Saldo: {userCollateralBalance.toLocaleString('pt-BR', { maximumFractionDigits: 6 })}
                </span>
              </div>
            </div>
          </div>

          {/* Collateral Amount Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="collateralAmount">
                Quantidade de colateral
                <span className="text-sm text-muted-foreground ml-2">
                  (Mínimo: {minRequiredCollateral.toFixed(6)})
                </span>
              </Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-3"
                      onClick={() => setCollateralAmount(minRequiredCollateral.toFixed(6))}
                      disabled={minRequiredCollateral > userCollateralBalance}
                    >
                      <Target className="h-3 w-3 mr-1" />
                      Usar mínimo
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {minRequiredCollateral > userCollateralBalance 
                      ? "Saldo insuficiente"
                      : `Preencher com ${minRequiredCollateral.toFixed(6)} ${collateralAsset}`
                    }
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <Input
              id="collateralAmount"
              type="number"
              value={collateralAmount}
              onChange={(e) => setCollateralAmount(e.target.value)}
              placeholder="Digite a quantidade"
              min={minRequiredCollateral}
              max={userCollateralBalance}
              step="0.000001"
            />
            {collateralValue > 0 && (
              <div className="text-sm text-muted-foreground">
                Valor: ~${collateralValueUSD.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
              </div>
            )}
          </div>

          {/* Validation Alerts */}
          {isInsufficientCollateral && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Colateral insuficiente. Necessário: {minRequiredCollateral.toFixed(6)} {collateralAsset}. 
                Você informou: {collateralValue.toFixed(6)} {collateralAsset}.
                Diferença: {(minRequiredCollateral - collateralValue).toFixed(6)} {collateralAsset}.
              </AlertDescription>
            </Alert>
          )}

          {isInsufficientBalance && !isInsufficientCollateral && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Saldo insuficiente de {collateralAsset}. Você possui: {userCollateralBalance.toFixed(6)} {collateralAsset}.
                Você precisa de: {collateralValue.toFixed(6)} {collateralAsset}.
                Diferença: {(collateralValue - userCollateralBalance).toFixed(6)} {collateralAsset}.
              </AlertDescription>
            </Alert>
          )}

          {/* Safety Info */}
          {canProceed && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Margem de segurança aplicada (125%). Seu colateral será bloqueado até o pagamento completo.
              </AlertDescription>
            </Alert>
          )}

          {/* Institutional Disclaimer */}
          <p className="text-xs text-muted-foreground italic border-t border-border pt-3">
            ⚠️ Alfred fornece informações e simulações. A decisão final é sempre do usuário. Operações com criptoativos envolvem riscos, incluindo perda total do capital.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={!canProceed || isLoading}
          >
            {isLoading ? 'Processando...' : 'Confirmar Empréstimo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};