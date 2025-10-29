import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Minus, Loader2 } from 'lucide-react';
import { useOnchainLiquidity } from '@/hooks/useOnchainLiquidity';
import { Badge } from '@/components/ui/badge';

const MOCK_TOKENS = [
  { address: '0x1234...', symbol: 'WHAI', name: 'Whaile Token' },
  { address: '0x5678...', symbol: 'USDC', name: 'USD Coin' },
];

export const LiquidityInterface = () => {
  const [tokenA, setTokenA] = useState(MOCK_TOKENS[0]);
  const [tokenB, setTokenB] = useState(MOCK_TOKENS[1]);
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [lpAmount, setLpAmount] = useState('');
  const [slippage] = useState(0.5);

  const { addLiquidity, removeLiquidity, isAdding, isRemoving } = useOnchainLiquidity();

  const handleAddLiquidity = async () => {
    if (!amountA || !amountB || parseFloat(amountA) <= 0 || parseFloat(amountB) <= 0) {
      return;
    }

    const success = await addLiquidity({
      tokenA: tokenA.address,
      tokenB: tokenB.address,
      amountA,
      amountB,
      slippage,
    });

    if (success) {
      setAmountA('');
      setAmountB('');
    }
  };

  const handleRemoveLiquidity = async () => {
    if (!lpAmount || parseFloat(lpAmount) <= 0) return;

    const success = await removeLiquidity({
      tokenA: tokenA.address,
      tokenB: tokenB.address,
      lpTokenAmount: lpAmount,
      slippage,
    });

    if (success) {
      setLpAmount('');
    }
  };

  return (
    <Card className="p-6">
      <Tabs defaultValue="add">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="add">
            <Plus className="h-4 w-4 mr-2" />
            Add Liquidity
          </TabsTrigger>
          <TabsTrigger value="remove">
            <Minus className="h-4 w-4 mr-2" />
            Remove Liquidity
          </TabsTrigger>
        </TabsList>

        <TabsContent value="add" className="space-y-6">
          <div className="space-y-4">
            {/* Token A */}
            <div className="space-y-2">
              <Label>Token A</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="number"
                  placeholder="0.0"
                  value={amountA}
                  onChange={(e) => setAmountA(e.target.value)}
                  className="text-lg"
                />
                <Badge variant="outline" className="px-4 py-2">
                  {tokenA.symbol}
                </Badge>
              </div>
            </div>

            {/* Token B */}
            <div className="space-y-2">
              <Label>Token B</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="number"
                  placeholder="0.0"
                  value={amountB}
                  onChange={(e) => setAmountB(e.target.value)}
                  className="text-lg"
                />
                <Badge variant="outline" className="px-4 py-2">
                  {tokenB.symbol}
                </Badge>
              </div>
            </div>

            {/* Pool Info */}
            {amountA && amountB && (
              <div className="p-4 bg-muted rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Price</span>
                  <span>1 {tokenA.symbol} = {(parseFloat(amountB) / parseFloat(amountA)).toFixed(4)} {tokenB.symbol}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Share of Pool</span>
                  <span>~0.1%</span>
                </div>
              </div>
            )}

            <Button
              onClick={handleAddLiquidity}
              disabled={!amountA || !amountB || isAdding}
              className="w-full"
              size="lg"
            >
              {isAdding ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Adding Liquidity...
                </>
              ) : (
                'Add Liquidity'
              )}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="remove" className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>LP Tokens to Remove</Label>
              <Input
                type="number"
                placeholder="0.0"
                value={lpAmount}
                onChange={(e) => setLpAmount(e.target.value)}
                className="text-lg"
              />
              <p className="text-xs text-muted-foreground">
                Balance: 0.00 LP
              </p>
            </div>

            {lpAmount && parseFloat(lpAmount) > 0 && (
              <div className="p-4 bg-muted rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">You will receive</span>
                </div>
                <div className="flex justify-between">
                  <span>{tokenA.symbol}</span>
                  <span>~{lpAmount} {tokenA.symbol}</span>
                </div>
                <div className="flex justify-between">
                  <span>{tokenB.symbol}</span>
                  <span>~{lpAmount} {tokenB.symbol}</span>
                </div>
              </div>
            )}

            <Button
              onClick={handleRemoveLiquidity}
              disabled={!lpAmount || isRemoving}
              className="w-full"
              size="lg"
              variant="destructive"
            >
              {isRemoving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Removing Liquidity...
                </>
              ) : (
                'Remove Liquidity'
              )}
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </Card>
  );
};
