import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCrossChainBridge } from '@/hooks/useCrossChainBridge';
import { useNetwork } from '@/contexts/NetworkContext';
import { ArrowDown, Loader2, RefreshCw, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface CrossChainSwapProps {
  isBridgeMode?: boolean;
}

export const CrossChainSwap: React.FC<CrossChainSwapProps> = ({ isBridgeMode = false }) => {
  const { chainId } = useNetwork();
  const {
    quote,
    isLoadingQuote,
    isBridging,
    getQuote,
    executeBridge,
    clearQuote,
    estimateGas
  } = useCrossChainBridge();

  const [fromChain, setFromChain] = useState(chainId);
  const [toChain, setToChain] = useState(chainId === 1 ? 56 : 1);
  const [token, setToken] = useState('USDC');
  const [amount, setAmount] = useState('');
  const [gasEstimate, setGasEstimate] = useState<any>(null);

  const chains = [
    { id: 1, name: 'Ethereum', symbol: 'ETH' },
    { id: 56, name: 'BSC', symbol: 'BNB' },
    { id: 137, name: 'Polygon', symbol: 'MATIC' },
    { id: 42161, name: 'Arbitrum', symbol: 'ETH' },
    { id: 10, name: 'Optimism', symbol: 'ETH' },
    { id: 8453, name: 'Base', symbol: 'ETH' }
  ];

  const tokens = ['USDC', 'USDT', 'DAI', 'WETH', 'WBTC'];

  useEffect(() => {
    if (amount && parseFloat(amount) > 0) {
      loadGasEstimate();
    }
  }, [fromChain, toChain, amount]);

  const loadGasEstimate = async () => {
    const gas = await estimateGas(fromChain, toChain, amount);
    setGasEstimate(gas);
  };

  const handleGetQuote = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      return;
    }
    await getQuote(fromChain, toChain, token, amount);
  };

  const handleExecuteBridge = async () => {
    await executeBridge();
    setAmount('');
  };

  const handleSwapChains = () => {
    const temp = fromChain;
    setFromChain(toChain);
    setToChain(temp);
    clearQuote();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isBridgeMode ? 'Bridge Assets' : 'Cross-Chain Swap'}</CardTitle>
        <CardDescription>
          {isBridgeMode 
            ? 'Transfer tokens between different blockchains'
            : 'Swap tokens across multiple chains with best execution'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* From Chain */}
        <div className="space-y-2">
          <Label>From Chain</Label>
          <div className="grid grid-cols-3 gap-4">
            <Select value={fromChain.toString()} onValueChange={(v) => {
              setFromChain(parseInt(v));
              clearQuote();
            }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {chains.map((chain) => (
                  <SelectItem key={chain.id} value={chain.id.toString()}>
                    {chain.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={token} onValueChange={(v) => {
              setToken(v);
              clearQuote();
            }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {tokens.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="number"
              placeholder="0.0"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                clearQuote();
              }}
            />
          </div>
        </div>

        {/* Swap Button */}
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="icon"
            onClick={handleSwapChains}
            className="rounded-full"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
        </div>

        {/* To Chain */}
        <div className="space-y-2">
          <Label>To Chain</Label>
          <Select value={toChain.toString()} onValueChange={(v) => {
            setToChain(parseInt(v));
            clearQuote();
          }}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {chains.filter(c => c.id !== fromChain).map((chain) => (
                <SelectItem key={chain.id} value={chain.id.toString()}>
                  {chain.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Quote Display */}
        {quote && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2 mt-2">
                <div className="flex justify-between">
                  <span>You will receive:</span>
                  <span className="font-bold">{quote.amountOut} {token}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Bridge Fee:</span>
                  <span>{quote.totalFee} {token}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Estimated Time:</span>
                  <span>{Math.floor(quote.route.estimatedTime / 60)}m</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Protocol:</span>
                  <Badge variant="secondary">{quote.route.protocol}</Badge>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Gas Estimate */}
        {gasEstimate && !quote && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <div className="flex justify-between text-sm">
                <span>Estimated Gas:</span>
                <span>{parseFloat(gasEstimate.totalGas).toFixed(6)} ETH</span>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Action Buttons */}
        <div className="space-y-2">
          {!quote ? (
            <Button
              onClick={handleGetQuote}
              disabled={!amount || parseFloat(amount) <= 0 || isLoadingQuote}
              className="w-full"
            >
              {isLoadingQuote && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLoadingQuote ? 'Getting Quote...' : 'Get Quote'}
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  clearQuote();
                  setAmount('');
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleExecuteBridge}
                disabled={isBridging}
              >
                {isBridging && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isBridging ? 'Bridging...' : 'Execute Bridge'}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
