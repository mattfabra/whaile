import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings } from 'lucide-react';

interface SlippageControlProps {
  value: number;
  onChange: (value: number) => void;
  showAdvanced?: boolean;
}

const PRESET_SLIPPAGES = [0.1, 0.5, 1.0, 3.0];

export const SlippageControl = ({
  value,
  onChange,
  showAdvanced = true
}: SlippageControlProps) => {
  const [isCustom, setIsCustom] = useState(!PRESET_SLIPPAGES.includes(value));
  const [customValue, setCustomValue] = useState(value.toString());

  const handlePresetClick = (preset: number) => {
    setIsCustom(false);
    onChange(preset);
  };

  const handleCustomChange = (val: string) => {
    setCustomValue(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num >= 0 && num <= 50) {
      onChange(num);
    }
  };

  const getWarningLevel = (slippage: number): 'safe' | 'warning' | 'danger' => {
    if (slippage <= 1) return 'safe';
    if (slippage <= 5) return 'warning';
    return 'danger';
  };

  const warningLevel = getWarningLevel(value);

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Settings className="h-4 w-4" />
          <Label>Slippage Tolerance</Label>
        </div>
        <Badge
          variant={warningLevel === 'safe' ? 'default' : 'destructive'}
        >
          {value}%
        </Badge>
      </div>

      {/* Preset Buttons */}
      <div className="grid grid-cols-4 gap-2">
        {PRESET_SLIPPAGES.map((preset) => (
          <Button
            key={preset}
            variant={!isCustom && value === preset ? 'default' : 'outline'}
            size="sm"
            onClick={() => handlePresetClick(preset)}
          >
            {preset}%
          </Button>
        ))}
      </div>

      {/* Custom Input */}
      {showAdvanced && (
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Custom Slippage</Label>
          <div className="flex items-center space-x-2">
            <Input
              type="number"
              value={customValue}
              onChange={(e) => {
                setIsCustom(true);
                handleCustomChange(e.target.value);
              }}
              onFocus={() => setIsCustom(true)}
              placeholder="0.5"
              min="0"
              max="50"
              step="0.1"
              className="flex-1"
            />
            <span className="text-sm text-muted-foreground">%</span>
          </div>
        </div>
      )}

      {/* Warning Messages */}
      {warningLevel === 'warning' && (
        <p className="text-xs text-warning">
          ⚠️ High slippage tolerance may result in unfavorable trade execution
        </p>
      )}
      {warningLevel === 'danger' && (
        <p className="text-xs text-destructive">
          🚨 Very high slippage - you may lose a significant amount of funds!
        </p>
      )}
      {warningLevel === 'safe' && value < 0.5 && (
        <p className="text-xs text-muted-foreground">
          ℹ️ Low slippage may cause transaction failures on volatile pairs
        </p>
      )}
    </Card>
  );
};
