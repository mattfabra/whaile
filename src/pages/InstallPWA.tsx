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

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallPWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Check if iOS
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(iOS);

    // Listen for beforeinstallprompt event
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Listen for app installed event
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      toast({
        title: "App Installed! 🎉",
        description: "WhAiLe has been added to your home screen.",
      });
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      toast({
        title: "Installation Not Available",
        description: "Please use your browser's menu to install the app.",
        variant: "destructive",
      });
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      toast({
        title: "Installing...",
        description: "WhAiLe is being installed to your device.",
      });
    }

    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  const features = [
    {
      icon: <Zap className="h-6 w-6" />,
      title: "Lightning Fast",
      description: "Instant loading with offline support"
    },
    {
      icon: <Smartphone className="h-6 w-6" />,
      title: "Native Feel",
      description: "Works like a real mobile app"
    },
    {
      icon: <Shield className="h-6 w-6" />,
      title: "Secure",
      description: "Bank-level encryption and security"
    },
    {
      icon: <Wifi className="h-6 w-6" />,
      title: "Works Offline",
      description: "Access your data without internet"
    }
  ];

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Install WhAiLe App</h1>
        <p className="text-muted-foreground text-lg">
          Get the best DeFi experience on your device
        </p>
      </div>

      {isInstalled ? (
        <Card className="p-8 text-center bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/20 rounded-full mb-4">
            <Check className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-2">App Already Installed! 🎉</h2>
          <p className="text-muted-foreground mb-6">
            WhAiLe is installed on your device. Open it from your home screen!
          </p>
          <Button size="lg" onClick={() => window.location.href = '/'}>
            Open App
          </Button>
        </Card>
      ) : (
        <>
          {isInstallable && (
            <Card className="p-8 mb-8 bg-gradient-to-br from-primary/5 to-secondary/5 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-primary/10 rounded-full mb-6">
                <Download className="h-10 w-10 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Ready to Install</h2>
              <p className="text-muted-foreground mb-6">
                Add WhAiLe to your home screen for quick access
              </p>
              <Button size="lg" onClick={handleInstallClick} className="gap-2">
                <Download className="h-5 w-5" />
                Install App
              </Button>
            </Card>
          )}

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* iOS Installation */}
            <Card className="p-6 bg-gradient-to-br from-primary/5 to-secondary/5">
              <div className="flex items-center gap-3 text-primary mb-4">
                <Apple className="h-7 w-7" />
                <h3 className="text-xl font-semibold">Como Instalar no iOS</h3>
              </div>
              <div className="space-y-3 bg-background/50 p-5 rounded-lg">
                <p className="font-semibold text-sm">Siga estes passos no iPhone ou iPad:</p>
                <ol className="list-decimal list-inside space-y-2.5 text-sm text-muted-foreground">
                  <li>Toque no botão <strong>Compartilhar</strong> (quadrado com seta) no Safari</li>
                  <li>Role para baixo e toque em <strong>"Adicionar à Tela de Início"</strong></li>
                  <li>Toque em <strong>"Adicionar"</strong> para confirmar</li>
                  <li>Pronto! Encontre o ícone do WhAiLe na sua tela inicial</li>
                </ol>
              </div>
            </Card>

            {/* Android Installation */}
            <Card className="p-6 bg-gradient-to-br from-secondary/5 to-primary/5">
              <div className="flex items-center gap-3 text-primary mb-4">
                <Chrome className="h-7 w-7" />
                <h3 className="text-xl font-semibold">Como Instalar no Android</h3>
              </div>
              <div className="space-y-3 bg-background/50 p-5 rounded-lg">
                <p className="font-semibold text-sm">Siga estes passos no Chrome ou outro navegador:</p>
                <ol className="list-decimal list-inside space-y-2.5 text-sm text-muted-foreground">
                  <li>Abra o menu do navegador (três pontos no canto superior)</li>
                  <li>Toque em <strong>"Adicionar à tela inicial"</strong> ou <strong>"Instalar app"</strong></li>
                  <li>Toque em <strong>"Instalar"</strong> para confirmar</li>
                  <li>Pronto! Encontre o ícone do WhAiLe na sua tela inicial</li>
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
                    <h3 className="font-semibold mb-1">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-6 bg-muted/50">
            <h3 className="font-semibold mb-3">Why Install WhAiLe?</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>Instant Access:</strong> Open directly from your home screen</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>Offline Mode:</strong> View your portfolio even without internet</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>No App Store:</strong> No need to download from App Store or Play Store</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>Auto Updates:</strong> Always get the latest features automatically</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <span><strong>Less Storage:</strong> Takes up minimal space on your device</span>
              </li>
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
