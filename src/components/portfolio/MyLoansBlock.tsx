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
import { useKaminoLendingPositions } from "@/hooks/lending/useKaminoLendingPositions";
import { useKaminoBorrowPositions } from "@/hooks/lending/useKaminoBorrowPositions";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useLiveApyRates } from "@/hooks/useLiveApyRates";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useJupiterEarn } from '@/hooks/rwa/useJupiterEarn';
import { useKaminoJlp } from '@/hooks/lending/useKaminoJlp';
import { useJupiterLendingBasis } from '@/hooks/positions/useJupiterLendingBasis';
import { CryptoLogo } from '@/components/common/CryptoLogo';
import { LiveNumber, useLiveAccrual } from './LiveLendAmount';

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
    <Card className="rounded-3xl bg-card shadow-md border-border">
      <CardHeader className="px-4 pb-2 pt-4">
        <CardTitle className="text-base flex items-center gap-2">
          <HandCoins className="h-4 w-4 shrink-0 text-primary" />
          Meus Empréstimos Ativos
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 px-4 pb-4">
        {isolated.map(p => {
          const basis = p.key === 'jupiter-earn-usdc-main' ? jupiterBasis.data : null;
          return <LendRow key={p.key} label={`Emprestei USDC · ${p.name}`} logo={p.key === 'jupiter-earn-usdc-main' ? 'jlUSDC' : 'KMNO'}
            token="USDC" amount={Number(p.position?.assets ?? 0) / 1e6} apy={p.position?.annualRate ?? null}
            price={Number(getPriceBySymbol('USDC')?.price) || null} earnings={basis?.earningsAmount ?? null}
            brlRate={brlRate} onClick={() => navigate(`/lending?tab=lending&product=${p.key}`)} />;
        })}
        {deposits.map((d) => {
          const apy = ({ USDC: liveApy.lending.usdc, USDT: liveApy.lending.usdt, SOL: liveApy.lending.sol } as Record<string, number>)[d.token] ?? 0;
          const price = usdValue(d.token, 1) || null;
          return <LendRow key={`lend-${d.token}`} label={`Emprestei ${d.token} · Kamino`} logo={d.token} token={d.token}
            amount={d.amount} apy={apy} price={price} earnings={d.principalKnown ? d.earningsAmount : null}
            brlRate={brlRate} onClick={() => navigate("/lending?tab=lending")} />;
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

const LendRow: React.FC<{ label: string; logo: string; token: string; amount: number; apy: number | null; price: number | null; earnings: number | null; brlRate: number | null | undefined; onClick: () => void }> = ({ label, logo, token, amount, apy, price, earnings, brlRate, onClick }) => {
  const live = useLiveAccrual(amount, apy);
  const liveEarnings = earnings != null ? earnings + Math.max(0, live - amount) : null;
  const valueUsd = price ? live * price : null;
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex w-full items-center gap-3 rounded-2xl bg-muted/40 px-3 py-2.5 text-left transition-colors hover:bg-muted/70">
      <CryptoLogo symbol={logo} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs text-muted-foreground">{label}{apy ? ` · ${fmt(apy, 1)}% a.a.` : ''}</span>
        <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm font-semibold text-foreground">
          <LiveNumber value={live} decimals={6} suffix={token} />
          {valueUsd != null && (brlRate ? <LiveNumber value={valueUsd * brlRate} decimals={2} prefix="R$" /> : <LiveNumber value={valueUsd} decimals={2} prefix="$" />)}
        </span>
        {liveEarnings != null && price && liveEarnings * price >= 0.005 && (
          <span className="block text-xs font-medium text-success">+${fmt(liveEarnings * price)}</span>
        )}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );
};
