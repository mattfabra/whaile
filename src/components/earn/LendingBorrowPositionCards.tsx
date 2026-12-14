import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Landmark, ArrowUpRight, ArrowDownLeft, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { resolveInvestedBrl } from "@/utils/investedBasis";
import { useLanguage } from '@/contexts/LanguageContext';
import { intlLocale } from '@/lib/i18n/messages';
import type { AppLocale } from '@/lib/i18n/locale';


const fmtBrl = (n: number, locale: AppLocale) =>
  `R$ ${n.toLocaleString(intlLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtNum = (n: number, locale: AppLocale, dec = 4) =>
  n.toLocaleString(intlLocale(locale), { minimumFractionDigits: Math.min(2, dec), maximumFractionDigits: dec });

const fmtDate = (iso: string | null, locale: AppLocale) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(intlLocale(locale));
};

const TOKEN_LABELS: Record<string, string> = {
  SOL: 'SOL', USDC: 'USDC', USDT: 'USDT', BTC: 'Bitcoin', ETH: 'Ethereum',
};

const TOKEN_APYS: Record<string, number> = {
  SOL: 3, USDC: 8, USDT: 7, BTC: 2, ETH: 2.5,
};

// Lending Position Card

interface LendingPositionCardProps {
  token: string;
  depositedAmount: number;
  depositDate: string | null;
  brlRate: number | null;
  tokenPriceUsd: number;
}

export const LendingPositionCard = ({
  token, depositedAmount, depositDate, brlRate, tokenPriceUsd,
}: LendingPositionCardProps) => {
  const { t, locale } = useLanguage();
  const navigate = useNavigate();
  const { address } = useUnifiedWallet();
  const apy = TOKEN_APYS[token] ?? 5;
  const label = TOKEN_LABELS[token] ?? token;

  // Calculate accumulated yield based on days since deposit
  const daysSinceDeposit = depositDate
    ? Math.max(0, (Date.now() - new Date(depositDate).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const accumulatedYield = depositedAmount * (apy / 100) * (daysSinceDeposit / 365);
  const projectionOneYear = depositedAmount * (apy / 100);

  const yieldUsd = accumulatedYield * tokenPriceUsd;
  const depositedUsd = depositedAmount * tokenPriceUsd;
  // Valor em reais do aporte CONGELADO na primeira vez que vimos a posição —
  // evita que o "Depositado" fique oscilando com preço/câmbio.
  const depositedBrlFrozen = resolveInvestedBrl(
    address,
    `lending:${token}`,
    null,
    brlRate && depositedUsd > 0 ? depositedUsd * brlRate : null,
  );


  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ArrowUpRight className="h-4 w-4 text-primary" />
          <h4 className="font-semibold text-sm">{label}</h4>
        </div>
        <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
          ~{apy}% {t("common.perYear")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-muted-foreground text-xs">{t("earn.deposited")}</span>
          <div className="font-semibold">{fmtNum(depositedAmount, locale)} {label}</div>
          {brlRate && (
            <span className="text-xs text-muted-foreground">~{fmtBrl(depositedBrlFrozen ?? depositedUsd * brlRate, locale)}</span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">{t("common.earningsAccrued")}</span>
          <div className="font-semibold text-success">+{fmtNum(accumulatedYield, locale)} {label}</div>
          {brlRate && (
            <span className="text-xs text-success">+{fmtBrl(yieldUsd * brlRate, locale)}</span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">{t("earn.depositedOn")}</span>
          <div className="font-semibold text-sm">{fmtDate(depositDate, locale)}</div>
        </div>
        <div>
          <span className="text-muted-foreground text-xs">{t("earn.projection1y")}</span>
          <div className="font-semibold text-success">+{fmtNum(projectionOneYear, locale)} {label}</div>
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <Button
          size="sm"
          variant="outline"
          className="flex-1 text-xs"
          onClick={() => navigate('/lending')}
        >
          {t("earn.depositMore")}
        </Button>
        <Button
          size="sm"
          variant="default"
          className="flex-1 text-xs"
          onClick={() => navigate('/lending')}
        >
          {t("common.redeem")}
        </Button>
      </div>
    </Card>
  );
};

// Borrow Position Card

interface BorrowPositionCardProps {
  collateralToken: string;
  collateralAmount: number;
  borrowedToken: string;
  borrowedAmount: number;
  interestRate: number;
  borrowDate: string | null;
  brlRate: number | null;
  collateralPriceUsd: number;
  borrowedPriceUsd: number;
}

export const BorrowPositionCard = ({
  collateralToken, collateralAmount, borrowedToken, borrowedAmount,
  interestRate, borrowDate, brlRate, collateralPriceUsd, borrowedPriceUsd,
}: BorrowPositionCardProps) => {
  const { t, locale } = useLanguage();
  const navigate = useNavigate();
  const collateralLabel = TOKEN_LABELS[collateralToken] ?? collateralToken;
  const borrowedLabel = TOKEN_LABELS[borrowedToken] ?? borrowedToken;

  const daysSinceBorrow = borrowDate
    ? Math.max(0, (Date.now() - new Date(borrowDate).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const accruedInterest = borrowedAmount * (interestRate / 100) * (daysSinceBorrow / 365);
  const totalOwed = borrowedAmount + accruedInterest;

  const collateralValueUsd = collateralAmount * collateralPriceUsd;
  const totalOwedUsd = totalOwed * borrowedPriceUsd;

  // Health ratio: collateral value / total owed
  const healthRatio = totalOwedUsd > 0 ? (collateralValueUsd / totalOwedUsd) * 100 : 100;
  const isAtRisk = healthRatio < 150;

  return (
    <Card className={`p-4 space-y-3 ${isAtRisk ? 'border-destructive/50' : ''}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ArrowDownLeft className="h-4 w-4 text-warning" />
          <h4 className="font-semibold text-sm">{t("earn.loanIn")} {borrowedLabel}</h4>
        </div>
        <span className="text-xs font-bold text-warning bg-warning/10 px-2 py-0.5 rounded-full">
          {fmtNum(interestRate, locale, 1)}% {t("earn.interestShort")}
        </span>
      </div>

      {isAtRisk && (
        <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/10 p-2 rounded">
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>{t("earn.collateralLowWarning")}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-muted-foreground text-xs">{t("earn.collateralDeposited")}</span>
          <div className="font-semibold">{fmtNum(collateralAmount, locale)} {collateralLabel}</div>
          {brlRate && (
            <span className="text-xs text-muted-foreground">~{fmtBrl(collateralValueUsd * brlRate, locale)}</span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">{t("earn.borrowedAmount")}</span>
          <div className="font-semibold">{fmtNum(borrowedAmount, locale)} {borrowedLabel}</div>
        </div>
        <div>
          <span className="text-muted-foreground text-xs">{t("earn.interestAccrued")}</span>
          <div className="font-semibold text-warning">+{fmtNum(accruedInterest, locale)} {borrowedLabel}</div>
        </div>
        <div>
          <span className="text-muted-foreground text-xs">{t("earn.totalToPay")}</span>
          <div className="font-semibold">{fmtNum(totalOwed, locale)} {borrowedLabel}</div>
          {brlRate && (
            <span className="text-xs text-muted-foreground">~{fmtBrl(totalOwedUsd * brlRate, locale)}</span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">{t("earn.borrowedOn")}</span>
          <div className="font-semibold text-sm">{fmtDate(borrowDate, locale)}</div>
        </div>
      </div>

      {/* Simple progress bar for time since borrow */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{t("earn.timeElapsed")}</span>
          <span>{Math.floor(daysSinceBorrow)} {t("earn.days")}</span>
        </div>
        <Progress value={Math.min(100, daysSinceBorrow / 3.65)} className="h-2" />
      </div>

      <Button
        size="sm"
        variant="default"
        className="w-full text-xs"
        onClick={() => navigate('/lending')}
      >
        {t("earn.repayLoan")}
      </Button>
    </Card>
  );
};
