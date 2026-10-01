import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowDownUp, Settings, Loader2, Link } from 'lucide-react';
import { useOnchainSwap } from '@/hooks/useOnchainSwap';
import { useMEVProtection } from '@/hooks/useMEVProtection';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { TransactionSecurityCheck } from '@/components/security/TransactionSecurityCheck';
import { SlippageControl } from '@/components/security/SlippageControl';
import { MEVProtectionToggle } from '@/components/security/MEVProtectionToggle';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

const MOCK_TOKENS = [
  { address: '0x814cba55bcC89E95505fbC81E6a3F417135051D2', symbol: 'WHAI', name: 'Whaile Token' },
  { address: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14', symbol: 'WETH', name: 'Wrapped Ether' },
  { address: 'native', symbol: 'ETH', name: 'Ethereum' },
];

export const EnhancedSwapInterface = () => {
  const [tokenIn, setTokenIn] = useState(MOCK_TOKENS[0]);
  const [tokenOut, setTokenOut] = useState(MOCK_TOKENS[1]);
  const [amountIn, setAmountIn] = useState('');
  const [amountOut, setAmountOut] = useState('');
  const [slippage, setSlippage] = useState(0.5);
  const [showSettings, setShowSettings] = useState(false);
  const [showSecurityCheck, setShowSecurityCheck] = useState(false);

  const { getQuote, executeSwap, isQuoting, isSwapping, lastQuote } = useOnchainSwap();
  const { config: mevConfig } = useMEVProtection();
  const onchainAssets: any[] = []; const isLoadingBalances = false; const refreshBalances = () => {};

  // Get on-chain balance for a token (100% non-custodial)
  const getTokenBalance = (symbol: string): number => {
    const asset = onchainAssets.find(a => a.symbol.toUpperCase() === symbol.toUpperCase());
    return asset?.amount || 0;
  };

  // Get quote when amount changes
  useEffect(() => {
    if (amountIn && parseFloat(amountIn) > 0) {
      const timer = setTimeout(() => {
        handleGetQuote();
      }, 500); // Debounce

      return () => clearTimeout(timer);
    } else {
      setAmountOut('');
    }
  }, [amountIn, tokenIn, tokenOut]);

  const handleGetQuote = async () => {
    const quote = await getQuote(
      tokenIn.address,
      tokenOut.address,
      amountIn,
      mevConfig.enabled ? mevConfig.maxSlippage : slippage
    );

    if (quote) {
      setAmountOut(quote.amountOut);
    }
  };

  const handleSwap = () => {
    if (!amountIn || parseFloat(amountIn) <= 0) return;
    setShowSecurityCheck(true);
  };

  const handleConfirmSwap = async () => {
    const success = await executeSwap({
      tokenIn: tokenIn.address,
      tokenOut: tokenOut.address,
      amountIn,
      slippage: mevConfig.enabled ? mevConfig.maxSlippage : slippage,
    });

    if (success) {
      setAmountIn('');
      setAmountOut('');
      setShowSecurityCheck(false);
      
      // Refresh on-chain balances after swap
      setTimeout(() => {
        refreshBalances();
        window.dispatchEvent(new CustomEvent('dex-swap-success'));
      }, 2000);
    }
  };

  const handleFlipTokens = () => {
    setTokenIn(tokenOut);
    setTokenOut(tokenIn);
    setAmountIn(amountOut);
    setAmountOut('');
  };

  const priceImpact = lastQuote?.priceImpact || 0;
  const priceImpactColor = priceImpact > 5 ? 'text-destructive' : 
                          priceImpact > 2 ? 'text-warning' : 'text-success';

  return (
    <>
      <Card className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Swap</h2>
          <Dialog open={showSettings} onOpenChange={setShowSettings}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon">
                <Settings className="h-5 w-5" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Swap Settings</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <SlippageControl value={slippage} onChange={setSlippage} />
                <MEVProtectionToggle />
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* From Token */}
        <div className="space-y-2">
          <Label>From</Label>
          <div className="flex items-center space-x-2">
            <Input
              type="number"
              placeholder="0.0"
              value={amountIn}
              onChange={(e) => setAmountIn(e.target.value)}
              className="text-2xl"
            />
            <Badge variant="outline" className="px-4 py-2">
              {tokenIn.symbol}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Link className="h-3 w-3" />
            {tokenIn.name} • Balance: {isLoadingBalances ? '...' : getTokenBalance(tokenIn.symbol).toFixed(6)}
          </p>
        </div>

        {/* Flip Button */}
        <div className="flex justify-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleFlipTokens}
            className="rounded-full"
          >
            <ArrowDownUp className="h-5 w-5" />
          </Button>
        </div>

        {/* To Token */}
        <div className="space-y-2">
          <Label>To</Label>
          <div className="flex items-center space-x-2">
            <Input
              type="number"
              placeholder="0.0"
              value={amountOut}
              readOnly
              className="text-2xl"
            />
            <Badge variant="outline" className="px-4 py-2">
              {tokenOut.symbol}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Link className="h-3 w-3" />
            {tokenOut.name} • Balance: {isLoadingBalances ? '...' : getTokenBalance(tokenOut.symbol).toFixed(6)}
          </p>
        </div>

        {/* Quote Details */}
        {lastQuote && amountIn && (
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Price Impact</span>
              <span className={priceImpactColor}>
                {priceImpact.toFixed(2)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Minimum Received</span>
              <span>{lastQuote.minimumReceived} {tokenOut.symbol}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fee</span>
              <span>{lastQuote.fee} {tokenIn.symbol}</span>
            </div>
            {mevConfig.enabled && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">MEV Protection</span>
                <Badge variant="default" className="text-xs">Active</Badge>
              </div>
            )}
          </div>
        )}

        {/* Swap Button */}
        <Button
          onClick={handleSwap}
          disabled={!amountIn || parseFloat(amountIn) <= 0 || isQuoting || isSwapping}
          className="w-full"
          size="lg"
        >
          {isQuoting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Getting Quote...
            </>
          ) : isSwapping ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Swapping...
            </>
          ) : (
            'Swap'
          )}
        </Button>
      </Card>

      {/* Security Check Dialog */}
      <Dialog open={showSecurityCheck} onOpenChange={setShowSecurityCheck}>
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain">
          <DialogHeader>
            <DialogTitle>Transaction Security Check</DialogTitle>
          </DialogHeader>
          <TransactionSecurityCheck
            params={{
              type: 'swap',
              tokenIn: tokenIn.symbol,
              tokenOut: tokenOut.symbol,
              amountIn: parseFloat(amountIn),
              amountOut: parseFloat(amountOut),
              slippage: mevConfig.enabled ? mevConfig.maxSlippage : slippage,
            }}
            onProceed={handleConfirmSwap}
            onCancel={() => setShowSecurityCheck(false)}
            autoCheck={true}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};
