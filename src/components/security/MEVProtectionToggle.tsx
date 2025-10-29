import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Shield, Zap, Lock } from 'lucide-react';
import { useMEVProtection } from '@/hooks/useMEVProtection';
import { Badge } from '@/components/ui/badge';

export const MEVProtectionToggle = () => {
  const { config, updateConfig } = useMEVProtection();

  return (
    <Card className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Shield className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold">MEV Protection</h3>
            <p className="text-sm text-muted-foreground">
              Protect your trades from frontrunning
            </p>
          </div>
        </div>
        <Switch
          checked={config.enabled}
          onCheckedChange={(enabled) => updateConfig({ enabled })}
        />
      </div>

      {config.enabled && (
        <div className="space-y-6 pt-4 border-t">
          {/* Max Slippage */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Max Slippage Tolerance</Label>
              <Badge variant="outline">{config.maxSlippage}%</Badge>
            </div>
            <Slider
              value={[config.maxSlippage]}
              onValueChange={([maxSlippage]) => updateConfig({ maxSlippage })}
              min={0.1}
              max={5}
              step={0.1}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Lower slippage = better protection but may fail on volatile pairs
            </p>
          </div>

          {/* Split Large Trades */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Zap className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label>Split Large Trades</Label>
                <p className="text-xs text-muted-foreground">
                  Automatically split trades &gt; ${config.minTradeSize.toLocaleString()}
                </p>
              </div>
            </div>
            <Switch
              checked={config.splitLargeTrades}
              onCheckedChange={(splitLargeTrades) => updateConfig({ splitLargeTrades })}
            />
          </div>

          {/* Private RPC */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Lock className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label>Private RPC</Label>
                <p className="text-xs text-muted-foreground">
                  Use private mempool to hide transactions
                </p>
              </div>
            </div>
            <Switch
              checked={config.usePrivateRPC}
              onCheckedChange={(usePrivateRPC) => updateConfig({ usePrivateRPC })}
            />
          </div>
        </div>
      )}

      {!config.enabled && (
        <div className="pt-4 border-t">
          <p className="text-sm text-muted-foreground">
            ⚠️ Without MEV protection, your trades may be frontrun, resulting in worse prices.
          </p>
        </div>
      )}
    </Card>
  );
};
