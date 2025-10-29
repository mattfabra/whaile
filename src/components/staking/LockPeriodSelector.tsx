import { Card } from '@/components/ui/card';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LockPeriod {
  id: number;
  days: number;
  multiplier: number;
  apy: number;
  label: string;
}

interface LockPeriodSelectorProps {
  periods: LockPeriod[];
  selected: number;
  onSelect: (id: number) => void;
}

export const LockPeriodSelector = ({ periods, selected, onSelect }: LockPeriodSelectorProps) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {periods.map((period) => (
        <Card
          key={period.id}
          className={cn(
            'relative p-4 cursor-pointer transition-all hover:scale-105',
            selected === period.id
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50'
          )}
          onClick={() => onSelect(period.id)}
        >
          {selected === period.id && (
            <div className="absolute top-2 right-2">
              <div className="bg-primary rounded-full p-1">
                <Check className="h-3 w-3 text-primary-foreground" />
              </div>
            </div>
          )}
          
          <div className="space-y-2">
            <div className="text-2xl font-bold text-foreground">
              {period.days}
            </div>
            <div className="text-sm text-muted-foreground">dias</div>
            
            <div className="pt-2 border-t border-border space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Mult.</span>
                <span className="font-semibold text-primary">
                  {period.multiplier}x
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">APY</span>
                <span className="font-semibold text-accent">
                  {period.apy}%
                </span>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
