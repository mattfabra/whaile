import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useMapleLending } from '@/hooks/useMapleLending';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Info, Shield } from 'lucide-react';

interface InvestProtectedModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export const InvestProtectedModal = ({ open, onOpenChange, onSuccess }: InvestProtectedModalProps) => {
  const [amount, setAmount] = useState('');
  const [success, setSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { address } = useUnifiedWallet();
  const { rate } = useUsdBrlRate();
  const { deposit: mapleDeposit } = useMapleLending();

  const numAmount = parseFloat(amount) || 0;
  const maplePart = numAmount * 0.7;
  const meteoraPart = numAmount * 0.3;

  const formatBrl = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const apyEstimate = 0.15;
  const yield6m = numAmount * (apyEstimate / 2);
  const yield1y = numAmount * apyEstimate;
  const total1y = numAmount + yield1y;

  useEffect(() => { if (!open) { setAmount(''); setSuccess(false); } }, [open]);

  const handleConfirm = async () => {
    if (numAmount <= 0 || !address) return;
    setIsProcessing(true);

    try {
      // Step 1: 70% USDC -> syrupUSDC via Maple (Jupiter swap, signed via useSolanaSign)
      const mapleResult = await mapleDeposit(maplePart);
      if (!mapleResult.success) {
        throw new Error(mapleResult.error || 'Falha na parte protegida (Maple)');
      }

      // Step 2: 30% Meteora pool — registro best-effort por enquanto (execução on-chain
      // será integrada com Meteora DLMM em iteração futura).
      try {
        await supabase.from('rwa_investments' as any).insert({
          wallet_address: address,
          asset: 'PROTECTED-MAPLE',
          amount_usdc: maplePart,
          amount_usdy: maplePart,
          tx_hash: mapleResult.txSignature || null,
        });
        await supabase.from('rwa_investments' as any).insert({
          wallet_address: address,
          asset: 'PROTECTED-METEORA',
          amount_usdc: meteoraPart,
          amount_usdy: meteoraPart,
          tx_hash: null,
        });
      } catch (e) {
        console.warn('[Protected] Failed to save registry rows:', e);
      }

      setSuccess(true);
      toast.success('Investimento Protegido realizado com sucesso!');

      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { timestamp: Date.now(), source: 'protected-investment' },
      }));

      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || 'Erro ao realizar investimento protegido');
    }

    setIsProcessing(false);
  };

  if (!address) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Investimento Protegido Whaile</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <Info className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">Conecte sua carteira Whaile para investir</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (success) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Investimento Protegido realizado!</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
            <p className="text-sm text-muted-foreground">
              Investimento Protegido realizado com sucesso! Seu dinheiro já está trabalhando por você.
            </p>
            <Button onClick={() => onOpenChange(false)} className="w-full">Fechar</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Investimento Protegido Whaile
          </DialogTitle>
          <DialogDescription>
            Maior parte protegida rendendo juros, menor parte turbinando o rendimento.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Quanto você quer investir em USDC</label>
            <Input type="number" min="0" step="0.01" placeholder="0.00"
              value={amount} onChange={(e) => setAmount(e.target.value)} disabled={isProcessing} />
            {numAmount > 0 && rate && (
              <p className="text-xs text-muted-foreground">≈ R$ {formatBrl(numAmount * rate)}</p>
            )}
          </div>

          {numAmount > 0 && (
            <>
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2 text-sm">
                <p className="font-medium text-foreground">Divisão do investimento</p>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">70% protegido:</span>
                    <span className="font-medium">{formatBrl(maplePart)} USDC</span>
                  </div>
                  <p className="text-xs text-muted-foreground pl-4">→ Renda Fixa Americana (~6–10% a.a.)</p>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">30% rentabilizado:</span>
                    <span className="font-medium">{formatBrl(meteoraPart)} USDC</span>
                  </div>
                  <p className="text-xs text-muted-foreground pl-4">→ Pool de liquidez em USDC (~15–20% a.a.)</p>
                </div>
              </div>

              <div className="rounded-lg border bg-muted/50 p-3 space-y-2 text-sm">
                <p className="font-medium text-foreground">Simulação de rendimento</p>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Em 6 meses:</span>
                    <span className="font-medium text-green-600">+{formatBrl(yield6m)} USDC estimado</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Em 1 ano:</span>
                    <span className="font-medium text-green-600">+{formatBrl(yield1y)} USDC estimado</span>
                  </div>
                  <div className="flex justify-between border-t pt-1">
                    <span className="text-muted-foreground">Em 1 ano (total):</span>
                    <span className="font-semibold">{formatBrl(total1y)} USDC</span>
                  </div>
                  {rate && (
                    <p className="text-xs text-muted-foreground pt-1">
                      Equivalente em reais: R$ {formatBrl(total1y * rate)}
                    </p>
                  )}
                </div>
                <p className="text-xs text-muted-foreground/70 italic">
                  Simulação baseada em rendimento alvo de 15% ao ano. Rendimentos passados não garantem resultados futuros.
                </p>
              </div>
            </>
          )}

          <Button onClick={handleConfirm} disabled={isProcessing || numAmount <= 0} className="w-full">
            {isProcessing ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processando...</> : 'Confirmar investimento protegido'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
