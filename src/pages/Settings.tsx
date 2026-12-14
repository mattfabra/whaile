import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Save, Pencil, MessageCircle, Phone } from "lucide-react";
import { GlassBackButton } from "@/components/ui/glass-back-button";
import { ExternalWalletBadge } from "@/components/wallet/ExternalWalletBadge";
import { WhatsAppConnectCard } from "@/components/settings/WhatsAppConnectCard";

import { buildAlfredWelcomeMessage } from "@/lib/whatsapp/welcomeMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { cn } from "@/lib/utils";
import type { AppLocale } from "@/lib/i18n/locale";
import { supabase } from "@/integrations/supabase/client";
import { ensureSupabaseProfile } from "@/lib/auth/ensureSupabaseProfile";
import { disconnectWhatsAppEverywhere } from "@/lib/whatsapp/disconnectWhatsApp";
import { claimWhatsAppNumber } from "@/lib/whatsapp/claimWhatsAppNumber";
import { toast } from "sonner";
import { SHOW_WHAILE_MASCOT } from "@/lib/theme/mascot";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { ExportPrivyKeyButton } from "@/components/legal/ExportPrivyKeyButton";
import { ExternalWalletLogo, getExternalWalletLabel } from "@/components/wallet/ExternalWalletLogo";
import { LegalFooter } from "@/components/legal/LegalFooter";
import {
  persistColorMode,
  readColorMode,
  subscribeColorMode,
  type ColorMode,
} from "@/lib/theme/colorMode";

const ANIMAL_EMOJIS = ["🐳", "🦊", "🐼", "🐸", "🐵", "🦁", "🐯", "🐶", "🐱", "🦄", "🐙", "🦉"];

