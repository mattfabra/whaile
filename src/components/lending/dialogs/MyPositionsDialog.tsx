import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CryptoBalanceDisplay } from '@/components/common/CryptoBalanceDisplay';
import { CryptoLogo } from '@/components/common/CryptoLogo';
import { useWallet } from '@/contexts/WalletContext';
import { LendingPosition, BorrowingPosition } from '@/types/wallet';
import { TrendingUp, TrendingDown, AlertTriangle, Wallet, DollarSign } from 'lucide-react';
import { ClosePositionDialog } from '../ClosePositionDialog';

interface MyPositionsDialogProps {
  open: boolean;
  onClose: () => void;
  type: 'lending' | 'borrowing';
}

export function MyPositionsDialog({ open, onClose, type }: MyPositionsDialogProps) {
  const { lendingPositions, borrowingPositions } = useWallet();
  const [forceUpdate, setForceUpdate] = useState(0);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<{ id: string; symbol: string } | null>(null);
  
  const positions = type === 'lending' ? lendingPositions : borrowingPositions;
  const isLending = type === 'lending';
  
  // Listen for real-time updates
  useEffect(() => {
    const handleLendingUpdate = () => {
      if (type === 'lending') {
        setForceUpdate(prev => prev + 1);
      }
    };
    
    const handleBorrowingUpdate = () => {
      if (type === 'borrowing') {
        setForceUpdate(prev => prev + 1);
      }
    };
    
    window.addEventListener('lending-position-updated', handleLendingUpdate);
    window.addEventListener('borrowing-position-updated', handleBorrowingUpdate);
    
    return () => {
      window.removeEventListener('lending-position-updated', handleLendingUpdate);
      window.removeEventListener('borrowing-position-updated', handleBorrowingUpdate);
    };
  }, [type]);

  // Group positions by asset for better summary display
  const getAssetSummary = () => {
    const assetMap = new Map<string, { principal: number; interest: number }>();
    
    positions.forEach(position => {
      const current = assetMap.get(position.asset) || { principal: 0, interest: 0 };
      assetMap.set(position.asset, {
        principal: current.principal + position.amount,
        interest: current.interest + position.interest
      });
    });
    
    return assetMap;
  };

  const handleOpenCloseDialog = (positionId: string, symbol: string) => {
    setSelectedPosition({ id: positionId, symbol });
    setCloseDialogOpen(true);
  };

  const handleCloseDialogComplete = () => {
    setCloseDialogOpen(false);
    setSelectedPosition(null);
    setForceUpdate(prev => prev + 1);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const getLTVColor = (ltv: number) => {
    if (ltv < 30) return 'text-green-500';
    if (ltv < 40) return 'text-yellow-500';
    return 'text-red-500';
  };

  const renderLendingPosition = (position: LendingPosition) => (
    <Card key={position.id} className="border-primary/20">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <CryptoLogo 
              symbol={position.asset} 
              size="md"
              className="shrink-0"
            />
            <div>
              <h4 className="font-medium">{position.asset}</h4>
              <p className="text-xs text-muted-foreground">{position.apy}% APY</p>
            </div>
          </div>
          <Badge variant="outline" className="bg-green-50 text-green-700">
            <TrendingUp className="w-3 h-3 mr-1" />
            Ativo
          </Badge>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Valor emprestado:</span>
            <CryptoBalanceDisplay 
              value={position.amount} 
              symbol={position.asset}
              maxDecimals={6}
              className="font-medium"
            />
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Rendimento acumulado:</span>
            <span className="font-medium text-green-500">
              +<CryptoBalanceDisplay 
                value={position.interest} 
                symbol={position.asset}
                maxDecimals={6}
                className="font-medium"
              />
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total disponível:</span>
            <span className="font-medium text-primary">
              <CryptoBalanceDisplay 
                value={position.amount + position.interest} 
                symbol={position.asset}
                maxDecimals={6}
                className="font-medium"
              />
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Início:</span>
            <span className="font-medium">{formatDate(position.startDate)}</span>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <Button 
            variant="default" 
            size="sm" 
            className="flex-1"
            onClick={() => handleOpenCloseDialog(position.id, position.asset)}
          >
            <Wallet className="w-4 h-4 mr-1" />
            Sacar
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderBorrowingPosition = (position: BorrowingPosition) => {
    const currentDebt = position.amount + position.interest;
    const ltv = position.collateral 
      ? (position.amount / position.collateral.amount) * 100 
      : 0;
    
    // Calculate health factor (simplified: based on LTV)
    const healthFactor = position.collateral 
      ? ((position.collateral.value || position.collateral.amount) / currentDebt) * 100
      : 0;
    
    const getHealthFactorColor = (hf: number) => {
      if (hf > 150) return 'text-green-500';
      if (hf > 120) return 'text-yellow-500';
      return 'text-red-500';
    };
    
    return (
      <Card key={position.id} className="border-orange-200">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <CryptoLogo 
                symbol={position.asset} 
                size="md"
                className="shrink-0"
              />
              <div>
                <h4 className="font-medium">{position.asset}</h4>
                <p className="text-xs text-muted-foreground">{position.apr}% APR</p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge variant="outline" className="bg-orange-50 text-orange-700">
                <TrendingDown className="w-3 h-3 mr-1" />
                Ativo
              </Badge>
              {healthFactor < 120 && (
                <Badge variant="destructive" className="text-xs">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Alto risco
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor tomado:</span>
              <CryptoBalanceDisplay 
                value={position.amount} 
                symbol={position.asset}
                maxDecimals={6}
                className="font-medium"
              />
            </div>
            
            <div className="flex justify-between">
              <span className="text-muted-foreground">Dívida atual:</span>
              <span className="font-medium text-orange-500">
                <CryptoBalanceDisplay 
                  value={currentDebt} 
                  symbol={position.asset}
                  maxDecimals={6}
                  className="font-medium"
                />
              </span>
            </div>
            
            {position.collateral && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Colateral:</span>
                  <span className="font-medium text-blue-500 flex items-center gap-1">
                    <CryptoLogo 
                      symbol={position.collateral.asset} 
                      size="sm"
                    />
                    <CryptoBalanceDisplay 
                      value={position.collateral.amount} 
                      symbol={position.collateral.asset}
                      maxDecimals={6}
                      className="font-medium"
                    />
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">LTV:</span>
                  <span className={`font-medium ${getLTVColor(ltv)}`}>
                    {ltv.toFixed(1)}%
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Health Factor:</span>
                  <span className={`font-medium ${getHealthFactorColor(healthFactor)}`}>
                    {healthFactor.toFixed(2)}
                  </span>
                </div>
              </>
            )}
            
            {position.duration && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Prazo:</span>
                <span className="font-medium">{position.duration} dias</span>
              </div>
            )}
            
            <div className="flex justify-between">
              <span className="text-muted-foreground">Início:</span>
              <span className="font-medium">{formatDate(position.startDate)}</span>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <Button 
              variant="default" 
              size="sm" 
              className="flex-1"
              onClick={() => handleOpenCloseDialog(position.id, position.asset)}
            >
              <DollarSign className="w-4 h-4 mr-1" />
              Quitar
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isLending ? (
              <TrendingUp className="w-5 h-5 text-green-500" />
            ) : (
              <TrendingDown className="w-5 h-5 text-orange-500" />
            )}
            Minhas Posições - {isLending ? 'Emprestar' : 'Tomar Emprestado'}
          </DialogTitle>
        </DialogHeader>

        {positions.length > 0 ? (
          <>
            {/* Summary */}
            <div className="space-y-4 mb-6">
              <h3 className="text-sm font-medium text-muted-foreground">
                Resumo das posições
              </h3>
              
              {Array.from(getAssetSummary().entries()).map(([asset, summary]) => (
                <div key={asset} className="grid grid-cols-2 gap-4">
                  <Card className="bg-muted/50">
                    <CardContent className="p-4">
                      <div className="text-sm text-muted-foreground">
                        {isLending ? `Total emprestado (${asset})` : `Total tomado (${asset})`}
                      </div>
                      <div className="text-lg font-semibold flex items-center gap-2">
                        <CryptoLogo symbol={asset} size="sm" />
                        <CryptoBalanceDisplay 
                          value={summary.principal} 
                          symbol={asset}
                          maxDecimals={6}
                          className="font-semibold"
                        />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-muted/50">
                    <CardContent className="p-4">
                      <div className="text-sm text-muted-foreground">
                        {isLending ? `Rendimento (${asset})` : `Juros acumulados (${asset})`}
                      </div>
                      <div className={`text-lg font-semibold flex items-center gap-2 ${isLending ? 'text-green-500' : 'text-orange-500'}`}>
                        <CryptoLogo symbol={asset} size="sm" />
                        {isLending ? '+' : ''}
                        <CryptoBalanceDisplay 
                          value={summary.interest} 
                          symbol={asset}
                          maxDecimals={6}
                          className="font-semibold"
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>

            {/* Positions List */}
            <ScrollArea className="max-h-96">
              <div className="space-y-4">
                {positions.map((position) => 
                  isLending 
                    ? renderLendingPosition(position as LendingPosition)
                    : renderBorrowingPosition(position as BorrowingPosition)
                )}
              </div>
            </ScrollArea>
          </>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
              {isLending ? (
                <TrendingUp className="w-8 h-8 text-muted-foreground" />
              ) : (
                <TrendingDown className="w-8 h-8 text-muted-foreground" />
              )}
            </div>
            <h3 className="text-lg font-medium mb-2">Nenhuma posição encontrada</h3>
            <p className="text-muted-foreground mb-4">
              Você ainda não possui posições nesta seção.
            </p>
            <Button variant="default" onClick={onClose}>
              Iniciar {isLending ? 'empréstimo' : 'operação'}
            </Button>
          </div>
        )}
        
        {/* Close Position Dialog */}
        {selectedPosition && (
          <AlertDialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
            <ClosePositionDialog
              positionId={selectedPosition.id}
              type={type}
              symbol={selectedPosition.symbol}
              onOpenChange={handleCloseDialogComplete}
            />
          </AlertDialog>
        )}
      </DialogContent>
    </Dialog>
  );
}