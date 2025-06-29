
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, TrendingUp, TrendingDown } from "lucide-react";
import { Spinner } from "../ui/spinner";
import { formatDecimal } from "@/lib/utils";

interface PortfolioValueHeaderProps {
  portfolioValue: number;
  portfolioChange: number;
  onRefresh: () => void;
  isLoading: boolean;
  formattedPortfolioValue: string;
  availableValue?: number;
  formattedAvailableValue?: string;
  lockedValue?: number;
}

const formatBrazilianCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).replace('R$', '$');
};

export const PortfolioValueHeader: React.FC<PortfolioValueHeaderProps> = ({
  portfolioValue,
  portfolioChange,
  onRefresh,
  isLoading,
  formattedPortfolioValue,
  availableValue = 0,
  formattedAvailableValue,
  lockedValue = 0
}) => {
  const isPositiveChange = portfolioChange >= 0;
  const hasLockedValue = lockedValue > 0;

  return (
    <Card className="bg-card shadow-lg border-green-800/20 mb-6">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Portfolio Value</CardTitle>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onRefresh}
            disabled={isLoading}
            className="h-7 px-2"
          >
            {isLoading ? (
              <Spinner className="h-3 w-3 mr-1" />
            ) : (
              <RefreshCw className="h-3 w-3 mr-1" />
            )}
            <span className="text-xs">Refresh</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Main Portfolio Value */}
          <div className="text-center">
            <div className="text-3xl font-bold text-primary mb-1">
              {formattedPortfolioValue}
            </div>
            <div className="flex items-center justify-center space-x-2">
              {isPositiveChange ? (
                <TrendingUp className="h-4 w-4 text-green-500" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500" />
              )}
              <span className={`text-sm font-medium ${isPositiveChange ? 'text-green-500' : 'text-red-500'}`}>
                {isPositiveChange ? '+' : ''}{portfolioChange.toFixed(2)}% (24h)
              </span>
            </div>
          </div>

          {/* Available vs Locked Breakdown */}
          {hasLockedValue && (
            <div className="border-t pt-3">
              <div className="text-xs text-muted-foreground mb-2 text-center">
                Breakdown de Saldo:
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border border-border/40 hover:border-border/60 transition-all duration-200 bg-transparent">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">💰</span>
                    <span className="text-sm font-medium text-foreground">Disponível</span>
                  </div>
                  <div className="text-lg font-bold">
                    {formattedAvailableValue || formatBrazilianCurrency(availableValue)}
                  </div>
                </div>
                
                <div className="p-4 rounded-xl border border-border/40 hover:border-border/60 transition-all duration-200 bg-transparent">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">🔒</span>
                    <span className="text-sm font-medium text-foreground">Bloqueado</span>
                  </div>
                  <div className="text-lg font-bold">
                    {formatBrazilianCurrency(lockedValue)}
                  </div>
                </div>
              </div>
              
              <div className="mt-2 text-center">
                <Badge variant="outline" className="text-xs">
                  Disponível: {((availableValue / portfolioValue) * 100).toFixed(1)}% | 
                  Bloqueado: {((lockedValue / portfolioValue) * 100).toFixed(1)}%
                </Badge>
              </div>
            </div>
          )}

          {/* Information note when there's locked value */}
          {hasLockedValue && (
            <div className="text-center">
              <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md">
                🔒 Valores bloqueados incluem ativos em staking, empréstimos ou financiamentos ativos.
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
