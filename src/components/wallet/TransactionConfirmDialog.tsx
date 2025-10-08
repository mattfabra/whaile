import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  CheckCircle2,
  XCircle,
  Settings
} from 'lucide-react';
import { TransactionService, TransactionRequest, GasFeeEstimate } from '@/services/wallet/transactionService';
import { useNetwork } from '@/contexts/NetworkContext';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

interface TransactionConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: TransactionRequest;
  onConfirm: (txWithGas: TransactionRequest) => Promise<void>;
  fromAddress: string;
  title?: string;
  description?: string;
}

export const TransactionConfirmDialog = ({
  open,
  onOpenChange,
  transaction,
  onConfirm,
  fromAddress,
  title = 'Confirmar Transação',
  description = 'Revise os detalhes antes de confirmar'
}: TransactionConfirmDialogProps) => {
  const { currentNetwork, currentNetworkKey } = useNetwork();
  const { toast } = useToast();
  
  const [gasEstimate, setGasEstimate] = useState<GasFeeEstimate | null>(null);
  const [isLoadingGas, setIsLoadingGas] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customGasLimit, setCustomGasLimit] = useState('');
  const [customGasPrice, setCustomGasPrice] = useState('');
  const [customMaxFee, setCustomMaxFee] = useState('');
  const [customPriorityFee, setCustomPriorityFee] = useState('');

  // Load gas estimates when dialog opens
  useEffect(() => {
    if (open) {
      loadGasEstimate();
    }
  }, [open, transaction]);

  const loadGasEstimate = async () => {
    setIsLoadingGas(true);
    try {
      // Get base gas fees
      const fees = await TransactionService.getGasFees(currentNetworkKey);
      
      // Estimate gas limit for this specific transaction
      const gasLimit = await TransactionService.estimateGas(
        fromAddress,
        transaction,
        currentNetworkKey
      );

      // Calculate estimated cost with actual gas limit
      const estimatedCost = fees.maxFeePerGas 
        ? parseFloat(fees.maxFeePerGas) * parseFloat(gasLimit) / 1e9
        : parseFloat(fees.gasPrice || '0') * parseFloat(gasLimit) / 1e9;

      setGasEstimate({
        ...fees,
        gasLimit,
        estimatedCost: estimatedCost.toFixed(6)
      });

      // Set initial values for custom fields
      setCustomGasLimit(gasLimit);
      if (fees.maxFeePerGas) {
        setCustomMaxFee(fees.maxFeePerGas);
        setCustomPriorityFee(fees.maxPriorityFeePerGas || '');
      } else if (fees.gasPrice) {
        setCustomGasPrice(fees.gasPrice);
      }
    } catch (error) {
      console.error('Error loading gas estimate:', error);
      toast({
        title: 'Erro ao estimar gas',
        description: 'Não foi possível estimar as taxas de gas',
        variant: 'destructive'
      });
    } finally {
      setIsLoadingGas(false);
    }
  };

  const handleConfirm = async () => {
    if (!gasEstimate) return;

    setIsConfirming(true);
    try {
      const txWithGas: TransactionRequest = {
        ...transaction,
        gasLimit: showAdvanced ? customGasLimit : gasEstimate.gasLimit
      };

      // Add gas pricing
      if (gasEstimate.maxFeePerGas) {
        txWithGas.maxFeePerGas = showAdvanced ? customMaxFee : gasEstimate.maxFeePerGas;
        txWithGas.maxPriorityFeePerGas = showAdvanced ? customPriorityFee : gasEstimate.maxPriorityFeePerGas;
      } else if (gasEstimate.gasPrice) {
        txWithGas.gasPrice = showAdvanced ? customGasPrice : gasEstimate.gasPrice;
      }

      await onConfirm(txWithGas);
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error confirming transaction:', error);
      toast({
        title: 'Erro na transação',
        description: error.message || 'Falha ao processar transação',
        variant: 'destructive'
      });
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Network Badge */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Network</span>
            <Badge variant="secondary">
              {currentNetwork.displayName}
            </Badge>
          </div>

          <Separator />

          {/* Transaction Details */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">From</span>
              <span className="text-sm font-mono">
                {TransactionService.formatAddress(fromAddress)}
              </span>
            </div>

            <div className="flex items-center justify-center">
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">To</span>
              <span className="text-sm font-mono">
                {TransactionService.formatAddress(transaction.to)}
              </span>
            </div>

            {transaction.value && parseFloat(transaction.value) > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Amount</span>
                <span className="text-lg font-bold">
                  {transaction.value} {currentNetwork.nativeCurrency.symbol}
                </span>
              </div>
            )}

            {transaction.data && transaction.data !== '0x' && (
              <div className="space-y-1">
                <span className="text-sm text-muted-foreground">Data</span>
                <div className="bg-muted p-2 rounded text-xs font-mono break-all">
                  {transaction.data.substring(0, 66)}...
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Gas Estimate */}
          {isLoadingGas ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="ml-2 text-sm">Estimando gas...</span>
            </div>
          ) : gasEstimate ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Estimated Gas</span>
                <span className="text-sm font-medium">
                  {gasEstimate.estimatedCost} {currentNetwork.nativeCurrency.symbol}
                </span>
              </div>

              {/* Advanced Options */}
              <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" size="sm" className="w-full">
                    <Settings className="h-4 w-4 mr-2" />
                    {showAdvanced ? 'Hide' : 'Show'} Advanced Options
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-3 mt-3">
                  <div className="space-y-2">
                    <Label htmlFor="gasLimit">Gas Limit</Label>
                    <Input
                      id="gasLimit"
                      value={customGasLimit}
                      onChange={(e) => setCustomGasLimit(e.target.value)}
                      placeholder="21000"
                    />
                  </div>

                  {gasEstimate.maxFeePerGas ? (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="maxFee">Max Fee (Gwei)</Label>
                        <Input
                          id="maxFee"
                          value={customMaxFee}
                          onChange={(e) => setCustomMaxFee(e.target.value)}
                          placeholder="50"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="priorityFee">Priority Fee (Gwei)</Label>
                        <Input
                          id="priorityFee"
                          value={customPriorityFee}
                          onChange={(e) => setCustomPriorityFee(e.target.value)}
                          placeholder="2"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="gasPrice">Gas Price (Gwei)</Label>
                      <Input
                        id="gasPrice"
                        value={customGasPrice}
                        onChange={(e) => setCustomGasPrice(e.target.value)}
                        placeholder="50"
                      />
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>
            </div>
          ) : (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Falha ao estimar gas. Tente novamente.
              </AlertDescription>
            </Alert>
          )}

          {/* Total Cost */}
          {gasEstimate && transaction.value && (
            <>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Total Cost</span>
                <span className="text-lg font-bold">
                  {(parseFloat(transaction.value) + parseFloat(gasEstimate.estimatedCost)).toFixed(6)}{' '}
                  {currentNetwork.nativeCurrency.symbol}
                </span>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isConfirming}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isConfirming || isLoadingGas || !gasEstimate}
          >
            {isConfirming ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Confirmando...
              </>
            ) : (
              'Confirmar'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
