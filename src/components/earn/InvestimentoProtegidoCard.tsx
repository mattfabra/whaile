import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { supabase } from "@/integrations/supabase/client";
import { InvestProtectedModal } from "./InvestProtectedModal";

export const InvestimentoProtegidoCard = () => {
  const [investOpen, setInvestOpen] = useState(false);
  const [protectedBalance, setProtectedBalance] = useState(0);
  const [yieldBalance, setYieldBalance] = useState(0);
  const { rate } = useUsdBrlRate();
  const { address } = useUnifiedWallet();

  const fetchBalances = useCallback(async () => {
    if (!address) {
      setProtectedBalance(0); setYieldBalance(0); return;
    }
    try {
      const { data } = await supabase
        .from("rwa_investments" as any)
        .select("asset, amount_usdc")
        .eq("wallet_address", address)
        .in("asset", ["PROTECTED-MAPLE", "PROTECTED-METEORA", "PROTECTED-ONDO"]);

      let pBal = 0, yBal = 0;
      if (data) {
        for (const row of data as any[]) {
          if (row.asset === "PROTECTED-MAPLE" || row.asset === "PROTECTED-ONDO") {
            pBal += Number(row.amount_usdc) || 0;
          }
          if (row.asset === "PROTECTED-METEORA") yBal += Number(row.amount_usdc) || 0;
        }
      }
      setProtectedBalance(pBal); setYieldBalance(yBal);
    } catch (e) {
      console.warn("[Protected] Balance fetch error:", e);
    }
  }, [address]);

  useEffect(() => { fetchBalances(); }, [fetchBalances]);
  useEffect(() => {
    const handler = () => setTimeout(fetchBalances, 3000);
    window.addEventListener("portfolio-updated", handler);
    return () => window.removeEventListener("portfolio-updated", handler);
  }, [fetchBalances]);

  const totalBalance = protectedBalance + yieldBalance;
  // Blended ~15% target: 70% at 8% + 30% at 18%
  const estimatedYield6m = protectedBalance * 0.04 + yieldBalance * 0.09;
  const estimatedYield1y = protectedBalance * 0.08 + yieldBalance * 0.18;

  const fmt = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
          Maior parte protegida rendendo juros, menor parte turbinando o rendimento.
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Proteção:</span> <span className="font-medium">~70% do capital</span></div>
          <div><span className="text-muted-foreground">Rendimento alvo:</span> <span className="font-medium text-primary">~12–18% a.a.</span></div>
          <div><span className="text-muted-foreground">Estratégia:</span> <span className="font-medium">Mista</span></div>
          <div><span className="text-muted-foreground">Moeda:</span> <span className="font-medium">Dólar (USDC)</span></div>
        </div>

        {totalBalance > 0 && (
          <div className="rounded-lg border bg-muted/50 p-3 space-y-2 text-sm">
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Parte protegida (Renda Fixa):</span>
                <span className="font-medium">{fmt(protectedBalance)} USDC</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Parte rentabilizada (Liquidez):</span>
                <span className="font-medium">{fmt(yieldBalance)} USDC</span>
              </div>
            </div>
            <div className="border-t pt-2 space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 6 meses:</span>
                <span className="font-medium text-green-600">
                  +{fmt(estimatedYield6m)} USDC
                  {rate && <span className="text-muted-foreground"> (~R$ {fmt(estimatedYield6m * rate)})</span>}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 1 ano:</span>
                <span className="font-medium text-green-600">
                  +{fmt(estimatedYield1y)} USDC
                  {rate && <span className="text-muted-foreground"> (~R$ {fmt(estimatedYield1y * rate)})</span>}
                </span>
              </div>
              {rate && (
                <div className="flex justify-between text-xs text-muted-foreground pt-1">
                  <span>Total investido em reais:</span>
                  <span>R$ {fmt(totalBalance * rate)}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button onClick={() => setInvestOpen(true)} className="flex-1">
            {totalBalance > 0 ? "Investir mais" : "Investir agora"}
          </Button>
        </div>
      </Card>

      <InvestProtectedModal open={investOpen} onOpenChange={setInvestOpen} onSuccess={fetchBalances} />
    </>
  );
};