const withTimeout = async <T,>(
  promise: PromiseLike<T>,
  label: string,
  timeoutMs = 12000,
  timeoutTemplate = "{label} demorou demais. Tente novamente.",
): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(timeoutTemplate.replace("{label}", label))), timeoutMs);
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
  const { locale, setLocale, t } = useLanguage();
  const { isExternalConnected, externalAccount, isPrivyConnected, privyAddress, disconnectWallet, externalWalletClientType } = useUnifiedWallet();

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
  const [colorMode, setColorMode] = useState<ColorMode>(() => readColorMode());

  useEffect(() => {
    const unsubscribe = subscribeColorMode(() => setColorMode(readColorMode()));
    return () => { unsubscribe(); };
  }, []);

  const syncColorModeToProfile = async (mode: ColorMode) => {
    const uid = user?.id ?? profile?.user_id;
    if (!uid) return;
    try {
      const { data } = await supabase.from("profiles").select("preferences").eq("user_id", uid).maybeSingle();
      const prefs = (data?.preferences && typeof data.preferences === "object" ? data.preferences : {}) as Record<string, unknown>;
      await supabase
        .from("profiles")
        .update({ preferences: { ...prefs, colorMode: mode } } as any)
        .eq("user_id", uid);
    } catch {
      /* best-effort */
    }
  };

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
    if (name.length < 3) return t("settings.nameMin");
    if (name.length > 20) return t("settings.nameMax");
    if (!/^[a-zA-Z0-9_]+$/.test(name)) return t("settings.nameChars");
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
        t("settings.prepareSessionLabel"),
        12000,
        t("settings.timeoutError")
      );
      const userId = ensuredProfile?.user_id ?? user?.id;
      console.log("💾 [SETTINGS] userId:", userId);
      if (!userId) {
        toast.error(t("settings.sessionPrepareError"));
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
        t("settings.saveProfileLabel"),
        12000,
        t("settings.timeoutError")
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
        throw new Error(t("settings.profileNotUpdated"));
      }

      console.log("✅ [SETTINGS] Update OK:", data);

      // Dispara update otimista imediato na UI
      window.dispatchEvent(new CustomEvent("profile-updated", {
        detail: { ...data, _renderKey: Date.now() },
      }));

      setIsEditingName(false);
      toast.success(t("settings.profileUpdated"));
      void withTimeout(
        refreshProfile(userId),
        t("settings.refreshScreenLabel"),
        8000,
        t("settings.timeoutError"),
      ).catch((refreshError) => {
        console.warn("⚠️ [SETTINGS] Refresh pós-save falhou, mantendo atualização local:", refreshError);
      });
    } catch (err: any) {
      console.error("❌ [SETTINGS] Erro ao salvar perfil:", err);
      toast.error(
        t("settings.profileSaveError").replace(
          "{message}",
          err?.message || t("settings.profileSaveErrorFallback"),
        ),
      );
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
      toast.error(
        (privyAddress || externalAccount)
          ? t("wa.sessionError")
          : t("wa.notAuthenticated"),
      );
      return;
    }
    setSavingWhatsApp(true);
    try {
      const claimed = await claimWhatsAppNumber(userId, whatsappDigits);
      if (claimed.ok === false) {
        toast.error(claimed.message);
        return;
      }

      // Try to send verification — don't block if it fails
      try {
        console.log("📨 [SETTINGS] Enviando mensagem de verificação...");
        const { error: sendError } = await supabase.functions.invoke("send-whatsapp", {
          body: {
            phone: claimed.phone,
            message: buildAlfredWelcomeMessage(profile?.display_name || profile?.username),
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

      setWhatsappSaved(claimed.phone);
      setWhatsappInput("");
      await refreshProfile(userId);
      toast.success(t("wa.connectedSuccess"));
    } catch {
      toast.error(t("wa.connectError"));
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
        toast.error(t("wa.identifyError"));
        return;
      }

      await disconnectWhatsAppEverywhere(userId, whatsappSaved);

      setWhatsappSaved(null);
      setWhatsappInput("");
      await refreshProfile(userId);
      toast.success(t("wa.disconnectedSuccess"));
    } catch {
      toast.error(t("wa.disconnectError"));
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
        <GlassBackButton onClick={() => navigate(-1)} />
        <h1 className="text-lg font-semibold text-foreground">{t("settings.title")}</h1>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-6 lg:max-w-4xl lg:px-6 lg:py-8">
        {/* ── SEÇÃO 1: MINHA CONTA ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("settings.myAccount")}</CardTitle>
            <CardDescription>{t("settings.myAccountHint")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Display name */}
            <div className="space-y-2">
              <Label htmlFor="displayName">{t("settings.displayName")}</Label>
              <div className="flex gap-2 items-center">
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder={t("settings.yourName")}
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
              <p className="text-xs text-muted-foreground">{t("settings.nameHint")}</p>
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
                {saving ? t("common.saving") : t("common.save")}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* ── LANGUAGE ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("settings.language")}</CardTitle>
            <CardDescription>{t("settings.languageHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {(["pt", "en"] as AppLocale[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => void setLocale(code)}
                  className={cn(
                    "h-11 rounded-xl border text-sm font-medium transition-colors",
                    locale === code
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-muted/40",
                  )}
                >
                  {code === "pt" ? t("lang.pt") : t("lang.en")}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── SEÇÃO 2: WHATSAPP ── */}
        <WhatsAppConnectCard />








        {/* ── SEÇÃO 4: MINHAS CARTEIRAS ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("settings.myWallets")}</CardTitle>
            <CardDescription>{t("settings.myWalletsHint")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
              <div className="flex items-center gap-3">
                {SHOW_WHAILE_MASCOT ? <WhaileAvatar size={32} interactive={false} /> : null}
                <div>
                  <p className="text-sm font-medium text-foreground">{t("settings.walletWhaile")}</p>
                  <p className="text-xs text-muted-foreground">
                    {isPrivyConnected && privyAddress ? truncateAddress(privyAddress) : t("settings.mainWallet")}
                  </p>
                </div>
              </div>
              <span className="text-xs text-primary font-medium px-2 py-1 rounded-full bg-primary/10">{t("settings.mainWallet")}</span>
            </div>
            {isPrivyConnected && privyAddress && !isExternalConnected && (
              <ExportPrivyKeyButton address={privyAddress} />
            )}
            {isExternalConnected && (
              <p className="text-xs text-muted-foreground">{t("settings.externalKeyHint")}</p>
            )}

            {isExternalConnected && externalAccount && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center gap-3">
                  <ExternalWalletLogo clientType={externalWalletClientType} />
                  <div>
                    <p className="text-sm font-medium text-foreground">{getExternalWalletLabel(externalWalletClientType)}</p>
                    <p className="text-xs text-muted-foreground">{truncateAddress(externalAccount)}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10"
                  onClick={() => {
                    disconnectWallet();
                    toast.success(t("settings.walletDisconnected"));
                  }}
                >
                  {t("common.disconnect")}
                </Button>
              </div>
            )}

            {!isExternalConnected && (
              <p className="text-xs text-muted-foreground text-center py-2">{t("settings.noExternalWallet")}</p>
            )}
          </CardContent>
        </Card>

        {/* ── SEÇÃO 5: APARÊNCIA ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("settings.appearance")}</CardTitle>
            <CardDescription>{t("settings.appearanceHint")}</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {(["dark", "light"] as ColorMode[]).map((mode) => {
              const selected = colorMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  className={`min-h-11 rounded-xl border px-3 py-3 text-sm font-medium transition ${
                    selected
                      ? "border-primary bg-primary/15 text-foreground ring-2 ring-primary/40"
                      : "border-border bg-muted/30 text-muted-foreground hover:bg-muted/60"
                  }`}
                  onClick={() => {
                    persistColorMode(mode);
                    setColorMode(mode);
                    void syncColorModeToProfile(mode);
                    toast.success(mode === "light" ? t("settings.lightMode") : t("settings.darkMode"));
                  }}
                >
                  {mode === "light" ? t("settings.lightMode") : t("settings.darkMode")}
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* ── SEÇÃO 6: SOBRE & LEGAL ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("settings.aboutLegal")}</CardTitle>
            <CardDescription>{t("settings.aboutLegalHint")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <button
              onClick={() => navigate('/about')}
              className="w-full text-left px-3 py-3 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 transition text-sm font-medium text-foreground"
            >
              {t("about.title")}
            </button>
            <button
              onClick={() => navigate('/terms')}
              className="w-full text-left px-3 py-3 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 transition text-sm font-medium text-foreground"
            >
              {t("settings.terms")}
            </button>
            <button
              onClick={() => navigate('/privacy')}
              className="w-full text-left px-3 py-3 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 transition text-sm font-medium text-foreground"
            >
              {t("settings.privacy")}
            </button>
            <button
              onClick={() => navigate('/riscos')}
              className="w-full text-left px-3 py-3 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 transition text-sm font-medium text-foreground"
            >
              {t("settings.risks")}
            </button>
            <LegalFooter />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
