/**
 * Button component for creating and managing WETH/WHAI pool
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, Droplets, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useLiquidityChecker } from '@/hooks/useLiquidityChecker';
import { createWETHWHAIPool, addLiquidityETHWHAI } from '@/services/dex/poolCreator';

export function CreateWETHWHAIPoolButton() {
  const { signer, chainId, isConnected, address } = useUnifiedWallet();
  const { poolExists, poolAddress, reserves, totalPairs, isLoading: isCheckingPool, refresh } = useLiquidityChecker();
  
  const [isCreating, setIsCreating] = useState(false);
  const [isAddingLiquidity, setIsAddingLiquidity] = useState(false);
  const [ethAmount, setEthAmount] = useState('0.01');
  const [whaiAmount, setWhaiAmount] = useState('100');
  const [showAddLiquidity, setShowAddLiquidity] = useState(false);

  const handleCreatePool = async () => {
    if (!signer || !chainId) {
      toast.error('Conecte sua wallet primeiro');
      return;
    }

    setIsCreating(true);
    try {
      toast.info('Criando pool WETH/WHAI...');
      const result = await createWETHWHAIPool(signer, chainId);

      if (result.success) {
        if (result.alreadyExists) {
          toast.success('Pool já existe!');
        } else {
          toast.success(`Pool criado! TX: ${result.txHash?.slice(0, 10)}...`);
          window.dispatchEvent(new CustomEvent('pool-created'));
        }
        await refresh();
        setShowAddLiquidity(true);
      } else {
        toast.error(result.error || 'Erro ao criar pool');
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro ao criar pool');
    } finally {
      setIsCreating(false);
    }
  };

  const handleAddLiquidity = async () => {
    if (!signer || !chainId) {
      toast.error('Conecte sua wallet primeiro');
      return;
    }

    if (!ethAmount || !whaiAmount) {
      toast.error('Preencha os valores');
      return;
    }

    setIsAddingLiquidity(true);
    try {
      toast.info('Adicionando liquidez...');
      const result = await addLiquidityETHWHAI(signer, ethAmount, whaiAmount, chainId);

      if (result.success) {
        toast.success(`Liquidez adicionada! TX: ${result.txHash?.slice(0, 10)}...`);
        window.dispatchEvent(new CustomEvent('liquidity-added'));
        await refresh();
      } else {
        toast.error(result.error || 'Erro ao adicionar liquidez');
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro ao adicionar liquidez');
    } finally {
      setIsAddingLiquidity(false);
    }
  };

  const getEtherscanLink = (txOrAddress: string, type: 'tx' | 'address' = 'address') => {
    if (chainId === 11155111) {
      return `https://sepolia.etherscan.io/${type}/${txOrAddress}`;
    }
    return `https://etherscan.io/${type}/${txOrAddress}`;
  };

  if (!isConnected) {
    return (
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-muted-foreground">
            <AlertCircle className="h-4 w-4" />
            <span>Conecte sua wallet para gerenciar pools</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Droplets className="h-5 w-5" />
              Pool WETH/WHAI
            </CardTitle>
            <CardDescription>
              Gerencie o pool principal da Whaile DEX
            </CardDescription>
          </div>
          <Badge variant={poolExists ? "default" : "secondary"}>
            {isCheckingPool ? 'Verificando...' : poolExists ? 'Ativo' : 'Não existe'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Pool Status */}
        <div className="rounded-lg bg-muted/50 p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Status:</span>
            <span className="flex items-center gap-1">
              {poolExists ? (
                <>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Pool Ativo
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-yellow-500" />
                  Pool não criado
                </>
              )}
            </span>
          </div>
          
          {poolAddress && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Endereço:</span>
              <a 
                href={getEtherscanLink(poolAddress)} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-primary hover:underline"
              >
                {poolAddress.slice(0, 6)}...{poolAddress.slice(-4)}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          {reserves && (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Reserva WETH:</span>
                <span>{parseFloat(reserves.weth).toFixed(6)} WETH</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Reserva WHAI:</span>
                <span>{parseFloat(reserves.whai).toFixed(2)} WHAI</span>
              </div>
            </>
          )}

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Total de pools:</span>
            <span>{totalPairs}</span>
          </div>
        </div>

        {/* Create Pool Button */}
        {!poolExists && (
          <Button 
            onClick={handleCreatePool} 
            disabled={isCreating || isCheckingPool}
            className="w-full"
          >
            {isCreating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Criando Pool...
              </>
            ) : (
              <>
                <Droplets className="mr-2 h-4 w-4" />
                Criar Pool WETH/WHAI
              </>
            )}
          </Button>
        )}

        {/* Add Liquidity Section */}
        {(poolExists || showAddLiquidity) && (
          <div className="space-y-4 pt-4 border-t">
            <h4 className="font-medium">Adicionar Liquidez</h4>
            
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="ethAmount">ETH (será convertido para WETH)</Label>
                <Input
                  id="ethAmount"
                  type="number"
                  step="0.001"
                  min="0"
                  value={ethAmount}
                  onChange={(e) => setEthAmount(e.target.value)}
                  placeholder="0.01"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="whaiAmount">WHAI</Label>
                <Input
                  id="whaiAmount"
                  type="number"
                  step="1"
                  min="0"
                  value={whaiAmount}
                  onChange={(e) => setWhaiAmount(e.target.value)}
                  placeholder="100"
                />
              </div>
            </div>

            <Button 
              onClick={handleAddLiquidity} 
              disabled={isAddingLiquidity || !ethAmount || !whaiAmount}
              variant="outline"
              className="w-full"
            >
              {isAddingLiquidity ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adicionando Liquidez...
                </>
              ) : (
                <>
                  <Droplets className="mr-2 h-4 w-4" />
                  Adicionar Liquidez
                </>
              )}
            </Button>

            <p className="text-xs text-muted-foreground">
              Nota: Você precisa ter ETH Sepolia e WHAI na sua wallet. 
              O ETH será automaticamente convertido para WETH.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
