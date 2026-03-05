import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ShieldCheck, Mail, Loader2, ExternalLink } from 'lucide-react';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { toast } from 'sonner';

interface WalletOnboardingProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Detect if running inside an iframe */
const isInIframe = (): boolean => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

export const WalletOnboarding: React.FC<WalletOnboardingProps> = ({ open, onOpenChange }) => {
  const { createWallet, hasWallet, privyAvailable } = usePrivyWallet();
  const { connect, isConnecting } = useWalletConnection();
  const [isCreating, setIsCreating] = useState(false);
  const inIframe = isInIframe();

  // Close dialog when wallet is created
  React.useEffect(() => {
    if (hasWallet && open) {
      onOpenChange(false);
      setIsCreating(false);
    }
  }, [hasWallet, open, onOpenChange]);

  const handleOpenInNewTab = () => {
    window.open(window.location.href, '_blank');
    toast.info('Abra a nova aba e tente novamente por lá.');
  };

  const handleCreateWallet = async () => {
    // If in iframe and Privy isn't available, guide user to new tab
    if (inIframe && !privyAvailable) {
      handleOpenInNewTab();
      return;
    }

    if (!privyAvailable) {
      toast.error('Privy SDK não está pronto. Recarregue a página e tente novamente.');
      return;
    }

    try {
      setIsCreating(true);
      await createWallet();
      // Privy modal opens → wallet created after auth
    } catch (error: any) {
      console.error('[WalletOnboarding] Create wallet error:', error);
      if (error?.message === 'PRIVY_NOT_AVAILABLE') {
        if (inIframe) {
          handleOpenInNewTab();
        } else {
          toast.error('Privy não disponível. Recarregue a página.');
        }
      } else if (!error?.message?.includes('closed') && !error?.message?.includes('cancelled')) {
        toast.error('Erro ao criar wallet. Tente novamente.');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleConnectWallet = async () => {
    // Check if in iframe — MetaMask won't inject into iframes
    if (inIframe) {
      const hasEthereum = typeof window !== 'undefined' && !!(window as any).ethereum;
      if (!hasEthereum) {
        toast.info('MetaMask não funciona dentro do iframe do editor. Abrindo em nova aba...', { duration: 4000 });
        setTimeout(() => handleOpenInNewTab(), 1500);
        return;
      }
    }

    const hasEthereum = typeof window !== 'undefined' && !!(window as any).ethereum;
    if (!hasEthereum) {
      toast.error('MetaMask não encontrado. Instale a extensão no seu navegador.', {
        duration: 5000,
        action: {
          label: 'Instalar',
          onClick: () => window.open('https://metamask.io/download/', '_blank'),
        },
      });
      return;
    }

    try {
      await connect();
      onOpenChange(false);
      toast.success('Carteira conectada com sucesso!');
    } catch (error: any) {
      console.error('[WalletOnboarding] Connect wallet error:', error);
      if (error?.code !== 4001) {
        toast.error('Erro ao conectar. Verifique se o MetaMask está desbloqueado.');
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Começar com WhAiLe</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <Card className="p-5 bg-muted/50">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-primary mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-semibold">Segura & Não-Custodial</h3>
                <p className="text-sm text-muted-foreground">
                  Controle total dos seus ativos. Chaves protegidas por criptografia MPC.
                </p>
              </div>
            </div>
          </Card>

          {/* Iframe warning */}
          {inIframe && !privyAvailable && (
            <Alert className="border-amber-500/50 bg-amber-500/10">
              <ExternalLink className="h-4 w-4 text-amber-500" />
              <AlertDescription className="text-xs">
                <strong>Ambiente de preview detectado.</strong> Para criar wallet ou conectar MetaMask, 
                abra o app em uma nova aba clicando no botão abaixo.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-3">
            {/* Open in new tab button — shown when in iframe with no SDK */}
            {inIframe && !privyAvailable ? (
              <Button
                className="w-full"
                size="lg"
                onClick={handleOpenInNewTab}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Abrir em nova aba
              </Button>
            ) : (
              <>
                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleCreateWallet}
                  disabled={isCreating || isConnecting}
                >
                  {isCreating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Mail className="h-4 w-4 mr-2" />}
                  {isCreating ? 'Iniciando...' : '🐳 Criar WhAiLe Wallet'}
                </Button>

                <Button
                  className="w-full"
                  size="lg"
                  variant="outline"
                  onClick={handleConnectWallet}
                  disabled={isCreating || isConnecting}
                >
                  {isConnecting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <span className="mr-2">🦊</span>}
                  {isConnecting ? 'Conectando...' : 'Conectar MetaMask'}
                </Button>
              </>
            )}
          </div>

          <p className="text-xs text-center text-muted-foreground">
            Ao continuar, você concorda com os Termos de Uso e Política de Privacidade.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
