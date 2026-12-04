import React, { useEffect, useMemo } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { readReferenceLedger, type ReferenceLot } from "@/services/alfred/portfolioReference";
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

export type AssetCostBasis = ReferenceLot & { source: "swap" | "reference" };

function findLot(
  wallet: string | null | undefined,
  assetId: string,
  aliases: string[],
  preferSwap: boolean,
): AssetCostBasis | null {
  if (!wallet) return null;
  const ledger = readReferenceLedger(wallet);
  if (!ledger) return null;
  const keys = [assetId, ...aliases].filter(Boolean);
  let reference: AssetCostBasis | null = null;
  for (const key of keys) {
    const lot = ledger.lots[key];
    if (!lot || !(lot.amount > 0) || !(lot.costBrl > 0)) continue;
    if (!lot.reference) return { ...lot, source: "swap" };
    if (!reference) reference = { ...lot, source: "reference" };
  }
  return preferSwap ? null : reference;
}

/** Só custo de swaps feitos na whaile (lote não-referência). Depósitos externos: ocultar. */
export function reliableSwapCost(
  wallet: string | null | undefined,
  assetId: string,
  aliases: string[] = [],
) {
  const lot = findLot(wallet, assetId, aliases, true);
  return lot?.source === "swap" ? lot : null;
}

/** Custo de swap verificado; se não houver, 1ª observação local (rotulada). */
export function assetCostBasis(
  wallet: string | null | undefined,
  assetId: string,
  aliases: string[] = [],
): AssetCostBasis | null {
  return findLot(wallet, assetId, aliases, false);
}

export const WalletAssetDetailSheet: React.FC<WalletAssetDetailSheetProps> = ({
  open,
  onOpenChange,
  asset,
  walletAddress,
  onAskWhaile,
}) => {
  const basis = useMemo(
    () =>
      asset
        ? assetCostBasis(walletAddress, asset.id, [
            asset.mint || "",
            asset.symbol,
            `native:${asset.symbol}`,
          ])
        : null,
    [asset, walletAddress],
  );

  const avgCostBrl = basis && asset && asset.amount > 0 ? basis.costBrl / asset.amount : null;
  /** Lucro/prejuízo total vs custo local (swap whaile ou 1ª observação). */
  const totalPnlBrl =
    basis && asset?.brlValue != null && Number.isFinite(asset.brlValue)
      ? asset.brlValue - basis.costBrl
      : null;
  const isReference = basis?.source === "reference";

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

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-muted/50 border border-border p-3">
              <p className="text-[11px] text-muted-foreground">
                {isReference ? "Preço de referência" : "Preço médio"}
              </p>
              {avgCostBrl != null ? (
                <p className="text-sm font-semibold tabular-nums">
                  R$ {avgCostBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Indisponível</p>
              )}
              {isReference && (
                <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
                  Desde a 1ª observação na whaile (não é preço de compra).
                </p>
              )}
            </div>
            <div className="rounded-xl bg-muted/50 border border-border p-3">
              <p className="text-[11px] text-muted-foreground">
                {isReference ? "PL desde observação" : "PL total"}
              </p>
              {totalPnlBrl != null ? (
                <p
                  className={cn(
                    "text-base font-semibold tabular-nums",
                    totalPnlBrl > 0 ? "text-emerald-400" : totalPnlBrl < 0 ? "text-destructive" : "text-foreground",
                  )}
                >
                  {totalPnlBrl > 0 ? "+" : ""}
                  R$ {totalPnlBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Indisponível</p>
              )}
              {!basis && (
                <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
                  Sem custo registrado nesta carteira.
                </p>
              )}
            </div>
          </div>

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
