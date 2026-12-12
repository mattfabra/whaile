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

const TIMEOUT_MS = 90000;

interface Props {
  data: ConfirmationData;
  onConfirm: () => void;
  onCancel: () => void;
  isExecuting?: boolean;
}

const operationLabels: Record<string, string> = {
  swap: "Trocar moedas",
  theme_basket: "Cesta temática",
  staking: "Staking",
  farming: "Grupo de Investimento",
  liquidez: "Liquidez",
  liquidez_resgate: "Resgate de Liquidez",
  resgate_liquidez: "Resgate de Liquidez",
  renda_real: "Renda Real",
  renda_real_resgate: "Resgate de Renda Real",
  emprestar: "Emprestar (garantia)",
  emprestar_resgate: "Resgatar Emprestado",
  pegar_emprestado: "Pegar Emprestado",
  pagar_emprestimo: "Pagar Empréstimo",
  adicionar_garantia: "Adicionar Garantia",
  transfer: "Enviar para endereço externo",
  unstaking: "Resgatar Staking",
};

function fmtAmt(n: number, digits = 4) {
  return n.toLocaleString("pt-BR", {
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
  const legs = parseThemeBasketLegs(details);
  const paySymbol = String(details.pagarCom || "").trim() || "USDC";
  const tema = String(details.tema || "").trim();
  const total = String(details.total || "").trim();
  const aviso = String(details.aviso || "").trim();
  const assinatura = String(details.assinatura || "").trim();

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-lg bg-muted p-3 text-sm">
        {tema ? <DetailRow label="Tema" value={tema} /> : null}
        <DetailRow label="Pagar com" value={paySymbol} />
        {total ? <DetailRow label="Total" value={total} /> : null}
      </div>

      <div className="overflow-hidden rounded-lg bg-muted">
        <div className="border-b border-border/50 px-3 py-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          Alocação
        </div>
        {legs.length ? (
          <ul className="divide-y divide-border/40">
            {legs.map((leg) => (
              <li
                key={leg.symbol}
                className="flex min-w-0 items-center justify-between gap-3 px-3 py-2.5 text-sm"
              >
                <span className="min-w-0 truncate font-medium text-foreground">
                  {leg.symbol}
                  {leg.weightPct != null ? (
                    <span className="ml-1.5 font-normal text-muted-foreground">
                      {leg.weightPct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                    </span>
                  ) : null}
                </span>
                {leg.fromAmount != null ? (
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    ~{fmtAmt(leg.fromAmount)} {paySymbol}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-3 py-2.5 text-xs text-muted-foreground">Sem pernas para exibir.</p>
        )}
      </div>

      <div className="rounded-lg border border-border/60 px-3 py-2 text-xs text-muted-foreground">
        {assinatura.includes("Jito") || assinatura.includes("signAll")
          ? "1 aprovação · bundle Jito"
          : assinatura || "1 aprovação na carteira"}
      </div>

      {aviso ? <p className="text-xs leading-relaxed text-muted-foreground">{aviso}</p> : null}
    </div>
  );
}

// Banner explicativo p/ evitar confusão entre os 3 produtos Kamino
function getKaminoProductBanner(operation: string, details: Record<string, any>): { title: string; subtitle: string; tone: "yield" | "collateral" | "borrow" } | null {
  if (operation === "renda_real" || operation === "renda_real_resgate") {
    const product = String(details?.product || "").toLowerCase();
    if (product === "kamino") {
      return {
        title: "Dólar Rendendo (Renda Real)",
        subtitle: "Investimento em USDC pra render ~6% a.a. Não é empréstimo nem garantia.",
        tone: "yield",
      };
    }
    if (product === "maple") return { title: "🇺🇸 Crédito Privado Americano", subtitle: "Investimento em syrupUSDC.", tone: "yield" };
    if (product === "protected") return { title: "Investimento Protegido", subtitle: "70% Kamino + 30% Maple.", tone: "yield" };
  }
  if (operation === "emprestar" || operation === "emprestar_resgate") {
    return {
      title: "Emprestar, Depósito de garantia (Kamino Lending)",
      subtitle: "Deposita o token como colateral para liberar crédito depois. Não é o produto Dólar Rendendo.",
      tone: "collateral",
    };
  }
  if (operation === "pegar_emprestado" || operation === "pagar_emprestimo" || operation === "adicionar_garantia") {
    return {
      title: "Empréstimo (Kamino)",
      subtitle: "Operação de crédito, diferente de Renda Real.",
      tone: "borrow",
    };
  }
  return null;
}

export function AlfredConfirmationModal({ data, onConfirm, onCancel, isExecuting = false }: Props) {
  const label = operationLabels[data.operation] || data.operation;
  const { sendOperationNotification, hasWhatsApp } = useAlfredWhatsApp();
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
    const t = setTimeout(() => setReadyToTrack(true), 500);
    return () => clearTimeout(t);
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
      const msg = `${label} enviado para assinatura na carteira.\n${data.summary}`;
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
              <p className="text-sm font-medium text-foreground">Abrindo assinatura…</p>
              <p className="text-xs text-muted-foreground">Confirme na carteira quando o Privy aparecer.</p>
            </div>
          }
          overlay={
            <DialogFooter className="mt-2 flex gap-2 bg-background/80 p-1 backdrop-blur-sm">
              <Button variant="outline" onClick={onCancel} className="flex-1" disabled={(effectiveExecuting || waveActive) && !timeoutReached}>
                <X className="mr-1 h-4 w-4" /> Cancelar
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
                    Processando...
                  </>
                ) : (
                  <>
                    <Check className="mr-1 h-4 w-4" /> Confirmar
                  </>
                )}
              </Button>
            </DialogFooter>
          }
        >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            Confirmar {label}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {isBasket
              ? "Revise a alocação e assine uma vez"
              : "Revise os detalhes da operação antes de confirmar"}
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-3 overflow-x-hidden py-2">
          {(() => {
            const banner = getKaminoProductBanner(data.operation, details);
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
            <p className="break-words text-sm leading-snug text-foreground">{data.summary}</p>
          ) : null}

          {/* Transfer-specific irreversibility warning */}
          {data.operation === "transfer" && (
            <div className="space-y-2 rounded-lg border-2 border-destructive bg-destructive/10 p-3 text-sm">
              <div className="flex items-center gap-2 font-semibold text-destructive">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Transferência para endereço externo
              </div>
              <ul className="space-y-1 text-xs text-destructive/90">
                <li>Esta ação é IRREVERSÍVEL</li>
                <li>Verifique o endereço com cuidado</li>
                <li>Certifique-se que é a rede Solana</li>
                <li>Nunca envie para exchanges sem verificar a rede</li>
              </ul>
              {details.toAddress ? (
                <div className="mt-2 rounded bg-background/50 p-2">
                  <div className="text-[10px] uppercase text-muted-foreground">Endereço destino</div>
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
                  value={typeof value === "object" ? JSON.stringify(value) : String(value)}
                  warn={key === "impacto" && String(value).startsWith("Atenção")}
                />
              ))}
            </div>
          ) : null}

          {/* Taxa Whaile ocultada enquanto SWAP_FEE_RATE / yield fees estão em 0.
              Não reexibir até a taxa voltar a ser cobrada de fato. */}

          {details.totalBRL ? (
            <div className="flex items-center justify-between gap-3 border-t pt-2 text-sm font-semibold">
              <span className="shrink-0">Total em reais</span>
              <span className="min-w-0 break-words text-right">{String(details.totalBRL)}</span>
            </div>
          ) : null}

          {data.operation === "pegar_emprestado" && (
            <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <span className="text-destructive">
                Se sua garantia perder muito valor, ela pode ser usada
                automaticamente para cobrir o empréstimo.
              </span>
            </div>
          )}

          {timeoutReached && effectiveExecuting && (
            <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <span className="text-destructive">
                A operação está demorando. Você pode cancelar e tentar novamente.
              </span>
            </div>
          )}

          {!isBasket && data.message ? (
            <p className="break-words text-xs leading-relaxed text-muted-foreground">{data.message}</p>
          ) : isBasket ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Nada roda sem a sua aprovação na carteira.
            </p>
          ) : null}
        </div>
        </ConfirmDistortionWave>
      </DialogContent>
    </Dialog>
  );
}
