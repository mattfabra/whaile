/**
 * MyLoansBlock — "Meus Empréstimos Ativos" no Personal Portfolio.
 *
 * Mostra posições on-chain de Kamino: depósitos (lending) e dívidas (borrow).
 * Clique navega para /lending (lending tab) ou /lending?tab=borrow.
 */
import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { HandCoins, ChevronRight, Wallet } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useKaminoLendingPositions } from "@/hooks/lending/useKaminoLendingPositions";
import { useKaminoBorrowPositions } from "@/hooks/lending/useKaminoBorrowPositions";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useLiveApyRates } from "@/hooks/useLiveApyRates";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useJupiterEarn } from '@/hooks/rwa/useJupiterEarn';
import { useKaminoJlp } from '@/hooks/lending/useKaminoJlp';
import { useJupiterLendingBasis } from '@/hooks/positions/useJupiterLendingBasis';
import { CryptoLogo } from '@/components/common/CryptoLogo';

const fmt = (n: number, d = 2) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: Math.min(2, d), maximumFractionDigits: d });

// APY exibido vem da mesma fonte ao vivo usada na tela "Emprestar".

export const MyLoansBlock: React.FC = () => {
  const { address } = useUnifiedWallet();
  const navigate = useNavigate();
  const { rate: brlRate } = useUsdBrlRate();
  const { positions: lendingPositions } = useKaminoLendingPositions(address);
  const { snapshot } = useKaminoBorrowPositions(address);
  const { getPriceBySymbol } = useCryptoPrices();
  const liveApy = useLiveApyRates();
  const jupiter = useJupiterEarn();
  const jupiterBasis = useJupiterLendingBasis(address, jupiter.position);
  const jlp = useKaminoJlp();
  const isolated = [
    { key: 'jupiter-earn-usdc-main', name: 'Jupiter Lend', position: jupiter.position },
    { key: 'kamino-lending-usdc-jlp', name: 'Kamino JLP', position: jlp.position },
  ].filter(p => p.position && Number(p.position.assets) > 0);

  const borrows = snapshot.borrows.filter((b) => b.amount > 0);
  const usdValue = (token: string, amount: number, fallbackUsd?: number) => {
    const price = Number(getPriceBySymbol(token)?.price) || (token === "USDC" || token === "USDT" ? 1 : 0);
    if (price && price > 0) return amount * price;
    if (fallbackUsd && fallbackUsd > 0) return fallbackUsd;
    return amount;
  };

  const deposits = lendingPositions.filter((d) => d.amount > 0);

  if (deposits.length === 0 && borrows.length === 0 && isolated.length === 0) return null;

  const fmtMoney = (usd: number) =>
    brlRate ? `R$ ${fmt(usd * brlRate)}` : `$ ${fmt(usd)}`;

  return (
    <Card className="bg-card shadow-md border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-start gap-2">
          <HandCoins className="mt-1 h-4 w-4 shrink-0 text-primary" />
          Meus Empréstimos Ativos
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {isolated.map(p => {
          const amount = Number(p.position?.assets ?? 0) / 1e6;
          const price = getPriceBySymbol('USDC')?.price;
          const basis = p.key === 'jupiter-earn-usdc-main' ? jupiterBasis.data : null;
          return <Button key={p.key} variant="ghost" className="h-auto w-full items-start justify-between gap-2 whitespace-normal px-0 py-3 text-left" onClick={() => navigate(`/lending?tab=lending&product=${p.key}`)}>
            <span className="flex min-w-0 flex-1 items-start gap-2">
              <CryptoLogo symbol={p.key === 'jupiter-earn-usdc-main' ? 'jlUSDC' : 'KMNO'} size="lg" />
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block font-medium">Emprestando USDC · {p.name}</span>
                <span className="block text-xs text-muted-foreground">{fmt(amount, 6)} USDC · {p.position?.annualRate != null ? `${fmt(p.position.annualRate, 1)}% a.a.` : 'Taxa indisponível'}</span>
                <span className="block font-semibold tabular-nums">Valor atual: {price ? fmtMoney(amount * price) : 'Indisponível'}</span>
                {p.key === 'jupiter-earn-usdc-main' && <>
                  <span className="block text-xs text-muted-foreground">{basis?.principal != null ? `Principal: ${fmt(basis.principal, 6)} USDC` : 'Principal: histórico completo indisponível'}</span>
                  <span className={`block text-xs ${basis?.earningsAmount != null && basis.earningsAmount >= 0 ? 'text-success' : 'text-muted-foreground'}`}>{basis?.earningsAmount != null ? `Rendimento acumulado: ${fmt(basis.earningsAmount, 6)} USDC${price ? ` (${fmtMoney(basis.earningsAmount * price)})` : ''}` : 'Rendimento acumulado indisponível'}</span>
                  <span className="block text-xs text-muted-foreground">{basis?.daysActive != null && basis.firstDepositAt ? `Ativo há ${basis.daysActive} ${basis.daysActive === 1 ? 'dia' : 'dias'} · desde ${new Date(basis.firstDepositAt).toLocaleDateString('pt-BR')}` : 'Data do depósito indisponível'}</span>
                  {basis?.earningsAmount != null && brlRate && <span className="block text-xs text-muted-foreground">Conversão pelo câmbio atual, sem incluir variação cambial.</span>}
                </>}
              </span>
            </span>
            <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
          </Button>;
        })}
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
