import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { Label } from "@/components/ui/label";
import { Send, Copy, ExternalLink, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage, intlLocale } from "@/lib/i18n/messages";
import { toast } from "sonner";

interface TelegramConnection {
  telegram_chat_id: number;
  telegram_username: string | null;
  telegram_first_name: string | null;
  is_active: boolean;
  connected_at: string;
}

interface Prefs {
  telegram_enabled: boolean;
  telegram_morning_call: boolean;
  telegram_weekly_report: boolean;
  telegram_daily_summary: boolean;
  telegram_price_alerts: boolean;
}

const defaultPrefs: Prefs = {
  telegram_enabled: true,
  telegram_morning_call: true,
  telegram_weekly_report: true,
  telegram_daily_summary: true,
  telegram_price_alerts: true,
};

export const TelegramConnectCard: React.FC = () => {
  const { user } = useAuth();
  const { locale, t } = useLanguage();
  const [conn, setConn] = useState<TelegramConnection | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    void load();
    // Poll while waiting for connection
    const interval = setInterval(() => {
      if (code && !conn) void load();
    }, 3000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, code]);

  const load = async () => {
    if (!user?.id) return;
    try {
      const [{ data: c }, { data: p }] = await Promise.all([
        supabase
          .from("telegram_connections" as any)
          .select("telegram_chat_id, telegram_username, telegram_first_name, is_active, connected_at")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("alfred_preferences" as any)
          .select("telegram_enabled, telegram_morning_call, telegram_weekly_report, telegram_daily_summary, telegram_price_alerts")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);
      if (c) {
        setConn(c as any);
        // Clear pending code once connected
        setCode(null);
        setDeepLink(null);
      }
      if (p) setPrefs({ ...defaultPrefs, ...(p as any) });
    } catch (e) {
      console.error("[TelegramConnectCard] load error", e);
    } finally {
      setLoading(false);
    }
  };

  const generateCode = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("telegram-generate-code");
      if (error) throw error;
      setCode(data.code);
      setDeepLink(data.deepLink);
      setExpiresAt(Date.now() + (data.expiresInSeconds || 600) * 1000);
      toast.success(t("telegram.codeGenerated"));
    } catch (e) {
      console.error(e);
      toast.error(t("telegram.generateError"));
    } finally {
      setGenerating(false);
    }
  };

  const disconnect = async () => {
    if (!user?.id) return;
    try {
      await supabase.from("telegram_connections" as any).delete().eq("user_id", user.id);
      await supabase
        .from("profiles" as any)
        .update({ telegram_chat_id: null, telegram_username: null })
        .eq("user_id", user.id);
      setConn(null);
      toast.success(t("telegram.disconnectedToast"));
    } catch (e) {
      toast.error(t("wa.disconnectError"));
    }
  };

  const updatePref = async (key: keyof Prefs, value: boolean) => {
    if (!user?.id) return;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      await supabase
        .from("alfred_preferences" as any)
        .upsert({ user_id: user.id, ...next } as any, { onConflict: "user_id" });
    } catch (e) {
      toast.error(t("telegram.prefSaveError"));
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Send className="h-4 w-4" />
            Telegram
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">{t("common.loading")}</p>
        </CardContent>
      </Card>
    );
  }

  // CONNECTED STATE
  if (conn) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Send className="h-4 w-4" />
            Telegram
          </CardTitle>
          <CardDescription>
            {t("telegram.descConnected")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <div>
                <p className="text-sm font-medium">
                  {conn.telegram_username
                    ? fillMessage(t("telegram.connectedAs"), conn.telegram_username)
                    : t("telegram.connected")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {fillMessage(
                    t("telegram.since"),
                    new Date(conn.connected_at).toLocaleDateString(intlLocale(locale)),
                  )}
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="text-destructive border-destructive/30" onClick={disconnect}>
              {t("common.disconnect")}
            </Button>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="tg-master" className="font-medium">{t("telegram.notifications")}</Label>
              <Switch
                id="tg-master"
                checked={prefs.telegram_enabled}
                onCheckedChange={(v) => updatePref("telegram_enabled", v)}
              />
            </div>

            {prefs.telegram_enabled && (
              <div className="space-y-3 pl-2 border-l-2 border-muted">
                <div className="flex items-center justify-between">
                  <Label htmlFor="tg-mc" className="text-sm">{t("telegram.morningCall")}</Label>
                  <Switch
                    id="tg-mc"
                    checked={prefs.telegram_morning_call}
                    onCheckedChange={(v) => updatePref("telegram_morning_call", v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="tg-wr" className="text-sm">{t("telegram.weeklySummary")}</Label>
                  <Switch
                    id="tg-wr"
                    checked={prefs.telegram_weekly_report}
                    onCheckedChange={(v) => updatePref("telegram_weekly_report", v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="tg-ds" className="text-sm">{t("telegram.dailySummary")}</Label>
                  <Switch
                    id="tg-ds"
                    checked={prefs.telegram_daily_summary}
                    onCheckedChange={(v) => updatePref("telegram_daily_summary", v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="tg-pa" className="text-sm">{t("telegram.priceAlerts")}</Label>
                  <Switch
                    id="tg-pa"
                    checked={prefs.telegram_price_alerts}
                    onCheckedChange={(v) => updatePref("telegram_price_alerts", v)}
                  />
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // DISCONNECTED STATE
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Send className="h-4 w-4" />
          {t("telegram.connectTitle")}
        </CardTitle>
        <CardDescription>
          {t("telegram.descDisconnected")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!code ? (
          <Button onClick={generateCode} disabled={generating} className="w-full gap-2">
            <Send className="h-4 w-4" />
            {generating ? t("telegram.generating") : t("telegram.connectCta")}
          </Button>
        ) : (
          <div className="space-y-3">
            <div className="p-4 rounded-lg bg-muted border space-y-2 text-center">
              <p className="text-xs text-muted-foreground">{t("telegram.codeValid")}</p>
              <p className="text-3xl font-mono font-bold tracking-widest">{code}</p>
            </div>

            <a href={deepLink || "#"} target="_blank" rel="noopener noreferrer" className="block">
              <Button className="w-full gap-2">
                <ExternalLink className="h-4 w-4" />
                {t("telegram.openBot")}
              </Button>
            </a>

            <Button
              variant="outline"
              size="sm"
              className="w-full gap-2"
              onClick={() => {
                if (deepLink) {
                  navigator.clipboard.writeText(deepLink);
                  toast.success(t("telegram.linkCopied"));
                }
              }}
            >
              <Copy className="h-3 w-3" />
              {t("telegram.copyLink")}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              {t("telegram.orSend")} <code className="font-mono bg-muted px-1 rounded">/start {code}</code>
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
