import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AlfredLiquidityDialog } from "@/components/alfred/AlfredLiquidityDialog";
import { useAlfredOperationExecutor } from "@/hooks/useAlfredOperationExecutor";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import type { ConfirmationData } from "@/hooks/useAlfredChat";
import { watchSignature } from "@/utils/solanaConfirm";
import { Check, X, Clock, AlertTriangle, Loader2, Wallet, ArrowRight } from "lucide-react";
import { KaminoJlpCard } from '@/components/lending/KaminoJlpCard';
import { KAMINO_JLP } from '@/services/solana/kaminoJlpRules';
import { WhaileLoading } from '@/components/whaile/WhaileLoading';

interface PendingOperation {
  id: string;
  wallet_address: string;
  operation_type: string;
  operation_data: Record<string, any>;
  status: string;
  expires_at: string;
  created_at: string;
}

type PageStatus = "loading" | "valid" | "executing" | "expired" | "confirmed" | "cancelled" | "not_found" | "error" | "receipt_pending";

const operationLabels: Record<string, string> = {
  swap: "Troca", comprar: "Compra", vender: "Venda", enviar: "Envio",
  staking: "Staking", staking_resgate: "Resgate de Staking",
  liquidez: "Liquidez", liquidez_resgate: "Resgate de Liquidez",
  renda_real: "Renda Real", renda_real_resgate: "Resgate de Renda Real",
  emprestar: "Emprestar", emprestar_resgate: "Resgate",
  pegar_emprestado: "Pegar Emprestado", pagar_emprestimo: "Pagar Empréstimo",
};

