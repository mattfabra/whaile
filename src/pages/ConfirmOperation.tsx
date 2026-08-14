import React, { useEffect, useState } from "react";
import { useSearchParams, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Check, X, Clock, AlertTriangle, Loader2 } from "lucide-react";
import { useAlfredWhatsApp } from "@/hooks/useAlfredWhatsApp";

interface PendingOperation {
  id: string;
  wallet_address: string;
  whatsapp_number: string;
  operation_type: string;
  operation_data: Record<string, any>;
  status: string;
  expires_at: string;
  created_at: string;
}

const operationLabels: Record<string, string> = {
  swap: "Swap",
  staking: "Staking",
  farming: "Farming",
  liquidez: "Liquidez",
  renda_real: "Renda Real",
  emprestar: "Emprestar",
  pegar_emprestado: "Pegar Emprestado",
};

export default function ConfirmOperation() {
  const [searchParams] = useSearchParams();
  const routeParams = useParams<{ id?: string }>();
  const operationId = routeParams.id || searchParams.get("id");
  const [operation, setOperation] = useState<PendingOperation | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<"loading" | "valid" | "expired" | "confirmed" | "cancelled" | "not_found">("loading");
  const { sendOperationNotification } = useAlfredWhatsApp();

  useEffect(() => {
    if (!operationId) {
      setStatus("not_found");
      setLoading(false);
      return;
    }
    fetchOperation();
  }, [operationId]);

  const fetchOperation = async () => {
    try {
      const { data, error } = await supabase
        .from("pending_operations" as any)
        .select("*")
        .eq("id", operationId!)
        .single();

      if (error || !data) {
        setStatus("not_found");
        setLoading(false);
        return;
      }

      const op = data as unknown as PendingOperation;
      setOperation(op);

      if (op.status === "confirmed") {
        setStatus("confirmed");
      } else if (op.status === "cancelled") {
        setStatus("cancelled");
      } else if (new Date(op.expires_at) < new Date()) {
        setStatus("expired");
      } else {
        setStatus("valid");
      }
    } catch {
      setStatus("not_found");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!operation) return;
    setConfirming(true);

    try {
      // Atomic confirm via RPC — prevents double-execution & post-expiry use
      const { data, error } = await supabase.rpc("consume_pending_operation" as any, {
        p_operation_id: operation.id,
        p_action: "confirmed",
      });

      const row = Array.isArray(data) ? data[0] : data;
      if (error || !row?.success) {
        const reason = row?.reason;
        if (reason === "already_consumed") setStatus(row.new_status === "cancelled" ? "cancelled" : "confirmed");
        else if (reason === "expired") setStatus("expired");
        else setStatus("not_found");
        return;
      }

      setStatus("confirmed");

      const label = operationLabels[operation.operation_type] || operation.operation_type;
      const details = operation.operation_data;
      const summary = details?.summary || `${label} confirmado`;
      await sendOperationNotification(`${summary}`);
    } catch (e) {
      console.error("Confirm error:", e);
    } finally {
      setConfirming(false);
    }
  };

  const handleCancel = async () => {
    if (!operation) return;

    try {
      const { data, error } = await supabase.rpc("consume_pending_operation" as any, {
        p_operation_id: operation.id,
        p_action: "cancelled",
      });

      const row = Array.isArray(data) ? data[0] : data;
      if (error || !row?.success) {
        const reason = row?.reason;
        if (reason === "already_consumed") setStatus(row.new_status === "confirmed" ? "confirmed" : "cancelled");
        else if (reason === "expired") setStatus("expired");
        else setStatus("not_found");
        return;
      }

      setStatus("cancelled");

      await sendOperationNotification("Operação cancelada pelo usuário.");
    } catch (e) {
      console.error("Cancel error:", e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (status === "not_found") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-sm w-full text-center space-y-4">
          <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
          <h1 className="text-xl font-bold text-foreground">Operação não encontrada</h1>
          <p className="text-muted-foreground">Este link não é válido ou a operação não existe.</p>
        </div>
      </div>
    );
  }

  if (status === "expired") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-sm w-full text-center space-y-4">
          <Clock className="h-12 w-12 text-muted-foreground mx-auto" />
          <h1 className="text-xl font-bold text-foreground">Link expirado</h1>
          <p className="text-muted-foreground">Este link expirou. Faça a solicitação novamente no WhatsApp.</p>
        </div>
      </div>
    );
  }

  if (status === "confirmed") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-sm w-full text-center space-y-4">
          <Check className="h-12 w-12 text-green-500 mx-auto" />
          <h1 className="text-xl font-bold text-foreground">Operação realizada!</h1>
          <p className="text-muted-foreground">Sua operação foi confirmada com sucesso.</p>
        </div>
      </div>
    );
  }

  if (status === "cancelled") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-sm w-full text-center space-y-4">
          <X className="h-12 w-12 text-destructive mx-auto" />
          <h1 className="text-xl font-bold text-foreground">Operação cancelada</h1>
          <p className="text-muted-foreground">Esta operação foi cancelada.</p>
        </div>
      </div>
    );
  }

  // Valid - show confirmation UI
  const label = operationLabels[operation?.operation_type || ""] || operation?.operation_type;
  const details = operation?.operation_data || {};
  const expiresAt = operation ? new Date(operation.expires_at) : new Date();
  const minutesLeft = Math.max(0, Math.round((expiresAt.getTime() - Date.now()) / 60000));

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-sm w-full space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-xl font-bold text-foreground">Confirmar {label}</h1>
          <p className="text-sm text-muted-foreground">
 Link válido por {minutesLeft} minutos
          </p>
        </div>

        {details.summary && (
          <p className="text-sm text-foreground text-center">{details.summary}</p>
        )}

        <div className="bg-muted rounded-lg p-4 space-y-2 text-sm">
          {Object.entries(details).map(([key, value]) => {
            if (key === "summary" || key === "message" || key === "type") return null;
            return (
              <div key={key} className="flex justify-between">
                <span className="text-muted-foreground capitalize">
                  {key.replace(/_/g, " ")}
                </span>
                <span className="font-medium text-foreground">
                  {typeof value === "object" ? JSON.stringify(value) : String(value)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={handleCancel}
            className="flex-1"
          >
            <X className="h-4 w-4 mr-1" /> Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={confirming}
            className="flex-1"
          >
            {confirming ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <Check className="h-4 w-4 mr-1" />
            )}
            Confirmar
          </Button>
        </div>
      </div>
    </div>
  );
}
