import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Info, MapPin } from 'lucide-react';
import { RealTProperty } from '@/hooks/useRealTProperties';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  property: RealTProperty | null;
}

export const RealEstateInvestModal = ({ open, onOpenChange, property }: Props) => {
  const [fractions, setFractions] = useState('');
  const [success, setSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { address } = useUnifiedWallet();
  const { rate } = useUsdBrlRate();

  const numFractions = Math.max(0, Math.floor(parseFloat(fractions) || 0));
  const totalUsdc = property ? numFractions * property.tokenPrice : 0;
  const dailyRentUsdc = property ? numFractions * property.dailyYieldPerToken : 0;
  const yearlyRentUsdc = dailyRentUsdc * 365;

  const formatBrl = (v: number) =>
    v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  useEffect(() => {
    if (!open) { setFractions(''); setSuccess(false); }
  }, [open]);

  const handleConfirm = async () => {
    if (!property || numFractions <= 0 || !address) return;
    setIsProcessing(true);
    try {
      const txHash = `realt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

      const { error } = await supabase.from('rwa_investments').insert({
        wallet_address: address,
        amount_usdc: totalUsdc,
        amount_usdy: numFractions,
        asset: 'REALT',
        tx_hash: txHash,
      });

      if (error) throw error;
      setSuccess(true);
      toast.success('Investimento em imóvel realizado com sucesso!');
    } catch (err: any) {
      console.error('[RealEstate] Investment error:', err);
      toast.error(err?.message || 'Erro ao realizar investimento');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!property) return null;

  if (!address) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Investir em Imóvel</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <Info className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">Conecte sua carteira para investir em imóveis</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (success) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Investimento realizado!</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
            <p className="text-sm text-muted-foreground">
              Você adquiriu {numFractions} {numFractions === 1 ? 'fração' : 'frações'} do imóvel "{property.name}".
              O aluguel será depositado diariamente na sua carteira em USDC.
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
          <DialogTitle>Investir em Imóvel</DialogTitle>
          <DialogDescription>Compre frações deste imóvel e receba aluguel diário em USDC</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Property preview */}
          <div className="rounded-lg border overflow-hidden">
            <img
              src={property.imageUrl}
              alt={property.name}
              className="w-full h-36 object-cover"
            />
            <div className="p-3 space-y-1">
              <p className="font-semibold text-sm">{property.fullName || property.name}</p>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                {property.location}
              </div>
              <div className="flex gap-4 text-xs mt-1">
                <span className="text-green-600 font-medium">
                  Rendimento: {property.annualYieldPercent.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% a.a.
                </span>
                <span className="text-muted-foreground">
                  Fração: ${formatBrl(property.tokenPrice)}
                </span>
              </div>
            </div>
          </div>

          {/* Fractions input */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Quantas frações você quer comprar?</label>
            <Input
              type="number"
              min="1"
              step="1"
              placeholder="Ex: 5"
              value={fractions}
              onChange={(e) => setFractions(e.target.value)}
              disabled={isProcessing}
            />
            {numFractions > 0 && (
              <p className="text-xs text-muted-foreground">
                Valor total: ${formatBrl(totalUsdc)} USDC
                {rate && <span> (~R$ {formatBrl(totalUsdc * rate)})</span>}
              </p>
            )}
          </div>

          {/* Yield simulation */}
          {numFractions > 0 && (
            <div className="rounded-lg border bg-muted/50 p-3 space-y-2 text-sm">
              <p className="font-medium text-foreground">Simulação de aluguel</p>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Aluguel diário:</span>
                  <span className="font-medium text-green-600">
                    +${formatBrl(dailyRentUsdc)} USDC
                    {rate && <span className="text-muted-foreground"> (~R$ {formatBrl(dailyRentUsdc * rate)})</span>}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Aluguel em 1 ano:</span>
                  <span className="font-medium text-green-600">
                    +${formatBrl(yearlyRentUsdc)} USDC
                    {rate && <span className="text-muted-foreground"> (~R$ {formatBrl(yearlyRentUsdc * rate)})</span>}
                  </span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground/70 italic">
                Simulação baseada no rendimento atual do imóvel. Rendimentos passados não garantem resultados futuros.
              </p>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg bg-muted/30 p-3">
            <Info className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
            <p className="text-xs text-muted-foreground">
              Cada fração representa uma parte real do imóvel. O aluguel é pago diariamente em USDC direto na sua carteira.
            </p>
          </div>

          <Button
            onClick={handleConfirm}
            disabled={isProcessing || numFractions <= 0}
            className="w-full"
          >
            {isProcessing ? (
              <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processando...</>
            ) : (
              'Confirmar investimento'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
