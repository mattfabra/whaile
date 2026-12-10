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
import { useLanguage } from "@/contexts/LanguageContext";

const fmt = (n: number, d = 2) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: Math.min(2, d), maximumFractionDigits: d });

// APY exibido vem da mesma fonte ao vivo usada na tela "Emprestar".

export const MyLoansBlock: React.FC = () => {  const { t } = useLanguage();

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
      <CardHeader className="px-3 pb-1.5 pt-3 sm:px-4 sm:pb-2 sm:pt-4">
        <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
          <HandCoins className="h-4 w-4 shrink-0 text-primary" />
          {t("portfolio.myActiveLoans")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5 px-3 pb-3 sm:space-y-2 sm:px-4 sm:pb-4">
        {isolated.map(p => {
          const basis = p.key === 'jupiter-earn-usdc-main' ? jupiterBasis.data : null;
          const gainReliable = Boolean(
            basis
            && Number.isFinite(basis.principal as number)
            && (basis.principal as number) > 0
            && basis.firstDepositAt
            && Number.isFinite(basis.earningsAmount as number),
          );
          return <LendRow key={p.key} label={`Emprestei USDC · ${p.name}`} logo={p.key === 'jupiter-earn-usdc-main' ? 'jlUSDC' : 'KMNO'}
            token="USDC" amount={Number(p.position?.assets ?? 0) / 1e6} apy={p.position?.annualRate ?? null}
            price={Number(getPriceBySymbol('USDC')?.price) || null}
            earnings={gainReliable ? (basis?.earningsAmount ?? null) : null}
            brlRate={brlRate} onClick={() => navigate(`/lending?tab=lending&product=${p.key}`)} />;
        })}
        {deposits.map((d) => {
          const apy = ({ USDC: liveApy.lending.usdc, USDT: liveApy.lending.usdt, SOL: liveApy.lending.sol } as Record<string, number>)[d.token] ?? 0;
          const price = usdValue(d.token, 1) || null;
          // Kamino: só visual do card; lógica de principal permanece no hook existente.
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
    <button type="button" onClick={onClick} aria-label={label} className="flex w-full items-center gap-2 rounded-2xl bg-muted/40 px-2.5 py-2 text-left transition-colors hover:bg-muted/70 sm:gap-3 sm:px-3 sm:py-2.5">
      <CryptoLogo symbol={logo} size="sm" className="sm:hidden" />
      <CryptoLogo symbol={logo} size="md" className="hidden sm:block" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11px] text-muted-foreground sm:text-xs">{label}{apy ? ` · ${fmt(apy, 1)}% a.a.` : ''}</span>
        <span className="flex items-baseline justify-between gap-x-2 whitespace-nowrap text-sm font-semibold text-foreground">
          <LiveNumber value={live} decimals={8} suffix={token} />
          {valueUsd != null && (brlRate ? <LiveNumber value={valueUsd * brlRate} decimals={2} prefix="R$" /> : <LiveNumber value={valueUsd} decimals={2} prefix="$" />)}
        </span>
        {liveEarnings != null && price && liveEarnings * price >= 0.005 && (
          <span className="block text-[11px] font-medium text-success sm:text-xs">+${fmt(liveEarnings * price)}</span>
        )}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );
};
