import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, AlertTriangle } from 'lucide-react';
import { KAMINO_TOKENS, COLLATERAL_TOKENS } from '@/services/solana/kaminoLendingService';

/**
 * Pegar Emprestado (Borrow) — UI no padrão Whaile.
 *
 * A integração on-chain Kamino para borrow/colateral/repay ainda não foi
 * reconstruída após a migração para a edge function `kamino-ktx`.
 * Mantemos a aba visível como showcase, mas sem ações que quebram.
 */
export function KaminoBorrowTab() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-1">Pegar Emprestado</h2>
        <p className="text-muted-foreground">
          Use suas moedas como garantia e receba dinheiro sem precisar vender. Pague quando quiser.
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🏦</span>
          <h3 className="text-lg font-semibold">Empréstimo com Garantia</h3>
        </div>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">Receber USDC ou USDT</h4>
            <Badge variant="outline" className="text-muted-foreground">
              <Clock className="h-3 w-3 mr-1" />Em breve
            </Badge>
          </div>

          <p className="text-sm text-muted-foreground">
            Deposite SOL ou USDC como garantia e receba dinheiro emprestado via Kamino.
            Funcionalidade em reconstrução — em breve disponível.
          </p>

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Avançado</span></div>
            <div><span className="text-muted-foreground">LTV máx.:</span> <span className="font-medium">50%</span></div>
            <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Pague quando quiser</span></div>
            <div><span className="text-muted-foreground">Moeda recebida:</span> <span className="font-medium">USDC / USDT</span></div>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-2">Moedas aceitas como garantia:</p>
            <div className="grid grid-cols-3 gap-2">
              {COLLATERAL_TOKENS.map(token => (
                <div key={token} className="text-center p-3 rounded-lg bg-muted/50 border">
                  <div className="text-xl mb-1">{KAMINO_TOKENS[token].icon}</div>
                  <p className="text-xs font-medium">{KAMINO_TOKENS[token].label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3 flex gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-yellow-200">
              Operações com garantia têm risco de liquidação. Quando disponível, você verá o nível de risco em tempo real.
            </p>
          </div>

          <Button className="w-full" disabled>
            Em breve
          </Button>
        </Card>
      </div>
    </div>
  );
}
