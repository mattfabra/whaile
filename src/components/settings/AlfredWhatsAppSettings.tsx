import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Bot, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { toast } from "sonner";

const AVAILABLE_TOKENS = [
  "BTC", "ETH", "SOL", "USDT", "USDC", "BONK", "JUP", "PAXG",
  "AAPLx", "TSLAx", "NVDAx", "MSFTx", "GOOGLx", "AMZNx", "METAx", "COINx", "MSTRx", "SPYx",
];
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAY_KEYS: Array<{ value: string; key: MessageKey }> = [
  { value: "0", key: "day.sun" },
  { value: "1", key: "day.mon" },
  { value: "2", key: "day.tue" },
  { value: "3", key: "day.wed" },
  { value: "4", key: "day.thu" },
  { value: "5", key: "day.fri" },
  { value: "6", key: "day.sat" },
];

interface Preferences {
  morning_call_enabled: boolean;
  morning_call_hour: number;
  morning_call_minute: number;
  weekly_report_enabled: boolean;
  weekly_report_day: number;
  tokens_of_interest: string[];
}

const defaultPrefs: Preferences = {
  morning_call_enabled: false,
  morning_call_hour: 8,
  morning_call_minute: 0,
  weekly_report_enabled: false,
  weekly_report_day: 0,
  tokens_of_interest: ["BTC", "ETH", "SOL"],
};

export const AlfredWhatsAppSettings: React.FC = () => {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const [prefs, setPrefs] = useState<Preferences>(defaultPrefs);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const hasWhatsApp = !!profile?.whatsapp_number;

  useEffect(() => {
    if (!user?.id) return;
    loadPreferences();
  }, [user?.id]);

  const loadPreferences = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await supabase
        .from("alfred_preferences" as any)
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data && !error) {
        const d = data as any;
        setPrefs({
          morning_call_enabled: d.morning_call_enabled ?? false,
          morning_call_hour: d.morning_call_hour ?? 8,
          morning_call_minute: d.morning_call_minute ?? 0,
          weekly_report_enabled: d.weekly_report_enabled ?? false,
          weekly_report_day: d.weekly_report_day ?? 0,
          tokens_of_interest: d.tokens_of_interest ?? ["BTC", "ETH", "SOL"],
        });
      }
      setLoaded(true);
    } catch (e) {
      console.error("Error loading alfred preferences:", e);
      setLoaded(true);
    }
  };

  const handleSave = async () => {
    if (!user?.id) {
      toast.error(t("alfred.userNotAuth"));
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("alfred_preferences" as any)
        .upsert(
          {
            user_id: user.id,
            ...prefs,
          } as any,
          { onConflict: "user_id" }
        );

      if (error) throw error;
      toast.success(t("alfred.prefsSaved"));
    } catch (e) {
      console.error("Error saving alfred preferences:", e);
      toast.error(t("alfred.prefsSaveError"));
    } finally {
      setSaving(false);
    }
  };

  const toggleToken = (token: string) => {
    setPrefs((prev) => {
      const current = prev.tokens_of_interest;
      if (current.includes(token)) {
        if (current.length <= 1) return prev; // At least 1 token
        return { ...prev, tokens_of_interest: current.filter((t) => t !== token) };
      }
      return { ...prev, tokens_of_interest: [...current, token] };
    });
  };

  if (!hasWhatsApp) {
    return (
      <Card className="opacity-60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Bot className="h-4 w-4" />
            Whaile no WhatsApp
          </CardTitle>
          <CardDescription>
            Conecte seu WhatsApp acima para configurar o Morning Call e Resumo Semanal.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Bot className="h-4 w-4" />
          Whaile no WhatsApp
        </CardTitle>
        <CardDescription>
          Configure notificações automáticas da Whaile no seu WhatsApp.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Morning Call */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="morning-call" className="font-medium">
 Morning Call
            </Label>
            <Switch
              id="morning-call"
              checked={prefs.morning_call_enabled}
              onCheckedChange={(v) => setPrefs((p) => ({ ...p, morning_call_enabled: v }))}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Receba um resumo diário com preços e variações dos seus tokens.
          </p>

          {prefs.morning_call_enabled && (
            <div className="flex gap-3 items-center pl-1">
              <Label htmlFor="morning-hour" className="text-sm text-muted-foreground">
                Horário:
              </Label>
              <select
                id="morning-hour"
                value={prefs.morning_call_hour}
                onChange={(e) => setPrefs((p) => ({ ...p, morning_call_hour: Number(e.target.value) }))}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, "0")}h
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Weekly Report */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="weekly-report" className="font-medium">
 Resumo Semanal
            </Label>
            <Switch
              id="weekly-report"
              checked={prefs.weekly_report_enabled}
              onCheckedChange={(v) => setPrefs((p) => ({ ...p, weekly_report_enabled: v }))}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Receba um resumo semanal do mercado e do seu portfólio.
          </p>

          {prefs.weekly_report_enabled && (
            <div className="flex gap-3 items-center pl-1">
              <Label htmlFor="weekly-day" className="text-sm text-muted-foreground">
                Dia:
              </Label>
              <select
                id="weekly-day"
                value={prefs.weekly_report_day}
                onChange={(e) => setPrefs((p) => ({ ...p, weekly_report_day: Number(e.target.value) }))}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                {DAY_KEYS.map((d) => (
                  <option key={d.value} value={Number(d.value)}>
                    {t(d.key)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Tokens of interest */}
        <div className="space-y-3">
          <Label className="font-medium">Tokens de interesse</Label>
          <p className="text-xs text-muted-foreground">
            Selecione quais tokens você quer acompanhar no Morning Call e Resumo Semanal.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {AVAILABLE_TOKENS.map((token) => (
              <label
                key={token}
                className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 hover:bg-muted cursor-pointer"
              >
                <Checkbox
                  checked={prefs.tokens_of_interest.includes(token)}
                  onCheckedChange={() => toggleToken(token)}
                />
                <span className="text-sm font-medium">{token}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Save */}
        <Button onClick={handleSave} disabled={saving} className="w-full gap-2">
          <Save className="h-4 w-4" />
          {saving ? "Salvando..." : "Salvar preferências"}
        </Button>
      </CardContent>
    </Card>
  );
};
