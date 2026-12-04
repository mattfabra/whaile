import React, { useEffect, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { supabase } from "@/integrations/supabase/client";
import { ensureSupabaseProfile } from "@/lib/auth/ensureSupabaseProfile";
import { buildAlfredWelcomeMessage } from "@/lib/whatsapp/welcomeMessage";
import { disconnectWhatsAppEverywhere } from "@/lib/whatsapp/disconnectWhatsApp";
import { registerActiveWallet } from "@/lib/wallet/registerActiveWallet";
import { toast } from "sonner";

interface WhatsAppConnectCardProps {
  /** When false, renders the content without the Card chrome (for dialogs). */
  withCard?: boolean;
  onConnected?: () => void;
}

export const WhatsAppConnectCard: React.FC<WhatsAppConnectCardProps> = ({
  withCard = true,
  onConnected,
}) => {
  const { user, profile, refreshProfile } = useAuth();
  const { address, isAuthenticated, privyAddress, externalAccount } = useUnifiedWallet();

  const [whatsappInput, setWhatsappInput] = useState("");
  const [whatsappSaved, setWhatsappSaved] = useState<string | null>(null);
  const [savingWhatsApp, setSavingWhatsApp] = useState(false);

  useEffect(() => {
    const savedWa = profile?.whatsapp_number || null;
    setWhatsappSaved(savedWa);
    if (!savedWa) setWhatsappInput("");
  }, [profile]);

  const whatsappDigits = whatsappInput.replace(/\D/g, "");
  const canConnect = whatsappDigits.length >= 10;

  const prepareSession = async (): Promise<string | null> => {
    const ensuredProfile = await ensureSupabaseProfile({ authMethod: "privy" });
    const userId = ensuredProfile?.user_id ?? user?.id ?? null;
    if (!userId) return null;

    const activeWallet = address || privyAddress || externalAccount || null;
    if (activeWallet) {
      try {
        await supabase.rpc("claim_identity" as any, {
          _email: null,
          _wallet: activeWallet,
        });
      } catch (error) {
        console.warn("[WhatsAppConnectCard] claim_identity:", error);
      }
      await registerActiveWallet(userId, activeWallet);
    }

    return userId;
  };

  const handleConnectWhatsApp = async () => {
    setSavingWhatsApp(true);
    try {
      let userId: string | null = null;
      try {
        userId = await prepareSession();
      } catch (error) {
        console.error("[WhatsAppConnectCard] Erro ao preparar sessão do Supabase:", error);
        toast.error(
          isAuthenticated
            ? "Não foi possível preparar sua sessão. Tente novamente em instantes."
            : "Usuário não autenticado. Faça login novamente.",
        );
        return;
      }

      if (!userId) {
        toast.error(
          isAuthenticated
            ? "Não foi possível preparar sua sessão. Tente novamente em instantes."
            : "Usuário não autenticado. Faça login novamente.",
        );
        return;
      }

      let formatted = whatsappDigits;
      if (formatted.length < 10) {
        toast.error("Digite um número de WhatsApp válido com DDD");
        return;
      }
      if (!formatted.startsWith("55")) formatted = "55" + formatted;

      // Conectar o número = opt-in dos avisos do banker (ainda dá para sair com "parar").
      // wallet_address continua sendo de link_active_wallet / triggers.
      const now = new Date().toISOString();
      const { error: dbError } = await supabase
        .from("profiles")
        .update({
          whatsapp_number: formatted,
          whatsapp_messages_consent_at: now,
          whatsapp_messages_opted_out_at: null,
        } as any)
        .eq("user_id", userId);

      if (dbError) throw dbError;

      try {
        await supabase.functions.invoke("send-whatsapp", {
          body: {
            phone: formatted,
            message: buildAlfredWelcomeMessage(profile?.display_name || profile?.username),
            type: "verification",
            userId,
          },
        });
      } catch (sendErr) {
        console.error("[WhatsAppConnectCard] Envio da mensagem falhou (não bloqueante):", sendErr);
      }

      setWhatsappSaved(formatted);
      setWhatsappInput("");
      await refreshProfile(userId);
      toast.success("WhatsApp conectado com sucesso!");
      onConnected?.();
    } catch (error) {
      console.error("[WhatsAppConnectCard] Erro ao conectar:", error);
      toast.error("Erro ao conectar WhatsApp");
    } finally {
      setSavingWhatsApp(false);
    }
  };

  const handleDisconnectWhatsApp = async () => {
    setSavingWhatsApp(true);
    try {
      const userId = await prepareSession();
      if (!userId) {
        toast.error("Não foi possível identificar seu usuário.");
        return;
      }

      await disconnectWhatsAppEverywhere(userId, whatsappSaved);

      setWhatsappSaved(null);
      setWhatsappInput("");
      await refreshProfile(userId);
      toast.success("WhatsApp desconectado.");
    } catch {
      toast.error("Erro ao desconectar");
    } finally {
      setSavingWhatsApp(false);
    }
  };

  const body = whatsappSaved ? (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm">
        <Phone className="h-4 w-4 text-muted-foreground" />
        <span className="font-medium">+{whatsappSaved}</span>
      </div>
      <Button
        variant="outline"
        onClick={handleDisconnectWhatsApp}
        disabled={savingWhatsApp}
        className="w-full"
      >
        {savingWhatsApp ? "Desconectando..." : "Desconectar WhatsApp"}
      </Button>
    </div>
  ) : (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="whatsapp">Número com DDD</Label>
        <Input
          id="whatsapp"
          inputMode="tel"
          placeholder="(11) 99999-9999"
          value={whatsappInput}
          onChange={(e) => setWhatsappInput(e.target.value)}
        />
      </div>
      <Button
        onClick={handleConnectWhatsApp}
        disabled={!canConnect || savingWhatsApp}
        className="w-full"
      >
        {savingWhatsApp ? "Conectando..." : "Conectar WhatsApp"}
      </Button>
    </div>
  );

  if (!withCard) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Converse com a Whaile sem abrir o app: receba alertas, notícias e faça operações direto pelo WhatsApp.
        </p>
        {body}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <MessageCircle className="h-4 w-4" />
          Conecte seu WhatsApp
        </CardTitle>
        <CardDescription>
          Converse com a Whaile sem abrir o app: receba alertas, notícias e faça operações direto pelo WhatsApp.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">{body}</CardContent>
    </Card>
  );
};
