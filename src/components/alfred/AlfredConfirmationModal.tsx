import { displayAssetText, displayAssetTicker } from "@/lib/assetDisplay";
import React, { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import { ConfirmationData } from "@/hooks/useAlfredChat";
import { Check, X, AlertTriangle } from "lucide-react";
import { useAlfredWhatsApp } from "@/hooks/useAlfredWhatsApp";
import {
  confirmDetailLabel,
  isLongConfirmValue,
  parseThemeBasketLegs,
  visibleConfirmDetails,
} from "@/components/alfred/confirmationDetails";
import { ConfirmDistortionWave, useConfirmWave } from "@/components/ui/confirm-distortion-wave";
import { useLanguage } from "@/contexts/LanguageContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { intlLocale } from "@/lib/i18n/messages";

const TIMEOUT_MS = 90000;

interface Props {
  data: ConfirmationData;
  onConfirm: () => void;
  onCancel: () => void;
  isExecuting?: boolean;
}

const OPERATION_KEYS: Record<string, MessageKey> = {
  swap: "confirm.op.swap",
  theme_basket: "confirm.op.theme_basket",
  staking: "confirm.op.staking",
  farming: "confirm.op.farming",
  liquidez: "confirm.op.liquidez",
  liquidez_resgate: "confirm.op.liquidez_resgate",
  resgate_liquidez: "confirm.op.liquidez_resgate",
  renda_real: "confirm.op.renda_real",
  renda_real_resgate: "confirm.op.renda_real_resgate",
  emprestar: "confirm.op.emprestar",
  emprestar_resgate: "confirm.op.emprestar_resgate",
  pegar_emprestado: "confirm.op.pegar_emprestado",
  pagar_emprestimo: "confirm.op.pagar_emprestimo",
  adicionar_garantia: "confirm.op.adicionar_garantia",
  transfer: "confirm.op.transfer",
  unstaking: "confirm.op.unstaking",
};

function fmtAmt(n: number, digits = 4, locale = "pt-BR") {
  return n.toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

function DetailRow({
  label,
  value,
  warn = false,
}: {
  label: string;
  value: React.ReactNode;
  warn?: boolean;
}) {
  const text = typeof value === "string" || typeof value === "number" ? String(value) : null;
  const stacked = text ? isLongConfirmValue(text) : false;
  const valueClass = warn ? "text-warning" : "text-foreground";

  if (stacked) {
    return (
      <div className="min-w-0 space-y-0.5">
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className={`break-words text-sm font-medium leading-snug ${valueClass}`}>{value}</div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className={`min-w-0 break-words text-right font-medium ${valueClass}`}>{value}</span>
    </div>
  );
}

function ThemeBasketReview({ details }: { details: Record<string, unknown> }) {
  const { locale, t } = useLanguage();
  const numberLocale = intlLocale(locale);
  const legs = parseThemeBasketLegs(details);
  const paySymbol = String(details.pagarCom || "").trim() || "USDC";
  const tema = String(details.tema || "").trim();
  const total = String(details.total || "").trim();
  const aviso = String(details.aviso || "").trim();
  const assinatura = String(details.assinatura || "").trim();

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-lg bg-muted p-3 text-sm">
        {tema ? <DetailRow label={t("confirm.theme")} value={tema} /> : null}
        <DetailRow label={t("confirm.payWith")} value={paySymbol} />
        {total ? <DetailRow label={t("confirm.total")} value={total} /> : null}
      </div>

      <div className="overflow-hidden rounded-lg bg-muted">
        <div className="border-b border-border/50 px-3 py-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {t("confirm.allocation")}
        </div>
        {legs.length ? (
          <ul className="divide-y divide-border/40">
            {legs.map((leg) => (
              <li
                key={leg.symbol}
                className="flex min-w-0 items-center justify-between gap-3 px-3 py-2.5 text-sm"
              >
                <span className="min-w-0 truncate font-medium text-foreground">
                  {displayAssetTicker(leg.symbol)}
                  {leg.weightPct != null ? (
                    <span className="ml-1.5 font-normal text-muted-foreground">
                      {leg.weightPct.toLocaleString(numberLocale, { maximumFractionDigits: 1 })}%
                    </span>
                  ) : null}
                </span>
                {leg.fromAmount != null ? (
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    ~{fmtAmt(leg.fromAmount, 4, numberLocale)} {paySymbol}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-3 py-2.5 text-xs text-muted-foreground">{t("confirm.noLegs")}</p>
        )}
      </div>

      <div className="rounded-lg border border-border/60 px-3 py-2 text-xs text-muted-foreground">
        {assinatura.includes("Jito") || assinatura.includes("signAll")
          ? t("confirm.jitoApproval")
          : assinatura || t("confirm.walletApproval")}
      </div>

      {aviso ? <p className="text-xs leading-relaxed text-muted-foreground">{aviso}</p> : null}
    </div>
  );
}

// Banner explicativo p/ evitar confusão entre os 3 produtos Kamino
function getKaminoProductBanner(
  operation: string,
  details: Record<string, any>,
  t: (key: MessageKey) => string,
): { title: string; subtitle: string; tone: "yield" | "collateral" | "borrow" } | null {
  if (operation === "renda_real" || operation === "renda_real_resgate") {
    const product = String(details?.product || "").toLowerCase();
    if (product === "kamino") {
      return {
        title: t("confirm.kaminoYieldTitle"),
        subtitle: t("confirm.kaminoYieldSub"),
        tone: "yield",
      };
    }
    if (product === "maple") return { title: t("confirm.mapleTitle"), subtitle: t("confirm.mapleSub"), tone: "yield" };
    if (product === "protected") return { title: t("confirm.protectedTitle"), subtitle: t("confirm.protectedSub"), tone: "yield" };
  }
  if (operation === "emprestar" || operation === "emprestar_resgate") {
    return {
      title: t("confirm.collateralTitle"),
      subtitle: t("confirm.collateralSub"),
      tone: "collateral",
    };
  }
  if (operation === "pegar_emprestado" || operation === "pagar_emprestimo" || operation === "adicionar_garantia") {
    return {
      title: t("confirm.borrowTitle"),
      subtitle: t("confirm.borrowSub"),
      tone: "borrow",
    };
  }
  return null;
}

export function AlfredConfirmationModal({ data, onConfirm, onCancel, isExecuting = false }: Props) {
  const { t } = useLanguage();
  const opKey = OPERATION_KEYS[data.operation];
  const label = opKey ? t(opKey) : data.operation;
  const { sendOperationNotification, hasWhatsApp } = useAlfredWhatsApp();
  const { isPrivyConnected } = useUnifiedWallet();
  const [timeoutReached, setTimeoutReached] = useState(false);
  const [hasCompleted, setHasCompleted] = useState(false);
  // Guard: ignore inherited isExecuting=true during the first 300ms after mount,
  // so a fresh proposal never opens stuck in "Processando" because the previous
  // operation's setIsExecuting(false) hadn't propagated yet.
  const [readyToTrack, setReadyToTrack] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const details = (data.details || {}) as Record<string, unknown>;
  const isBasket = data.operation === "theme_basket";
  const visibleRows = visibleConfirmDetails(details, data.operation);

  // Reset transient flags whenever a new proposal arrives (id-based when available)
  useEffect(() => {
    setHasCompleted(false);
    setTimeoutReached(false);
    setReadyToTrack(false);
    const timer = setTimeout(() => setReadyToTrack(true), 500);
    return () => clearTimeout(timer);
  }, [data.id, data.summary, data.operation]);

  const effectiveExecuting = readyToTrack && isExecuting;

  useEffect(() => {
    if (effectiveExecuting) {
      setTimeoutReached(false);
      timeoutRef.current = setTimeout(() => setTimeoutReached(true), TIMEOUT_MS);
    } else {
      setTimeoutReached(false);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    }
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [effectiveExecuting]);

  const runConfirm = () => {
    setHasCompleted(true);
    onConfirm();
    if (hasWhatsApp) {
      const msg = `${t("confirm.waSent").replace("{label}", label)}\n${data.summary}`;
      sendOperationNotification(msg);
    }
  };
  const { active: waveActive, buttonRef: confirmBtnRef, trigger: triggerConfirmWave } = useConfirmWave(runConfirm);

  return (
    <Dialog open onOpenChange={(open) => {
      if (!open && !effectiveExecuting && !hasCompleted) onCancel();
    }}>
      <DialogContent className="max-w-sm mx-auto overflow-x-hidden">
        <ConfirmDistortionWave
          active={waveActive || effectiveExecuting}
          className="bg-background"
          revealedContent={
            <div className="flex min-h-[12rem] flex-col items-center justify-center gap-2 bg-background p-6 text-center">
              <p className="text-sm font-medium text-foreground">{isPrivyConnected ? t("confirm.signingTitle") : t("confirm.openingSign")}</p>
              <p className="text-xs text-muted-foreground">{isPrivyConnected ? t("confirm.signingNote") : t("confirm.confirmInPrivy")}</p>
            </div>
          }
          overlay={
            <DialogFooter className="static mx-0 mb-0 mt-2 flex shrink-0 gap-2 bg-background p-0 backdrop-blur-none">
              <Button variant="outline" onClick={onCancel} className="flex-1" disabled={(effectiveExecuting || waveActive) && !timeoutReached}>
                <X className="mr-1 h-4 w-4" /> {t("common.cancel")}
              </Button>
              <Button
                ref={confirmBtnRef}
                onClick={triggerConfirmWave}
                className="flex-1"
                disabled={effectiveExecuting || waveActive}
              >
                {effectiveExecuting || waveActive ? (
                  <>
                    <span className="mr-2 inline-flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-foreground" style={{ animationDelay: "0ms" }} />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-foreground" style={{ animationDelay: "150ms" }} />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-foreground" style={{ animationDelay: "300ms" }} />
                    </span>
                    {t("common.processing")}
                  </>
                ) : (
                  <>
                    <Check className="mr-1 h-4 w-4" /> {t("common.confirm")}
                  </>
                )}
              </Button>
            </DialogFooter>
          }
        >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            {t("confirm.titlePrefix")} {label}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {isBasket
              ? t("confirm.reviewBasket")
              : t("confirm.reviewOp")}
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-3 overflow-x-hidden py-2">
          {(() => {
            const banner = getKaminoProductBanner(data.operation, details, t);
            if (!banner) return null;
            const toneClass =
              banner.tone === "yield"
                ? "border-primary/40 bg-primary/10 text-foreground"
                : banner.tone === "collateral"
                ? "border-warning/40 bg-warning/10 text-foreground"
                : "border-destructive/40 bg-destructive/10 text-foreground";
            return (
              <div className={`space-y-1 rounded-lg border p-3 text-xs ${toneClass}`}>
                <div className="text-sm font-semibold">{banner.title}</div>
                <div className="text-muted-foreground">{banner.subtitle}</div>
              </div>
            );
          })()}

          {!isBasket && data.summary ? (
            <p className="break-words text-sm leading-snug text-foreground">{displayAssetText(data.summary)}</p>
          ) : null}

          {/* Transfer-specific irreversibility warning */}
          {data.operation === "transfer" && (
            <div className="space-y-2 rounded-lg border-2 border-destructive bg-destructive/10 p-3 text-sm">
              <div className="flex items-center gap-2 font-semibold text-destructive">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {t("confirm.transferWarnTitle")}
              </div>
              <ul className="space-y-1 text-xs text-destructive/90">
                <li>{t("confirm.transferIrreversible")}</li>
                <li>{t("confirm.transferCheckAddr")}</li>
                <li>{t("confirm.transferCheckNetwork")}</li>
                <li>{t("confirm.transferNoExchange")}</li>
              </ul>
              {details.toAddress ? (
                <div className="mt-2 rounded bg-background/50 p-2">
                  <div className="text-[10px] uppercase text-muted-foreground">{t("confirm.destAddress")}</div>
                  <div className="break-all font-mono text-[11px] text-foreground">
                    {String(details.toAddress)}
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {isBasket ? (
            <ThemeBasketReview details={details} />
          ) : visibleRows.length > 0 ? (
            <div className="min-w-0 space-y-2.5 overflow-x-hidden rounded-lg bg-muted p-3 text-sm">
              {visibleRows.map(([key, value]) => (
                <DetailRow
                  key={key}
                  label={confirmDetailLabel(key)}
                  value={typeof value === "object" ? JSON.stringify(value) : displayAssetText(String(value))}
                  warn={key === "impacto" && (String(value).startsWith("Atenção") || String(value).startsWith("Caution") || String(value).startsWith(t("borrow.risk.warn")))}
                />
              ))}
            </div>
          ) : null}

          {/* Taxa Whaile ocultada enquanto SWAP_FEE_RATE / yield fees estão em 0.
              Não reexibir até a taxa voltar a ser cobrada de fato. */}

          {details.totalBRL ? (
            <div className="flex items-center justify-between gap-3 border-t pt-2 text-sm font-semibold">
              <span className="shrink-0">{t("confirm.totalBrl")}</span>
              <span className="min-w-0 break-words text-right">{String(details.totalBRL)}</span>
            </div>
          ) : null}

          {data.operation === "pegar_emprestado" && (
            <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <span className="text-destructive">
                {t("confirm.borrowLiquidation")}
              </span>
            </div>
          )}

          {timeoutReached && effectiveExecuting && (
            <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <span className="text-destructive">
                {t("confirm.takingLong")}
              </span>
            </div>
          )}

          {!isBasket && data.message ? (
            <p className="break-words text-xs leading-relaxed text-muted-foreground">{data.message}</p>
          ) : isBasket ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("confirm.needsApproval")}
            </p>
          ) : null}
        </div>
        </ConfirmDistortionWave>
      </DialogContent>
    </Dialog>
  );
}
