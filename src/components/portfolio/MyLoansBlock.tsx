/**
 * MyLoansBlock — "Meus Empréstimos Ativos" no Personal Portfolio.
 *
 * Mostra posições on-chain de Kamino: depósitos (lending) e dívidas (borrow).
 * Clique navega para /lending (lending tab) ou /lending?tab=borrow.
 */
import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HandCoins, ChevronRight, Wallet } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useKaminoLendingPositions, LENDING_DUST_USD } from "@/hooks/lending/useKaminoLendingPositions";
import { useKaminoBorrowPositions } from "@/hooks/lending/useKaminoBorrowPositions";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useLiveApyRates } from "@/hooks/useLiveApyRates";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

const fmt = (n: number, d = 2) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: d });

// APY exibido vem da mesma fonte ao vivo usada na tela "Emprestar".

export const MyLoansBlock: React.FC = () => {
  const { address } = useUnifiedWallet();
  const navigate = useNavigate();
  const { rate: brlRate } = useUsdBrlRate();
  const { positions: lendingPositions } = useKaminoLendingPositions(address);
  const { snapshot } = useKaminoBorrowPositions(address);
  const { getPriceBySymbol } = useCryptoPrices();
  const liveApy = useLiveApyRates();

  const borrows = snapshot.borrows.filter((b) => b.amount > 0);
  const usdValue = (token: string, amount: number, fallbackUsd?: number) => {
    const price = Number(getPriceBySymbol(token)?.price) || (token === "USDC" || token === "USDT" ? 1 : 0);
    if (price && price > 0) return amount * price;
    if (fallbackUsd && fallbackUsd > 0) return fallbackUsd;
    return amount;
  };

  const deposits = lendingPositions.filter(
    (d) => d.amount > 0 && usdValue(d.token, d.amount, d.valueUsd) >= LENDING_DUST_USD,
  );

  if (deposits.length === 0 && borrows.length === 0) return null;

  const fmtMoney = (usd: number) =>
    brlRate ? `R$ ${fmt(usd * brlRate)}` : `$ ${fmt(usd)}`;

  return (
    <Card className="bg-card shadow-md border-green-800/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <HandCoins className="h-4 w-4 text-primary" />
          Meus Empréstimos Ativos
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {deposits.map((d) => {
          const apy = ({ USDC: liveApy.lending.usdc, USDT: liveApy.lending.usdt, SOL: liveApy.lending.sol } as Record<string, number>)[d.token] ?? 0;
          return (
            <div
              key={`lend-${d.token}`}
              className="flex items-center justify-between rounded-lg border p-3 cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => navigate("/lending?tab=lending")}
              role="button"
              aria-label={`Abrir empréstimo de ${d.token}`}
            >
              <div className="min-w-0">
                <p className="font-medium text-sm">Emprestando {d.token}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {fmt(d.amount, 6)} {d.token} • {apy.toFixed(1)}% a.a.
                </p>
                {d.principalKnown && d.earningsAmount > 0 && (
                  <p className="text-[11px] text-success mt-0.5">
                    Já rendeu +{fmt(d.earningsAmount, 6)} {d.token} ({fmtMoney(usdValue(d.token, d.earningsAmount))})
                  </p>
                )}
                <p className="text-[11px] text-muted-foreground mt-0.5">Resgatável a qualquer momento</p>
              </div>
              <div className="text-right shrink-0 ml-3 flex items-center gap-2">
                <div>
                  <p className="font-semibold text-sm">{fmtMoney(usdValue(d.token, d.amount, d.valueUsd))}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>
          );
        })}

        {borrows.map((b) => (
          <div
            key={`borrow-${b.token}`}
            className="flex items-center justify-between rounded-lg border p-3 cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => navigate("/lending?tab=borrow")}
            role="button"
            aria-label={`Abrir dívida de ${b.token}`}
          >
            <div className="min-w-0">
              <p className="font-medium text-sm flex items-center gap-1">
                <Wallet className="h-3 w-3" /> Dívida em {b.token}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {fmt(b.amount, 6)} {b.token}
                {snapshot.healthFactor != null && (
                  <> • HF {fmt(snapshot.healthFactor, 2)}</>
                )}
              </p>
            </div>
            <div className="text-right shrink-0 ml-3 flex items-center gap-2">
              <p className="font-semibold text-sm text-destructive">
                -{fmtMoney(usdValue(b.token, b.amount, b.valueUsd))}
              </p>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
