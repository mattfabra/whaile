import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Download, 
  Smartphone, 
  Zap, 
  Shield, 
  Wifi,
  Check,
  Apple,
  Chrome
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import type { MessageKey } from "@/lib/i18n/messages";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallPWA() {
  const { t } = useLanguage();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(iOS);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      toast({
        title: t("pwa.toastInstalledTitle"),
        description: t("pwa.toastInstalledBody"),
      });
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, [t]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      toast({
        title: t("pwa.toastUnavailableTitle"),
        description: t("pwa.toastUnavailableBody"),
        variant: "destructive",
      });
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      toast({
        title: t("pwa.toastInstallingTitle"),
        description: t("pwa.toastInstallingBody"),
      });
    }

    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  const features: Array<{ icon: React.ReactNode; titleKey: MessageKey; descKey: MessageKey }> = [
    { icon: <Zap className="h-6 w-6" />, titleKey: "pwa.featFastTitle", descKey: "pwa.featFastDesc" },
    { icon: <Smartphone className="h-6 w-6" />, titleKey: "pwa.featNativeTitle", descKey: "pwa.featNativeDesc" },
    { icon: <Shield className="h-6 w-6" />, titleKey: "pwa.featSecureTitle", descKey: "pwa.featSecureDesc" },
    { icon: <Wifi className="h-6 w-6" />, titleKey: "pwa.featOfflineTitle", descKey: "pwa.featOfflineDesc" },
  ];

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl lg:max-w-6xl lg:px-6">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">{t("pwa.installTitle")}</h1>
        <p className="text-muted-foreground text-lg">
          {t("pwa.installSubtitle")}
        </p>
      </div>

      {isInstalled ? (
        <Card className="p-8 text-center bg-muted/30 border-primary/20">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/20 rounded-full mb-4">
            <Check className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-2">{t("pwa.alreadyInstalledTitle")}</h2>
          <p className="text-muted-foreground mb-6">
            {t("pwa.alreadyInstalledBody")}
          </p>
          <Button size="lg" onClick={() => window.location.href = '/'}>
            {t("pwa.openApp")}
          </Button>
        </Card>
      ) : (
        <>
          {isInstallable && (
            <Card className="p-8 mb-8 bg-muted/30 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-primary/10 rounded-full mb-6">
                <Download className="h-10 w-10 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-2">{t("pwa.readyTitle")}</h2>
              <p className="text-muted-foreground mb-6">
                {t("pwa.readyBody")}
              </p>
              <Button size="lg" onClick={handleInstallClick} className="gap-2">
                <Download className="h-5 w-5" />
                {t("pwa.installCta")}
              </Button>
            </Card>
          )}

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <Card className="p-6 bg-muted/30">
              <div className="flex items-center gap-3 text-primary mb-4">
                <Apple className="h-7 w-7" />
                <h3 className="text-xl font-semibold">{t("pwa.iosTitle")}</h3>
              </div>
              <div className="space-y-3 bg-background/50 p-5 rounded-lg">
                <p className="font-semibold text-sm">{t("pwa.iosIntro")}</p>
                <ol className="list-decimal list-inside space-y-2.5 text-sm text-muted-foreground">
                  <li>{t("pwa.iosStep1")}</li>
                  <li>{t("pwa.iosStep2")}</li>
                  <li>{t("pwa.iosStep3")}</li>
                  <li>{t("pwa.iosStep4")}</li>
                </ol>
              </div>
            </Card>

            <Card className="p-6 bg-muted/30">
              <div className="flex items-center gap-3 text-primary mb-4">
                <Chrome className="h-7 w-7" />
                <h3 className="text-xl font-semibold">{t("pwa.androidTitle")}</h3>
              </div>
              <div className="space-y-3 bg-background/50 p-5 rounded-lg">
                <p className="font-semibold text-sm">{t("pwa.androidIntro")}</p>
                <ol className="list-decimal list-inside space-y-2.5 text-sm text-muted-foreground">
                  <li>{t("pwa.androidStep1")}</li>
                  <li>{t("pwa.androidStep2")}</li>
                  <li>{t("pwa.androidStep3")}</li>
                  <li>{t("pwa.androidStep4")}</li>
                </ol>
              </div>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-8">
            {features.map((feature, index) => (
              <Card key={index} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-primary/10 rounded-lg text-primary">
                    {feature.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{t(feature.titleKey)}</h3>
                    <p className="text-sm text-muted-foreground">
                      {t(feature.descKey)}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-6 bg-muted/50">
            <h3 className="font-semibold mb-3">{t("pwa.whyTitle")}</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>{t("pwa.whyInstant")}</strong> {t("pwa.whyInstantBody")}</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>{t("pwa.whyOffline")}</strong> {t("pwa.whyOfflineBody")}</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>{t("pwa.whyNoStore")}</strong> {t("pwa.whyNoStoreBody")}</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>{t("pwa.whyUpdates")}</strong> {t("pwa.whyUpdatesBody")}</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>{t("pwa.whyStorage")}</strong> {t("pwa.whyStorageBody")}</span>
              </li>
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