export default function ConfirmOperation() {
  const [searchParams] = useSearchParams();
  const routeParams = useParams<{ id?: string }>();
  const operationId = routeParams.id || searchParams.get("id") || "";
  const token = searchParams.get("token") || "";
  const [operation, setOperation] = useState<PendingOperation | null>(null);
  const [status, setStatus] = useState<PageStatus>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [pendingReceiptSig, setPendingReceiptSig] = useState<string | null>(null);
  const [showLiquidity, setShowLiquidity] = useState(false);
  const { address, isConnected, login, connectExternalWallet } = useUnifiedWallet();
  const { execute, isExecuting } = useAlfredOperationExecutor();

  const callPendingOperation = useCallback(async (
    action: "get" | "complete" | "cancel",
    extras: { walletAddress?: string; txSignature?: string } = {},
  ) => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const response = await fetch(`${supabaseUrl}/functions/v1/pending-operation`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: anonKey },
      body: JSON.stringify({ id: operationId, token, action, ...extras }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(body.error || "Falha ao validar operação"), { status: response.status, body });
    return body;
  }, [operationId, token]);

  useEffect(() => {
    let active = true;
    if (!operationId || !token) { setStatus("not_found"); return; }
    void callPendingOperation("get").then((body) => {
      if (!active) return;
      setOperation(body.operation as PendingOperation);
      setStatus("valid");
    }).catch((error: any) => {
      if (!active) return;
      setStatus(error?.status === 410 ? "expired" : error?.body?.status === "cancelled" ? "cancelled" : error?.body?.status === "confirmed" ? "confirmed" : "not_found");
    });
    return () => { active = false; };
  }, [callPendingOperation, operationId, token]);

  const confirmationData = useMemo<ConfirmationData | null>(() => {
    if (!operation) return null;
    const raw = operation.operation_data || {};
    if (raw.operation) return { ...raw, id: operation.id } as ConfirmationData;
    return {
      id: operation.id,
      type: "confirmation_required",
      operation: operation.operation_type as ConfirmationData["operation"],
      summary: String(raw.summary || `${operationLabels[operation.operation_type] || operation.operation_type}`),
      details: raw,
      message: String(raw.message || raw.summary || "Confirme a operação"),
    } as ConfirmationData;
  }, [operation]);

  const ensureWallet = () => {
    if (!isConnected || !address) {
      setErrorMessage("Conecte a mesma carteira usada na solicitação para assinar.");
      return false;
    }
    if (address !== operation?.wallet_address) {
      setErrorMessage("A carteira conectada é diferente da carteira que iniciou esta operação.");
      return false;
    }
    setErrorMessage("");
    return true;
  };

  const complete = async (txSignature?: string) => {
    if (!address) return;
    await callPendingOperation("complete", { walletAddress: address, ...(txSignature ? { txSignature } : {}) });
    setStatus("confirmed");
  };

  const handleConfirm = async () => {
    if (!confirmationData || !ensureWallet()) return;
    if (confirmationData.operation === "liquidez") { setShowLiquidity(true); return; }
    setStatus("executing");

    // Assim que a assinatura entra na rede, acompanhamos o status direto no RPC
    // e liberamos a tela no instante da confirmação — sem esperar o pós-processamento
    // (taxas, registros no banco, atualização de posições) do executor.
    let settled = false;
    let stopWatch: (() => void) | null = null;

    const finish = async (sig?: string) => {
      if (settled) return;
      settled = true;
      stopWatch?.();
      try {
        if (!sig) throw new Error("Assinatura da transação não encontrada.");
        await complete(sig);
      } catch (error: any) {
        // Nunca mostrar "Operação realizada" se o servidor recusou o complete.
        // Com signature já na rede, não reabrir assinatura (risco de duplicar).
        setPendingReceiptSig(sig || null);
        setErrorMessage(error?.message || "Não foi possível registrar a confirmação no servidor.");
        setStatus(sig ? "receipt_pending" : "valid");
        if (!sig) settled = false;
      }
    };

    const result = await execute(confirmationData, {
      onSignatureSent: (sig) => {
        if ((confirmationData.details?.product || confirmationData.details?.productKey) === 'jupiter-earn-usdc-main') return;
        stopWatch = watchSignature(sig, (res) => {
          if (res.confirmed) void finish(sig);
        }, { intervalMs: 500, timeoutMs: 60_000 });
      },
    });

    // Sucesso é sucesso mesmo quando o executor não devolve a assinatura
    // (alguns resgates confirmam internamente). Sem isso a tela mostrava
    // "a rede não confirmou" e o recibo do WhatsApp nunca era disparado.
    if (result.success) {
      await finish(result.txSignature);
      return;
    }
    if (settled) return;
    stopWatch?.();
    setErrorMessage(result.error || "A rede não confirmou a operação.");
    setStatus("valid");
  };

  const handleCancel = async () => {
    if (!operation || !ensureWallet() || !address) return;
    try {
      await callPendingOperation("cancel", { walletAddress: address });
      setStatus("cancelled");
    } catch (error: any) {
      setErrorMessage(error?.message || "Não foi possível cancelar.");
    }
  };

  const stateView = (icon: React.ReactNode, title: string, description: string) => (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-sm w-full text-center space-y-4">{icon}<h1 className="text-xl font-bold text-foreground">{title}</h1><p className="text-muted-foreground">{description}</p></div>
    </div>
  );

  if (status === "loading") return <WhaileLoading variant="screen" text="Validando operação..." />;
  if (status === "not_found") return stateView(<AlertTriangle className="h-12 w-12 text-destructive mx-auto" />, "Operação não encontrada", "Este link não é válido ou já foi utilizado.");
  if (status === "expired") return stateView(<Clock className="h-12 w-12 text-muted-foreground mx-auto" />, "Link expirado", "Faça a solicitação novamente no WhatsApp.");
  if (status === "confirmed") return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <section className="max-w-sm w-full text-center space-y-4">
        <Check className="h-12 w-12 text-success mx-auto" />
        <h1 className="text-xl font-bold text-foreground">Operação realizada</h1>
        <p className="text-muted-foreground">A transação foi assinada, enviada e confirmada. O recibo foi enviado pelo Whaile no WhatsApp.</p>
        <Button className="w-full" onClick={() => window.location.assign("/")}>
          Ir para a Whaile <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </section>
    </main>
  );
  if (status === "cancelled") return stateView(<X className="h-12 w-12 text-destructive mx-auto" />, "Operação cancelada", "Nenhuma transação foi enviada.");
  if (status === "receipt_pending") {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background p-4">
        <section className="max-w-sm w-full text-center space-y-4">
          <AlertTriangle className="h-12 w-12 text-warning mx-auto" />
          <h1 className="text-xl font-bold text-foreground">Transação enviada</h1>
          <p className="text-muted-foreground">
            A assinatura já foi aceita pela rede, mas o recibo ainda não foi registrado. Não assine de novo.
          </p>
          {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
          {pendingReceiptSig && (
            <Button
              className="w-full"
              onClick={async () => {
                try {
                  await complete(pendingReceiptSig);
                } catch (error: any) {
                  setErrorMessage(error?.message || "Ainda não foi possível registrar o recibo.");
                }
              }}
            >
              Tentar registrar recibo
            </Button>
          )}
          {pendingReceiptSig && (
            <Button variant="outline" className="w-full" onClick={() => window.open(`https://solscan.io/tx/${pendingReceiptSig}`, "_blank")}>
              Ver no Solscan
            </Button>
          )}
        </section>
      </main>
    );
  }

  const label = operationLabels[operation?.operation_type || ""] || operation?.operation_type || "operação";
  const details = confirmationData?.details || {};
  const isJlp = (details.product || details.productKey) === KAMINO_JLP.key;
  const jlpWithdraw = ['emprestar_resgate', 'lending_resgate', 'lending_withdraw', 'resgate_emprestar'].includes(confirmationData?.operation || '');
  const jlpValid = ['emprestar', 'lending', 'lending_deposit', 'emprestar_resgate', 'lending_resgate', 'lending_withdraw', 'resgate_emprestar'].includes(confirmationData?.operation || '') && String(details.token).toUpperCase() === 'USDC';
  const minutesLeft = operation ? Math.max(0, Math.ceil((new Date(operation.expires_at).getTime() - Date.now()) / 60000)) : 0;

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <section className="max-w-md w-full space-y-6" aria-labelledby="confirm-title">
        <header className="text-center space-y-2">
          <h1 id="confirm-title" className="text-xl font-bold text-foreground">Confirmar {label}</h1>
          <p className="text-sm text-muted-foreground">Link válido por {minutesLeft} minutos</p>
        </header>
        {confirmationData?.summary && <p className="text-sm text-foreground text-center">{confirmationData.summary}</p>}
        <div className="border border-border rounded-lg p-4 space-y-2 text-sm overflow-x-hidden min-w-0">
          {Object.entries(details)
            .filter(([key]) => !["summary", "message", "type", "whaileFee", "whaileFeeBRL", "legsJson", "fromMint"].includes(key))
            .map(([key, value]) => (
              <div key={key} className="flex justify-between gap-4 min-w-0">
                <span className="text-muted-foreground capitalize shrink-0">{key.replace(/_/g, " ")}</span>
                <span className="font-medium text-foreground text-right break-words min-w-0">
                  {typeof value === "object" ? JSON.stringify(value) : String(value)}
                </span>
              </div>
            ))}
        </div>
        {!isConnected && (
          <div className="space-y-2"><Button onClick={login} className="w-full"><Wallet className="h-4 w-4 mr-2" />Conectar Whaile Wallet</Button><Button variant="outline" onClick={connectExternalWallet} className="w-full">Conectar carteira externa</Button></div>
        )}
        {errorMessage && <p role="alert" className="text-sm text-destructive text-center">{errorMessage}</p>}
        {isJlp && jlpValid && <KaminoJlpCard disabled={!isConnected || address !== operation?.wallet_address || minutesLeft === 0} request={{ action: jlpWithdraw ? String(details.fullWithdraw) === 'true' ? 'redeem' : 'withdraw' : 'deposit', amount: String(details.amount ?? '') }} onConfirmed={signature => complete(signature)} />}
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleCancel} disabled={status === "executing" || isExecuting} className="flex-1"><X className="h-4 w-4 mr-1" />Cancelar</Button>
          {!isJlp && <Button onClick={handleConfirm} disabled={!isConnected || status === "executing" || isExecuting} className="flex-1">{status === "executing" || isExecuting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Check className="h-4 w-4 mr-1" />}Assinar e confirmar</Button>}
        </div>
      </section>
      {showLiquidity && confirmationData && (
        <AlfredLiquidityDialog
          data={confirmationData}
          onExecute={async (_data, txSignature) => {
            if (!txSignature) {
              setErrorMessage("A assinatura da transação não foi encontrada.");
              setShowLiquidity(false);
              return;
            }
            await complete(txSignature);
          }}
          onCancel={() => setShowLiquidity(false)}
        />
      )}
    </main>
  );
}