import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { dexService } from '@/services/contracts/dexService';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { tokenMappingService } from '@/services/dex/tokenMappingService';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface CreatePoolDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreatePoolDialog: React.FC<CreatePoolDialogProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const { address, isConnected } = useUnifiedWallet();
  const { currentNetwork } = useNetwork();
  
  const [token0Symbol, setToken0Symbol] = useState('');
  const [token1Symbol, setToken1Symbol] = useState('');
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [token0Valid, setToken0Valid] = useState<boolean | null>(null);
  const [token1Valid, setToken1Valid] = useState<boolean | null>(null);

  // Validate token symbols
  useEffect(() => {
    if (!token0Symbol || !currentNetwork) {
      setToken0Valid(null);
      return;
    }

    const timer = setTimeout(() => {
      setValidating(true);
      const isValid = tokenMappingService.isTokenSupported(
        token0Symbol.toUpperCase(),
        currentNetwork.chainId
      );
      setToken0Valid(isValid);
      setValidating(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [token0Symbol, currentNetwork]);

  useEffect(() => {
    if (!token1Symbol || !currentNetwork) {
      setToken1Valid(null);
      return;
    }

    const timer = setTimeout(() => {
      setValidating(true);
      const isValid = tokenMappingService.isTokenSupported(
        token1Symbol.toUpperCase(),
        currentNetwork.chainId
      );
      setToken1Valid(isValid);
      setValidating(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [token1Symbol, currentNetwork]);

  const handleCreatePool = async () => {
    if (!isConnected) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!currentNetwork) {
      toast.error('Network not detected');
      return;
    }

    const token0 = token0Symbol.toUpperCase();
    const token1 = token1Symbol.toUpperCase();

    if (!token0 || !token1) {
      toast.error('Please enter both token symbols');
      return;
    }

    if (token0 === token1) {
      toast.error('Tokens must be different');
      return;
    }

    if (!token0Valid || !token1Valid) {
      toast.error('One or both tokens are not supported on this network');
      return;
    }

    setLoading(true);
    try {
      const result = await dexService.createPool(
        token0,
        token1,
        currentNetwork.chainId
      );

      if (result.success) {
        toast.success(
          result.txHash 
            ? `Pool created! Transaction: ${result.txHash.slice(0, 10)}...`
            : 'Pool created successfully!'
        );
        onSuccess();
        onClose();
        
        // Reset form
        setToken0Symbol('');
        setToken1Symbol('');
        setToken0Valid(null);
        setToken1Valid(null);
      } else {
        toast.error(result.error || 'Failed to create pool');
      }
    } catch (error: any) {
      console.error('Error creating pool:', error);
      toast.error(error.message || 'Failed to create pool');
    } finally {
      setLoading(false);
    }
  };

  const supportedTokens = currentNetwork 
    ? tokenMappingService.getSupportedTokens(currentNetwork.chainId)
    : [];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create New Pool</DialogTitle>
          <DialogDescription>
            Create a new liquidity pool for a token pair. Both tokens must be supported on this network.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {!isConnected && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Please connect your wallet to create a pool
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            {/* Token 0 */}
            <div className="space-y-2">
              <Label htmlFor="token0">Token 1 Symbol</Label>
              <Input
                id="token0"
                placeholder="e.g. WETH"
                value={token0Symbol}
                onChange={(e) => setToken0Symbol(e.target.value)}
                className={
                  token0Valid === false 
                    ? 'border-destructive' 
                    : token0Valid === true 
                    ? 'border-green-500' 
                    : ''
                }
              />
              {token0Valid === false && (
                <p className="text-xs text-destructive">
                  Token not supported on {currentNetwork?.displayName}
                </p>
              )}
              {token0Valid === true && (
                <p className="text-xs text-green-600">
                  ✓ Token supported
                </p>
              )}
            </div>

            {/* Token 1 */}
            <div className="space-y-2">
              <Label htmlFor="token1">Token 2 Symbol</Label>
              <Input
                id="token1"
                placeholder="e.g. USDC"
                value={token1Symbol}
                onChange={(e) => setToken1Symbol(e.target.value)}
                className={
                  token1Valid === false 
                    ? 'border-destructive' 
                    : token1Valid === true 
                    ? 'border-green-500' 
                    : ''
                }
              />
              {token1Valid === false && (
                <p className="text-xs text-destructive">
                  Token not supported on {currentNetwork?.displayName}
                </p>
              )}
              {token1Valid === true && (
                <p className="text-xs text-green-600">
                  ✓ Token supported
                </p>
              )}
            </div>
          </div>

          {/* Supported Tokens Info */}
          <div className="p-4 bg-muted rounded-lg">
            <h4 className="text-sm font-medium mb-2">
              Supported Tokens on {currentNetwork?.displayName}:
            </h4>
            <div className="flex flex-wrap gap-2">
              {supportedTokens.map((tokenSymbol) => (
                <span
                  key={tokenSymbol}
                  className="text-xs px-2 py-1 bg-background rounded border"
                >
                  {tokenSymbol}
                </span>
              ))}
            </div>
          </div>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Creating a pool requires a transaction. After creation, you'll need to add initial liquidity.
            </AlertDescription>
          </Alert>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={loading}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreatePool}
            disabled={loading || !isConnected || !token0Valid || !token1Valid || validating}
            className="flex-1"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Create Pool
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
