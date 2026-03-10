import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Copy, Lock, ExternalLink, Loader2, Coins } from 'lucide-react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { toast } from 'sonner';

interface MyWalletPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const MyWalletPanel: React.FC<MyWalletPanelProps> = ({ open, onOpenChange }) => {
  const { walletAddress, solBalance, tokens, lock, isLoadingBalance, refreshBalance, login } = useUnifiedWallet();

  const copyAddress = () => {
    if (walletAddress) {
      navigator.clipboard.writeText(walletAddress);
      toast.success('Endereço copiado!');
    }
  };

  const handleLock = () => {
    lock();
    onOpenChange(false);
  };

  const handleConnectExternal = () => {
    login();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-lg">Minha Carteira</SheetTitle>
          <SheetDescription>Gerencie sua Whaile Wallet</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Address */}
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground font-medium">Endereço Solana</label>
            <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border">
              <code className="text-xs flex-1 break-all text-foreground">{walletAddress}</code>
              <Button variant="ghost" size="icon" onClick={copyAddress} className="shrink-0 h-8 w-8">
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* SOL Balance */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-muted-foreground font-medium">Saldo</label>
              {isLoadingBalance && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
            </div>
            <div className="p-4 rounded-lg bg-muted/50 border border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
                  <span className="text-xs font-bold text-white">S</span>
                </div>
                <div>
                  <p className="font-semibold text-foreground">{solBalance.toFixed(4)} SOL</p>
                  <p className="text-xs text-muted-foreground">Solana</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tokens */}
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground font-medium">Tokens</label>
            {tokens.length === 0 ? (
              <div className="p-4 rounded-lg bg-muted/50 border border-border text-center">
                <Coins className="h-5 w-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-xs text-muted-foreground">Nenhum token encontrado</p>
              </div>
            ) : (
              <div className="space-y-2">
                {tokens.map((token, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
                    <div className="min-w-0">
                      <p className="text-xs font-mono truncate text-foreground">{token.mint.slice(0, 8)}...{token.mint.slice(-4)}</p>
                    </div>
                    <p className="text-sm font-medium text-foreground">{token.amount.toFixed(4)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-2">
            <Button variant="outline" className="w-full gap-2" onClick={refreshBalance} disabled={isLoadingBalance}>
              {isLoadingBalance ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Atualizar saldos
            </Button>
            <Button variant="outline" className="w-full gap-2" onClick={handleConnectExternal}>
              <ExternalLink className="h-4 w-4" />
              Conectar wallet externa
            </Button>
            <Button variant="destructive" className="w-full gap-2" onClick={handleLock}>
              <Lock className="h-4 w-4" />
              Bloquear carteira
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
