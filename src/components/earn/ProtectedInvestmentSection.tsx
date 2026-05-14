import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Shield, TrendingUp } from "lucide-react";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { supabase } from "@/integrations/supabase/client";
import { InvestProtectedModal } from "./InvestProtectedModal";

export const ProtectedInvestmentSection = () => {
  const [investOpen, setInvestOpen] = useState(false);
  const [protectedBalance, setProtectedBalance] = useState(0);
  const [yieldBalance, setYieldBalance] = useState(0);
  const { rate } = useUsdBrlRate();
  const { address } = useUnifiedWallet();

  const fetchBalances = useCallback(async () => {
    if (!address) {
      setProtectedBalance(0);
      setYieldBalance(0);
      return;
    }
    try {
      const { data } = await supabase
        .from('rwa_investments' as any)
        .select('asset, amount_usdc')
        .eq('wallet_address', address)
        .in('asset', ['PROTECTED-MAPLE', 'PROTECTED-ONDO', 'PROTECTED-METEORA']);

      let pBal = 0, yBal = 0;
      if (data) {
        for (const row of data as any[]) {
          if (row.asset === 'PROTECTED-MAPLE' || row.asset === 'PROTECTED-ONDO') pBal += Number(row.amount_usdc) || 0;
          if (row.asset === 'PROTECTED-METEORA') yBal += Number(row.amount_usdc) || 0;
        }
      }
      setProtectedBalance(pBal);
      setYieldBalance(yBal);
    } catch (e) {
      console.warn('[Protected] Balance fetch error:', e);
    }
  }, [address]);

  useEffect(() => { fetchBalances(); }, [fetchBalances]);

  useEffect(() => {
    const handler = () => setTimeout(fetchBalances, 3000);
    window.addEventListener('portfolio-updated', handler);
    return () => window.removeEventListener('portfolio-updated', handler);
  }, [fetchBalances]);

  const totalBalance = protectedBalance + yieldBalance;
  const estimatedYield6m = protectedBalance * 0.025 + yieldBalance * 0.10;
  const estimatedYield1y = protectedBalance * 0.05 + yieldBalance * 0.20;

  const formatBrl = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <>
      <Card className="p-5 space-y-3 border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <h4 className="font-semibold">Investimento Protegido</h4>
          </div>
          <Badge className="bg-primary/15 text-primary border-primary/30 hover:bg-primary/20">
            Exclusivo Whaile
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Ganhe mais sem arriscar tudo. Parte do seu dinheiro fica protegida em ativos estáveis enquanto a outra parte busca rendimentos maiores.
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Proteção:</span> <span className="font-medium">~70% do capital</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">~12-18% a.a.</span></div>
          <div><span className="text-muted-foreground">Estratégia:</span> <span className="font-medium">Mista</span></div>
          <div><span className="text-muted-foreground">Moeda:</span> <span className="font-medium">Dólar (USDC)</span></div>
        </div>

        {totalBalance > 0 && (
          <div className="rounded-lg border bg-muted/50 p-3 space-y-2 text-sm">
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Parte protegida:</span>
                <span className="font-medium">{formatBrl(protectedBalance)} USDC</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Parte rentabilizada:</span>
                <span className="font-medium">{formatBrl(yieldBalance)} USDC</span>
              </div>
            </div>
            <div className="border-t pt-2 space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 6 meses:</span>
                <span className="font-medium text-green-600">+{formatBrl(estimatedYield6m)} USDC</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 1 ano:</span>
                <span className="font-medium text-green-600">+{formatBrl(estimatedYield1y)} USDC</span>
              </div>
              {rate && (
                <div className="flex justify-between text-xs text-muted-foreground pt-1">
                  <span>Equivalente em reais (total):</span>
                  <span>R$ {formatBrl(totalBalance * rate)}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button onClick={() => setInvestOpen(true)} className="flex-1">
            {totalBalance > 0 ? 'Investir mais' : 'Investir agora'}
          </Button>
        </div>
      </Card>

      <InvestProtectedModal open={investOpen} onOpenChange={setInvestOpen} onSuccess={fetchBalances} />
    </>
  );
};
