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

  const handleConfirm = async () => {
    setHasCompleted(true);
    onConfirm();
    if (hasWhatsApp) {
      const msg = `${label} enviado para assinatura na carteira.\n${data.summary}`;
      sendOperationNotification(msg);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => {
      if (!open && !effectiveExecuting && !hasCompleted) onCancel();
    }}>
      <DialogContent className="max-w-sm mx-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            Confirmar {label}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Revise os detalhes da operação antes de confirmar
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {(() => {
            const banner = getKaminoProductBanner(data.operation, data.details || {});
            if (!banner) return null;
            const toneClass =
              banner.tone === "yield"
                ? "border-primary/40 bg-primary/10 text-foreground"
                : banner.tone === "collateral"
                ? "border-warning/40 bg-warning/10 text-foreground"
                : "border-destructive/40 bg-destructive/10 text-foreground";
            return (
              <div className={`rounded-lg border p-3 text-xs space-y-1 ${toneClass}`}>
                <div className="font-semibold text-sm">{banner.title}</div>
                <div className="text-muted-foreground">{banner.subtitle}</div>
              </div>
            );
          })()}
          <p className="text-sm text-foreground">{data.summary}</p>

          {/* Transfer-specific irreversibility warning */}
          {data.operation === "transfer" && (
            <div className="rounded-lg border-2 border-destructive bg-destructive/10 p-3 space-y-2 text-sm">
              <div className="flex items-center gap-2 font-semibold text-destructive">
                <AlertTriangle className="h-4 w-4" />
                Transferência para endereço externo
              </div>
              <ul className="space-y-1 text-destructive/90 text-xs">
                <li>Esta ação é IRREVERSÍVEL</li>
                <li>Verifique o endereço com cuidado</li>
                <li>Certifique-se que é a rede Solana</li>
                <li>Nunca envie para exchanges sem verificar a rede</li>
              </ul>
              {data.details?.toAddress && (
                <div className="mt-2 rounded bg-background/50 p-2">
                  <div className="text-[10px] text-muted-foreground uppercase">Endereço destino</div>
                  <div className="font-mono text-[11px] break-all text-foreground">
                    {data.details.toAddress}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="bg-muted rounded-lg p-3 space-y-2 text-sm">
            {Object.entries(data.details).map(([key, value]) => {
              if (key === "whaileFee" || key === "whaileFeeBRL" || key === "totalBRL") return null;
              if (data.operation === "transfer" && (key === "toAddress" || key === "warning")) return null;
              return (
                <div key={key} className="flex justify-between">
                  <span className="text-muted-foreground capitalize">
                    {key.replace(/_/g, " ")}
                  </span>
                  <span className={`font-medium ${key === "impacto" && String(value).startsWith("Atenção") ? "text-right text-warning" : ""}`}>{value}</span>
                </div>
              );
            })}
          </div>

          {/* Whaile Fee */}
          {(data.details.whaileFee || data.details.whaileFeeBRL) && (
            <div className="bg-primary/10 rounded-lg p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxa Whaile</span>
                <span>
                  {data.details.whaileFee}
                  {data.details.whaileFeeBRL && (
                    <span className="text-muted-foreground ml-1">
                      ({data.details.whaileFeeBRL})
                    </span>
                  )}
                </span>
              </div>
            </div>
          )}

          {/* Total BRL */}
          {data.details.totalBRL && (
            <div className="flex justify-between text-sm font-semibold border-t pt-2">
              <span>Total em reais</span>
              <span>{data.details.totalBRL}</span>
            </div>
          )}

          {/* Risk warning for borrow */}
          {data.operation === "pegar_emprestado" && (
            <div className="flex items-start gap-2 bg-destructive/10 rounded-lg p-3 text-sm">
              <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
              <span className="text-destructive">
                Se sua garantia perder muito valor, ela pode ser usada
                automaticamente para cobrir o empréstimo.
              </span>
            </div>
          )}

          {/* Timeout warning */}
          {timeoutReached && effectiveExecuting && (
            <div className="flex items-start gap-2 bg-destructive/10 rounded-lg p-3 text-sm">
              <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
              <span className="text-destructive">
                A operação está demorando. Você pode cancelar e tentar novamente.
              </span>
            </div>
          )}

          <p className="text-xs text-muted-foreground">{data.message}</p>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={onCancel} className="flex-1" disabled={effectiveExecuting && !timeoutReached}>
            <X className="h-4 w-4 mr-1" /> Cancelar
          </Button>
          <Button onClick={handleConfirm} className="flex-1" disabled={effectiveExecuting}>
            {effectiveExecuting ? (
              <>
                <span className="inline-flex gap-1 mr-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground animate-bounce" style={{ animationDelay: "300ms" }} />
                </span>
                Processando...
              </>
            ) : (
              <>
                <Check className="h-4 w-4 mr-1" /> Confirmar
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
