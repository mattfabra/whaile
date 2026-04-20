import React, { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Copy, Lock, ExternalLink, Loader2, Coins, Send, QrCode, History, ArrowLeft, LogOut } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { QRCodeSVG } from 'qrcode.react';
import { sendSolTransfer } from '@/services/solana/solanaTransferService';
import { resolveToken } from '@/services/solana/jupiterTokenCache';

interface MyWalletPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type PanelView = 'main' | 'send';

export const MyWalletPanel: React.FC<MyWalletPanelProps> = ({ open, onOpenChange }) => {
  const { walletAddress, solBalance, tokens, lock, isLoadingBalance, refreshBalance, connectExternalWallet, logout, signTransaction } = useUnifiedWallet();

  const [view, setView] = useState<PanelView>('main');
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  // Send form state
  const [sendTo, setSendTo] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendToken, setSendToken] = useState('SOL');
  const [isSending, setIsSending] = useState(false);

  // Reset view when panel closes
  useEffect(() => {
    if (!open) {
      setView('main');
      setSendTo('');
      setSendAmount('');
      setSendToken('SOL');
    }
  }, [open]);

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
    connectExternalWallet();
  };

  const handleViewHistory = () => {
    if (walletAddress) {
      window.open(`https://solscan.io/account/${walletAddress}`, '_blank');
    }
  };

  const handleSendConfirm = async () => {
    if (!sendTo || !sendAmount) {
      toast.error('Preencha todos os campos');
      return;
    }
    if (!walletAddress) {
      toast.error('Carteira não conectada');
      return;
    }
    if (sendToken !== 'SOL') {
      toast.info('Envio de tokens SPL será implementado em breve');
      return;
    }

    const amount = parseFloat(sendAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Valor inválido');
      return;
    }

    setIsSending(true);
    try {
      const result = await sendSolTransfer(walletAddress, sendTo, amount, signTransaction);

      if (result.success) {
        toast.success(`Enviado ${amount} SOL com sucesso!`, {
          description: `TX: ${result.signature?.slice(0, 16)}...`,
          action: {
            label: 'Ver no Solscan',
            onClick: () => window.open(`https://solscan.io/tx/${result.signature}`, '_blank'),
          },
        });
        setView('main');
        setSendTo('');
        setSendAmount('');
        // Auto-refresh balance after confirmation
        refreshBalance();
      } else {
        toast.error(result.error || 'Erro ao enviar transação');
      }
    } catch (err: any) {
      toast.error(err.message || 'Erro inesperado');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-lg">
              {view === 'send' ? (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setView('main')}>
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  Enviar
                </div>
              ) : (
                'Minha Carteira'
              )}
            </SheetTitle>
            <SheetDescription>
              {view === 'send' ? 'Envie tokens para outro endereço Solana' : 'Gerencie sua Whaile Wallet'}
            </SheetDescription>
          </SheetHeader>

          {view === 'main' && (
            <div className="mt-6 space-y-6">
              {/* Address */}
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground font-medium">Endereço Solana</label>
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border">
                  <code className="text-xs flex-1 break-all text-foreground">
                    {walletAddress || <span className="text-muted-foreground italic">Carregando endereço...</span>}
                  </code>
                  {walletAddress && (
                    <Button variant="ghost" size="icon" onClick={copyAddress} className="shrink-0 h-8 w-8">
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  )}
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
                    {tokens.filter(t => t.amount > 0).length === 0 ? (
                      <div className="p-4 rounded-lg bg-muted/50 border border-border text-center">
                        <Coins className="h-5 w-5 mx-auto text-muted-foreground mb-1" />
                        <p className="text-xs text-muted-foreground">Nenhum token encontrado</p>
                      </div>
                    ) : tokens.filter(t => t.amount > 0).map((token, i) => {
                      const resolved = resolveToken(token.mint);
                      const displaySymbol = token.symbol || resolved.symbol;
                      const displayName = resolved.name !== 'Unknown Token' ? resolved.name : displaySymbol;
                      return (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">{displaySymbol}</p>
                            <p className="text-xs text-muted-foreground">{displayName}</p>
                          </div>
                          <p className="text-sm font-medium text-foreground">
                            {token.amount >= 1
                              ? token.amount.toLocaleString('en-US', { maximumFractionDigits: 4 })
                              : token.amount.toLocaleString('en-US', { maximumFractionDigits: 9, minimumFractionDigits: 0 })}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add Funds CTA */}
              <div className="space-y-1.5">
                <Button
                  className="w-full gap-2 bg-gradient-to-r from-primary to-accent text-primary-foreground font-semibold shadow-lg hover:opacity-90 transition-opacity"
                  onClick={() => toast.info('Em breve disponível')}
                >
                  <Coins className="h-4 w-4" />
                  Adicionar fundos
                </Button>
                <p className="text-[11px] text-muted-foreground text-center">
                  Adicione fundos via PIX ou cartão para realizar suas operações
                </p>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-3 gap-2">
                <Button variant="outline" className="flex-col gap-1 h-auto py-3" onClick={() => setView('send')}>
                  <Send className="h-4 w-4" />
                  <span className="text-[10px]">Enviar</span>
                </Button>
                <Button variant="outline" className="flex-col gap-1 h-auto py-3" onClick={() => setReceiveOpen(true)}>
                  <QrCode className="h-4 w-4" />
                  <span className="text-[10px]">Receber</span>
                </Button>
                <Button variant="outline" className="flex-col gap-1 h-auto py-3" onClick={handleViewHistory}>
                  <History className="h-4 w-4" />
                  <span className="text-[10px]">Ver histórico</span>
                </Button>
              </div>

              {/* Other Actions */}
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
                <Button variant="outline" className="w-full gap-2 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => setLogoutConfirmOpen(true)}>
                  <LogOut className="h-4 w-4" />
                  Sair da conta
                </Button>
              </div>
            </div>
          )}

          {/* Send View */}
          {view === 'send' && (
            <div className="mt-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground font-medium">Token</label>
                <Select value={sendToken} onValueChange={setSendToken}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SOL">SOL ({solBalance.toFixed(4)})</SelectItem>
                    {tokens.map((token, i) => {
                      const resolved = resolveToken(token.mint);
                      const sym = token.symbol || resolved.symbol;
                      return (
                        <SelectItem key={i} value={token.mint}>
                          {sym} ({token.amount.toFixed(4)})
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-muted-foreground font-medium">Endereço de destino</label>
                <Input
                  placeholder="Endereço Solana (base58)"
                  value={sendTo}
                  onChange={(e) => setSendTo(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-muted-foreground font-medium">Valor</label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  min="0"
                  step="any"
                />
              </div>

              <Button className="w-full gap-2 mt-4" onClick={handleSendConfirm} disabled={isSending}>
                {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {isSending ? 'Enviando...' : 'Confirmar envio'}
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Receive Modal */}
      <Dialog open={receiveOpen} onOpenChange={setReceiveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Receber</DialogTitle>
            <DialogDescription>Compartilhe seu endereço Solana para receber tokens</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="bg-white rounded-lg p-4">
              {walletAddress ? (
                <QRCodeSVG value={walletAddress} size={200} />
              ) : (
                <div className="w-[200px] h-[200px] flex items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="w-full">
              <label className="text-xs text-muted-foreground font-medium">Seu endereço</label>
              <div className="flex items-center gap-2 p-3 mt-1 rounded-lg bg-muted/50 border border-border">
                <code className="text-xs flex-1 break-all text-foreground">{walletAddress}</code>
                <Button variant="ghost" size="icon" onClick={copyAddress} className="shrink-0 h-8 w-8">
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Logout Confirmation */}
      <AlertDialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deseja sair da sua conta Whaile?</AlertDialogTitle>
            <AlertDialogDescription>
              Você será desconectado e redirecionado para a tela inicial.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={async () => { onOpenChange(false); await logout(); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Sair
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
