import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Check, Pencil, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { supabase } from "@/integrations/supabase/client";
import { hexToHslConverter } from "@/utils/themeUtils";
import { toast } from "sonner";

const ANIMAL_EMOJIS = ["🐳", "🦊", "🐼", "🐸", "🐵", "🦁", "🐯", "🐶", "🐱", "🦄", "🐙", "🦉"];

const ACCENT_COLORS = [
  { name: "Azul Whaile", primary: "#3B82F6", accent: "#3B82F6" },
  { name: "Verde", primary: "#22c55e", accent: "#22c55e" },
  { name: "Lavanda", primary: "#9b87f5", accent: "#9b87f5" },
  { name: "Rosa", primary: "#ec4899", accent: "#ec4899" },
  { name: "Bronze", primary: "#c4a882", accent: "#d4956a" },
];

const SLIPPAGE_PRESETS = [0.1, 0.5, 1];

const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const { isConnected, address, walletType, isExternalConnected, externalAccount, isPrivyConnected, privyAddress, disconnectWallet } = useUnifiedWallet();
  const disconnectExternalWallet = () => {};

  // Account
  const [displayName, setDisplayName] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("🐳");
  const [nameError, setNameError] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);

  // WhatsApp
  const [whatsappInput, setWhatsappInput] = useState("");
  const [whatsappSaved, setWhatsappSaved] = useState<string | null>(null);
  const [savingWhatsApp, setSavingWhatsApp] = useState(false);

  // Appearance
  const [selectedColor, setSelectedColor] = useState(0);

  // Preferences
  const [language, setLanguage] = useState<"pt" | "en">("pt");
  const [slippage, setSlippage] = useState("0.5");
  const [notifications, setNotifications] = useState(true);

  // Loading
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      const savedWa = (profile as any).whatsapp_number || null;
      setWhatsappSaved(savedWa);
      if (!savedWa) setWhatsappInput("");
      setDisplayName(profile.display_name || "");
      setSelectedEmoji(profile.preferences?.emoji || "🐳");
      setNotifications(profile.preferences?.notifications !== false);
      setSlippage(String(profile.preferences?.slippage ?? "0.5"));
      setLanguage(profile.preferences?.language || "pt");

      const currentColor = profile.preferences?.customThemeColor;
      if (currentColor) {
        const idx = ACCENT_COLORS.findIndex(c => c.primary === currentColor);
        if (idx >= 0) setSelectedColor(idx);
      }
    }
  }, [profile]);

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
    if (!user?.id) return;
    const error = validateName(displayName);
    if (error) { setNameError(error); return; }

    setSaving(true);
    try {
      const currentPrefs = profile?.preferences || {};
      const { error: dbError } = await supabase
        .from("profiles")
        .update({
          display_name: displayName,
          preferences: { ...currentPrefs, emoji: selectedEmoji },
        })
        .eq("user_id", user.id);

      if (dbError) throw dbError;
      await refreshProfile();
      setIsEditingName(false);
      toast.success("Perfil atualizado!");
    } catch {
      toast.error("Erro ao salvar perfil");
    } finally {
      setSaving(false);
    }
  };

  const handleEmojiSelect = async (emoji: string) => {
    setSelectedEmoji(emoji);
    if (!user?.id) return;
    try {
      const currentPrefs = profile?.preferences || {};
      await supabase
        .from("profiles")
        .update({
          preferences: { ...currentPrefs, emoji },
        })
        .eq("user_id", user.id);
      await refreshProfile();
      toast.success("Avatar atualizado!");
    } catch {
      toast.error("Erro ao atualizar avatar");
    }
  };

  const handleNotificationsChange = async (value: boolean) => {
    setNotifications(value);
    if (!user?.id) return;
    try {
      const currentPrefs = profile?.preferences || {};
      await supabase
        .from("profiles")
        .update({
          preferences: { ...currentPrefs, notifications: value },
        })
        .eq("user_id", user.id);
      await refreshProfile();
      toast.success(value ? "Notificações ativadas" : "Notificações desativadas");
    } catch {
      toast.error("Erro ao salvar notificações");
    }
  };

  const handleColorSelect = async (index: number) => {
    setSelectedColor(index);
    if (!user?.id) return;

    const color = ACCENT_COLORS[index];
    const hsl = hexToHslConverter(color.primary);
    const accentHsl = hexToHslConverter(color.accent);

    document.documentElement.style.setProperty("--primary", hsl);
    document.documentElement.style.setProperty("--accent", accentHsl);
    document.documentElement.style.setProperty("--ring", hsl);

    // Sync to localStorage so ThemeManager can restore on reload
    try {
      const savedData = JSON.parse(localStorage.getItem('whAileUserData') || '{}');
      savedData.theme = 'custom';
      savedData.customThemeColor = color.primary;
      savedData.accentColor = color.accent;
      localStorage.setItem('whAileUserData', JSON.stringify(savedData));
    } catch {}

    try {
      const currentPrefs = profile?.preferences || {};
      await supabase
        .from("profiles")
        .update({
          preferences: {
            ...currentPrefs,
            customThemeColor: color.primary,
            accentColor: color.accent,
            theme: "custom",
          },
        })
        .eq("user_id", user.id);
      await refreshProfile();
      toast.success("Cor atualizada!");
    } catch {
      toast.error("Erro ao atualizar cor");
    }
  };

  const handleSavePreferences = async () => {
    if (!user?.id) return;
    setSaving(true);
    try {
      const currentPrefs = profile?.preferences || {};
      const { error } = await supabase
        .from("profiles")
        .update({
          preferences: {
            ...currentPrefs,
            language,
            slippage: parseFloat(slippage) || 0.5,
            notifications,
          },
        })
        .eq("user_id", user.id);
      if (error) throw error;
      await refreshProfile();
      toast.success("Preferências salvas!");
    } catch {
      toast.error("Erro ao salvar preferências");
    } finally {
      setSaving(false);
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
        {/* ── MINHA CONTA ── */}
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
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsEditingName(true)}
                    className="shrink-0"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {nameError && (
                <p className="text-xs text-destructive">{nameError}</p>
              )}
              <p className="text-xs text-muted-foreground">
                3-20 caracteres. Letras, números e underline apenas.
              </p>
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
                onClick={handleSaveAccount}
                disabled={saving || !!nameError}
                className="w-full gap-2"
              >
                <Save className="h-4 w-4" />
                Salvar alterações
              </Button>
            )}
          </CardContent>
        </Card>

        {/* ── APARÊNCIA ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Aparência</CardTitle>
            <CardDescription>Escolha a cor de destaque da plataforma</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {ACCENT_COLORS.map((color, i) => (
                <button
                  key={color.name}
                  onClick={() => handleColorSelect(i)}
                  className="flex flex-col items-center gap-1.5 group"
                  title={color.name}
                >
                  <div className="relative">
                    {/* For Bronze, show dual-tone */}
                    {color.name === "Bronze" ? (
                      <div
                        className={`w-10 h-10 rounded-full overflow-hidden transition-all
                          ${selectedColor === i
                            ? "ring-2 ring-offset-2 ring-offset-background ring-primary scale-110"
                            : "ring-1 ring-border group-hover:scale-105"
                          }`}
                        style={{
                          background: `linear-gradient(135deg, ${color.primary} 50%, ${color.accent} 50%)`,
                        }}
                      />
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-full transition-all
                          ${selectedColor === i
                            ? "ring-2 ring-offset-2 ring-offset-background ring-primary scale-110"
                            : "ring-1 ring-border group-hover:scale-105"
                          }`}
                        style={{ backgroundColor: color.primary }}
                      />
                    )}
                    {selectedColor === i && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Check className="h-4 w-4 text-white drop-shadow" />
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground">{color.name}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── PREFERÊNCIAS ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Preferências</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Language */}
            <div className="space-y-2">
              <Label>Idioma</Label>
              <div className="flex gap-2">
                {(["pt", "en"] as const).map((lang) => (
                  <Button
                    key={lang}
                    variant={language === lang ? "default" : "outline"}
                    size="sm"
                    onClick={() => setLanguage(lang)}
                  >
                    {lang === "pt" ? "Português" : "English"}
                  </Button>
                ))}
              </div>
            </div>

            <Separator />

            {/* Slippage */}
            <div className="space-y-2">
              <Label>Margem de variação do preço</Label>
              <p className="text-xs text-muted-foreground">
                Ao trocar moedas, o preço pode mudar entre o momento que você clica e a
                confirmação. Essa margem define o quanto de diferença você aceita. Se o
                preço variar além desse limite, a troca é cancelada automaticamente para
                proteger você.
              </p>
              <div className="flex gap-2 items-center">
                {SLIPPAGE_PRESETS.map((val) => (
                  <Button
                    key={val}
                    variant={parseFloat(slippage) === val ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSlippage(String(val))}
                  >
                    {val}%
                  </Button>
                ))}
                <div className="relative flex-1 max-w-[100px]">
                  <Input
                    type="number"
                    min="0.01"
                    max="50"
                    step="0.1"
                    value={slippage}
                    onChange={(e) => setSlippage(e.target.value)}
                    className="pr-6 text-sm"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                    %
                  </span>
                </div>
              </div>
            </div>

            <Separator />

            {/* Notifications */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Notificações</Label>
                <p className="text-xs text-muted-foreground">
                  Receba alertas sobre transações e atualizações
                </p>
              </div>
              <Switch
                checked={notifications}
                onCheckedChange={handleNotificationsChange}
              />
            </div>

            <Button
              onClick={handleSavePreferences}
              disabled={saving}
              className="w-full gap-2"
            >
              <Save className="h-4 w-4" />
              Salvar preferências
            </Button>
          </CardContent>
        </Card>

        {/* ── WHATSAPP ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </CardTitle>
            <CardDescription>Receba alertas e notificações no WhatsApp</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {whatsappNumber && !isEditingWhatsApp ? (
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-green-500" />
                  <div>
                    <p className="text-sm font-medium">+{whatsappNumber}</p>
                    <p className="text-xs text-green-500">Conectado</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditingWhatsApp(true)}
                  >
                    Alterar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive border-destructive/30"
                    onClick={async () => {
                      if (!user?.id) return;
                      setSavingWhatsApp(true);
                      try {
                        await supabase
                          .from("profiles")
                          .update({ whatsapp_number: null } as any)
                          .eq("user_id", user.id);
                        setWhatsappNumber("");
                        await refreshProfile();
                        toast.success("WhatsApp desconectado");
                      } catch {
                        toast.error("Erro ao desconectar");
                      } finally {
                        setSavingWhatsApp(false);
                      }
                    }}
                    disabled={savingWhatsApp}
                  >
                    Desconectar
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Número do WhatsApp</Label>
                  <Input
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ""))}
                    placeholder="5511999999999"
                    className="text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    {whatsappNumber.length > 0 && whatsappNumber.replace(/\D/g, "").length < 10
                      ? "Digite um número de WhatsApp válido com DDD"
                      : "Apenas dígitos com código do país (ex: 5511999999999)"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={async () => {
                      if (!user?.id) return;
                      
                      // Format: keep only digits
                      let formatted = whatsappNumber.replace(/\D/g, "");
                      
                      // Validate minimum 10 digits
                      if (formatted.length < 10) {
                        toast.error("Digite um número de WhatsApp válido com DDD");
                        return;
                      }
                      
                      // Add country code if missing
                      if (!formatted.startsWith("55")) {
                        formatted = "55" + formatted;
                      }
                      
                      setSavingWhatsApp(true);
                      try {
                        // Save to profile
                        const { error: dbError } = await supabase
                          .from("profiles")
                          .update({ whatsapp_number: formatted } as any)
                          .eq("user_id", user.id);
                        
                        if (dbError) throw dbError;
                        
                        // Send verification message
                        await supabase.functions.invoke("send-whatsapp", {
                          body: {
                            phone: formatted,
                            message: "Olá! 👋 Sou Alfred, seu assistente financeiro da Whaile. Seu WhatsApp foi conectado com sucesso! 🐋",
                            type: "verification",
                            userId: user.id,
                          },
                        });

                        setWhatsappNumber(formatted);
                        setIsEditingWhatsApp(false);
                        await refreshProfile();
                        toast.success("WhatsApp conectado! Verifique sua mensagem de confirmação.");
                      } catch {
                        toast.error("Erro ao conectar WhatsApp");
                      } finally {
                        setSavingWhatsApp(false);
                      }
                    }}
                    disabled={savingWhatsApp || whatsappNumber.replace(/\D/g, "").length < 10}
                    size="sm"
                  >
                    {savingWhatsApp ? "Conectando..." : "Conectar WhatsApp"}
                  </Button>
                  {isEditingWhatsApp && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setIsEditingWhatsApp(false);
                        setWhatsappNumber((profile as any)?.whatsapp_number || "");
                      }}
                    >
                      Cancelar
                    </Button>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── MINHAS CARTEIRAS ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Minhas Carteiras</CardTitle>
            <CardDescription>Gerencie suas carteiras conectadas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* WhAiLe Wallet — always shown */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
              <div className="flex items-center gap-3">
                <span className="text-xl">🐳</span>
                <div>
                  <p className="text-sm font-medium text-foreground">Wallet Whaile</p>
                  <p className="text-xs text-muted-foreground">
                    {isPrivyConnected && privyAddress
                      ? truncateAddress(privyAddress)
                      : "Carteira principal"}
                  </p>
                </div>
              </div>
              <span className="text-xs text-primary font-medium px-2 py-1 rounded-full bg-primary/10">
                Principal
              </span>
            </div>

            {/* External wallets */}
            {isExternalConnected && externalAccount && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🦊</span>
                  <div>
                    <p className="text-sm font-medium text-foreground">Carteira externa</p>
                    <p className="text-xs text-muted-foreground">
                      {truncateAddress(externalAccount)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10"
                  onClick={() => {
                    disconnectExternalWallet();
                    disconnectWallet();
                    toast.success("Carteira desconectada");
                  }}
                >
                  Desconectar
                </Button>
              </div>
            )}

            {!isExternalConnected && (
              <p className="text-xs text-muted-foreground text-center py-2">
                Nenhuma carteira externa conectada
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
