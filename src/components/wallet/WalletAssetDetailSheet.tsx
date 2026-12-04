import React, { useEffect, useMemo } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { readReferenceLedger } from "@/services/alfred/portfolioReference";
import { cn } from "@/lib/utils";

export type WalletAssetDetail = {
  id: string;
  symbol: string;
  name: string;
  mint?: string;
  logoURI?: string;
  amount: number;
  usdValue: number | null;
  brlValue: number | null;
  change24hPct: number | null;
};

interface WalletAssetDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset: WalletAssetDetail | null;
  walletAddress: string | null;
  onAskWhaile: (question: string) => void;
}

/** Só custo de swaps feitos na whaile (lote não-referência). Depósitos externos: ocultar. */
export function reliableSwapCost(
  wallet: string | null | undefined,
  assetId: string,
  aliases: string[] = [],
) {
  if (!wallet) return null;
  const ledger = readReferenceLedger(wallet);
  if (!ledger) return null;
  const keys = [assetId, ...aliases].filter(Boolean);
  for (const key of keys) {
    const lot = ledger.lots[key];
    if (!lot || lot.reference) continue;
    if (!(lot.amount > 0) || !(lot.costBrl > 0)) continue;
    return lot;
  }
  return null;
}

export const WalletAssetDetailSheet: React.FC<WalletAssetDetailSheetProps> = ({
  open,
  onOpenChange,
  asset,
  walletAddress,
  onAskWhaile,
}) => {
  const cost = useMemo(
    () =>
      asset
        ? reliableSwapCost(walletAddress, asset.id, [
            asset.mint || "",
            asset.symbol,
            `native:${asset.symbol}`,
          ])
        : null,
    [asset, walletAddress],
  );

  const avgCostBrl = cost && asset && asset.amount > 0 ? cost.costBrl / cost.amount : null;
  /** Lucro/prejuízo total desde o custo confiável na whaile (não é só 24h). */
  const totalPnlBrl =
    cost && asset?.brlValue != null && Number.isFinite(asset.brlValue)
      ? asset.brlValue - cost.costBrl
      : null;

  // Sheet already has “Perguntar ao whaile”; hide the fixed Home chat bar while open
  // so the bottom “Pergunte qualquer coisa…” pill does not stack under the modal.
  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("whaile-asset-sheet-open");
    return () => {
      document.documentElement.classList.remove("whaile-asset-sheet-open");
    };
  }, [open]);

  if (!asset) return null;

  const change = asset.change24hPct;
  const ask = `Me explica o ${asset.symbol} que tenho na carteira: saldo, variação recente e o que faz sentido observar. Não é pedido de recomendação.`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <SheetHeader className="text-left space-y-3">
          <div className="flex items-center gap-3">
            <CryptoLogo symbol={asset.symbol} mint={asset.mint} logoURI={asset.logoURI} size="lg" />
            <div className="min-w-0">
              <SheetTitle className="text-xl">{asset.symbol}</SheetTitle>
              <SheetDescription className="truncate">{asset.name}</SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-muted/50 border border-border p-3">
              <p className="text-[11px] text-muted-foreground">Saldo</p>
              <p className="text-base font-semibold text-foreground tabular-nums">
                {asset.amount >= 1
                  ? asset.amount.toLocaleString("en-US", { maximumFractionDigits: 4 })
                  : asset.amount.toLocaleString("en-US", { maximumFractionDigits: 9 })}
              </p>
            </div>
            <div className="rounded-xl bg-muted/50 border border-border p-3">
              <p className="text-[11px] text-muted-foreground">Valor</p>
              <p className="text-base font-semibold text-foreground tabular-nums">
                {asset.brlValue != null
                  ? `R$ ${asset.brlValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : "—"}
              </p>
              {asset.usdValue != null && (
                <p className="text-[11px] text-muted-foreground">
                  ${asset.usdValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-muted/50 border border-border p-3">
            <p className="text-[11px] text-muted-foreground">Variação 24h</p>
            {change != null && Number.isFinite(change) ? (
              <p
                className={cn(
                  "text-base font-semibold tabular-nums",
                  change > 0 ? "text-emerald-400" : change < 0 ? "text-destructive" : "text-foreground",
                )}
              >
                {change > 0 ? "+" : ""}
                {change.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">Indisponível</p>
            )}
          </div>

          {avgCostBrl != null && totalPnlBrl != null && (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-muted/50 border border-border p-3">
                <p className="text-[11px] text-muted-foreground">Preço médio (swaps whaile)</p>
                <p className="text-sm font-semibold tabular-nums">
                  R$ {avgCostBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                </p>
              </div>
              <div className="rounded-xl bg-muted/50 border border-border p-3">
                <p className="text-[11px] text-muted-foreground">Lucro total</p>
                <p
                  className={cn(
                    "text-sm font-semibold tabular-nums",
                    totalPnlBrl > 0 ? "text-emerald-400" : totalPnlBrl < 0 ? "text-destructive" : "text-foreground",
                  )}
                >
                  {totalPnlBrl > 0 ? "+" : ""}
                  R$ {totalPnlBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          )}

          <Button
            type="button"
            className="w-full min-h-11"
            onClick={() => {
              onAskWhaile(ask);
              onOpenChange(false);
            }}
          >
            Perguntar ao whaile
          </Button>
          <p className="text-[11px] text-muted-foreground text-center">
            Criptoativos podem perder todo o valor. A whaile IA não recomenda; a decisão é sua.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
};
