import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Pencil, MessageCircle, Phone } from "lucide-react";
import { AlfredWhatsAppSettings } from "@/components/settings/AlfredWhatsAppSettings";
import { TelegramConnectCard } from "@/components/settings/TelegramConnectCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { supabase } from "@/integrations/supabase/client";
import { ensureSupabaseProfile } from "@/lib/auth/ensureSupabaseProfile";
import { toast } from "sonner";

const ANIMAL_EMOJIS = ["🐳", "🦊", "🐼", "🐸", "🐵", "🦁", "🐯", "🐶", "🐱", "🦄", "🐙", "🦉"];

const withTimeout = async <T,>(promise: PromiseLike<T>, label: string, timeoutMs = 12000): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`${label} demorou demais. Tente novamente.`)), timeoutMs);
  });

  try {
    return await Promise.race([Promise.resolve(promise), timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};

const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, refreshProfile, isLoading: isAuthLoading } = useAuth();
  const { isExternalConnected, externalAccount, isPrivyConnected, privyAddress, disconnectWallet } = useUnifiedWallet();

  // Account
  const [displayName, setDisplayName] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("🐳");
  const [nameError, setNameError] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);

  // WhatsApp — purely local state, NO auto-actions
  const [whatsappInput, setWhatsappInput] = useState("");
  const [whatsappSaved, setWhatsappSaved] = useState<string | null>(null);
  const [savingWhatsApp, setSavingWhatsApp] = useState(false);

  // Loading
  const [saving, setSaving] = useState(false);

  // Load profile data on mount / profile change
  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name || profile.username || "");
      setSelectedEmoji(profile.avatar_url || profile.preferences?.emoji || "🐳");
      const savedWa = profile.whatsapp_number || null;
      setWhatsappSaved(savedWa);
      if (!savedWa) setWhatsappInput("");
    }
  }, [profile]);

  useEffect(() => {
    const bootstrapSupabaseProfile = async () => {
      if (!isPrivyConnected || isAuthLoading || profile) return;

      try {
        const ensuredProfile = await ensureSupabaseProfile({ authMethod: "privy" });
        if (ensuredProfile?.user_id) {
          await refreshProfile(ensuredProfile.user_id);
        }
      } catch (error) {
        console.error("❌ [SETTINGS] Falha ao preparar sessão/perfil do Supabase:", error);
      }
    };

    void bootstrapSupabaseProfile();
  }, [isPrivyConnected, isAuthLoading, profile, refreshProfile]);

  const validateName = (name: string) => {
    if (name.length < 3) return "Mínimo de 3 caracteres";
    if (name.length > 20) return "Máximo de 20 caracteres";
    if (!/^[a-zA-Z0-9_]+$/.test(name)) return "Apenas letras, números e underline";
    return "";
  };

  const handleNameChange = (val: string) => {
    const noSpaces = val.replace(/\s/g, "");
    setDisplayName(noSpaces);
    setNameError(noSpaces ? validateName(noSpaces) : "");
  };

  const handleSaveAccount = async () => {
    console.log("💾 [SETTINGS] Salvar clicado", { displayName, selectedEmoji, isEditingName });

    const error = validateName(displayName);
    if (error) {
      console.warn("⚠️ [SETTINGS] Validação falhou:", error);
      setNameError(error);
      toast.error(error);
      return;
    }

    setSaving(true);
    try {
      console.log("💾 [SETTINGS] Preparando perfil Supabase...");
      const ensuredProfile = await withTimeout(
        ensureSupabaseProfile({
          displayName,
          avatar: selectedEmoji,
          authMethod: "privy",
        }),
        "Preparar sua sessão"
      );
      const userId = ensuredProfile?.user_id ?? user?.id;
      console.log("💾 [SETTINGS] userId:", userId);
      if (!userId) {
        toast.error("Não foi possível preparar sua sessão.");
        return;
      }

      const currentPrefs = profile?.preferences || ensuredProfile?.preferences || {};
      const activeWalletAddress = privyAddress || externalAccount || null;
      const payload = {
        display_name: displayName,
        username: displayName.toLowerCase(),
        avatar_url: selectedEmoji,
        ...((profile?.wallet_address || ensuredProfile?.wallet_address || !activeWalletAddress)
          ? {}
          : { wallet_address: activeWalletAddress }),
        preferences: { ...currentPrefs, emoji: selectedEmoji },
        updated_at: new Date().toISOString(),
      };
      console.log("💾 [SETTINGS] Update payload:", payload);

      const { data, error: dbError } = await withTimeout(
        supabase
          .from("profiles")
          .update(payload)
          .eq("user_id", userId)
          .select()
          .maybeSingle(),
        "Salvar seu perfil"
      );

      if (dbError) {
        console.error("❌ [SETTINGS] Supabase error:", {
          message: dbError.message,
          code: (dbError as any).code,
          details: (dbError as any).details,
          hint: (dbError as any).hint,
        });
        throw dbError;
      }

      if (!data) {
        throw new Error("Nenhum perfil foi atualizado. Faça login novamente.");
      }

      console.log("✅ [SETTINGS] Update OK:", data);

      // Dispara update otimista imediato na UI
      window.dispatchEvent(new CustomEvent("profile-updated", {
        detail: { ...data, _renderKey: Date.now() },
      }));

      setIsEditingName(false);
      toast.success("Perfil atualizado!");
      void withTimeout(refreshProfile(userId), "Atualizar a tela", 8000).catch((refreshError) => {
        console.warn("⚠️ [SETTINGS] Refresh pós-save falhou, mantendo atualização local:", refreshError);
      });
    } catch (err: any) {
      console.error("❌ [SETTINGS] Erro ao salvar perfil:", err);
      toast.error(`Erro ao salvar perfil: ${err?.message || "tente novamente"}`);
    } finally {
      setSaving(false);
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setSelectedEmoji(emoji);
    // Don't auto-save — user clicks "Salvar alterações"
    setIsEditingName(true);
  };

  const whatsappDigits = whatsappInput.replace(/\D/g, "");
  const canConnect = whatsappDigits.length >= 10;

  const handleConnectWhatsApp = async () => {
    console.log("🟢 [SETTINGS] Botão Conectar WhatsApp clicado");

    let userId = user?.id;
    try {
      const ensuredProfile = await ensureSupabaseProfile({ authMethod: "privy" });
      userId = ensuredProfile?.user_id ?? userId;
    } catch (error) {
      console.error("❌ [SETTINGS] Erro ao preparar sessão do Supabase:", error);
    }

    if (!userId) {
      toast.error("Usuário não autenticado. Faça login novamente.");
      return;
    }
    let formatted = whatsappDigits;
    if (formatted.length < 10) {
      toast.error("Digite um número de WhatsApp válido com DDD");
      return;
    }
    if (!formatted.startsWith("55")) {
      formatted = "55" + formatted;
    }

    setSavingWhatsApp(true);
    try {
      console.log("📞 [SETTINGS] Salvando número:", formatted);
      const { error: dbError } = await supabase
        .from("profiles")
        .update({ whatsapp_number: formatted } as any)
        .eq("user_id", userId);

      if (dbError) {
        console.error("❌ [SETTINGS] DB error:", dbError);
        throw dbError;
      }

      // Try to send verification — don't block if it fails
      try {
        console.log("📨 [SETTINGS] Enviando mensagem de verificação...");
        const { error: sendError } = await supabase.functions.invoke("send-whatsapp", {
          body: {
            phone: formatted,
            message: "Olá! 👋 Sou Alfred, seu assistente da Whaile. WhatsApp conectado com sucesso! 🐳",
            type: "verification",
            userId: userId,
          },
        });

        if (sendError) {
          console.error("⚠️ [SETTINGS] Edge function retornou erro:", sendError);
        }
      } catch (sendErr) {
        console.error("⚠️ [SETTINGS] Edge function error (não bloqueante):", sendErr);
      }

      setWhatsappSaved(formatted);
      setWhatsappInput("");
      await refreshProfile(userId);
      toast.success("WhatsApp conectado com sucesso!");
    } catch {
      toast.error("Erro ao conectar WhatsApp");
    } finally {
      setSavingWhatsApp(false);
    }
  };

  const handleDisconnectWhatsApp = async () => {
    setSavingWhatsApp(true);
    try {
      const ensuredProfile = await ensureSupabaseProfile({ authMethod: "privy" });
      const userId = ensuredProfile?.user_id ?? user?.id;
      if (!userId) {
        toast.error("Não foi possível identificar seu usuário.");
        return;
      }

      const { error: dbError } = await supabase
        .from("profiles")
        .update({ whatsapp_number: null } as any)
        .eq("user_id", userId);

      if (dbError) throw dbError;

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

  const truncateAddress = (addr: string) =>
    addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "";

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">Configurações</h1>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* ── SEÇÃO 1: MINHA CONTA ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Minha Conta</CardTitle>
            <CardDescription>Personalize seu perfil na plataforma</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Display name */}
            <div className="space-y-2">
              <Label htmlFor="displayName">Nome de exibição</Label>
              <div className="flex gap-2 items-center">
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Seu nome"
                  maxLength={20}
                  disabled={!isEditingName}
                  className={`${nameError ? "border-destructive" : ""} ${!isEditingName ? "opacity-70" : ""}`}
                />
                {!isEditingName && (
                  <Button variant="ghost" size="icon" onClick={() => setIsEditingName(true)} className="shrink-0">
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {nameError && <p className="text-xs text-destructive">{nameError}</p>}
              <p className="text-xs text-muted-foreground">3-20 caracteres. Letras, números e underline apenas.</p>
            </div>

            {/* Emoji avatar */}
            <div className="space-y-2">
              <Label>Avatar</Label>
              <div className="flex flex-wrap gap-2">
                {ANIMAL_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleEmojiSelect(emoji)}
                    className={`text-2xl w-11 h-11 rounded-xl flex items-center justify-center transition-all
                      ${selectedEmoji === emoji
                        ? "bg-primary/20 ring-2 ring-primary scale-110"
                        : "bg-muted hover:bg-muted/80"
                      }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {isEditingName && (
              <Button
                onClick={() => {
                  console.log("🖱️ [SETTINGS] Botão Salvar clicado");
                  handleSaveAccount();
                }}
                disabled={saving}
                className="w-full gap-2"
              >
                <Save className="h-4 w-4" />
                {saving ? "Salvando..." : "Salvar alterações"}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* ── SEÇÃO 2: WHATSAPP ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              Conecte seu WhatsApp
            </CardTitle>
            <CardDescription>Receba alertas e notícias direto no seu WhatsApp.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {whatsappSaved ? (
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-green-500" />
                  <p className="text-sm font-medium">✅ WhatsApp conectado: +{whatsappSaved}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive border-destructive/30"
                  disabled={savingWhatsApp}
                  onClick={handleDisconnectWhatsApp}
                >
                  Desconectar
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Número do WhatsApp</Label>
                  <Input
                    value={whatsappInput}
                    onChange={(e) => setWhatsappInput(e.target.value)}
                    placeholder="+55 11 99999-9999"
                    className="text-sm"
                  />
                  {whatsappDigits.length > 0 && whatsappDigits.length < 10 && (
                    <p className="text-xs text-destructive">Digite um número de WhatsApp válido com DDD</p>
                  )}
                </div>
                <Button
                  size="sm"
                  disabled={savingWhatsApp || !canConnect}
                  onClick={handleConnectWhatsApp}
                >
                  {savingWhatsApp ? "Conectando..." : "Conectar"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── SEÇÃO 3: ALFRED NO WHATSAPP ── */}
        <AlfredWhatsAppSettings />

        {/* ── SEÇÃO 3.5: TELEGRAM ── */}
        <TelegramConnectCard />


        {/* ── SEÇÃO 4: MINHAS CARTEIRAS ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Minhas Carteiras</CardTitle>
            <CardDescription>Gerencie suas carteiras conectadas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
              <div className="flex items-center gap-3">
                <span className="text-xl">🐳</span>
                <div>
                  <p className="text-sm font-medium text-foreground">Wallet Whaile</p>
                  <p className="text-xs text-muted-foreground">
                    {isPrivyConnected && privyAddress ? truncateAddress(privyAddress) : "Carteira principal"}
                  </p>
                </div>
              </div>
              <span className="text-xs text-primary font-medium px-2 py-1 rounded-full bg-primary/10">Principal</span>
            </div>

            {isExternalConnected && externalAccount && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🦊</span>
                  <div>
                    <p className="text-sm font-medium text-foreground">Carteira externa</p>
                    <p className="text-xs text-muted-foreground">{truncateAddress(externalAccount)}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10"
                  onClick={() => {
                    disconnectWallet();
                    toast.success("Carteira desconectada");
                  }}
                >
                  Desconectar
                </Button>
              </div>
            )}

            {!isExternalConnected && (
              <p className="text-xs text-muted-foreground text-center py-2">Nenhuma carteira externa conectada</p>
            )}
          </CardContent>
        </Card>

        {/* ── SEÇÃO 5: SOBRE & LEGAL ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Sobre & Legal</CardTitle>
            <CardDescription>Conheça a Whaile e nossas políticas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <button
              onClick={() => navigate('/about')}
              className="w-full text-left px-3 py-3 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 transition text-sm font-medium text-foreground"
            >
              Sobre a Whaile
            </button>
            <button
              onClick={() => navigate('/terms')}
              className="w-full text-left px-3 py-3 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 transition text-sm font-medium text-foreground"
            >
              Termos de Uso
            </button>
            <button
              onClick={() => navigate('/privacy')}
              className="w-full text-left px-3 py-3 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 transition text-sm font-medium text-foreground"
            >
              Política de Privacidade
            </button>
            <p className="text-xs text-muted-foreground text-center pt-2">
              Whaile · Solana Mainnet · contato@whaile.com.br
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
