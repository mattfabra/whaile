import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { XSTOCKS } from "@/config/xstocks";
import { useLanguage } from "@/contexts/LanguageContext";
import type { MessageKey } from "@/lib/i18n/messages";

type Kind = "xstock" | "ondoStock" | "usdy";
const STORAGE_KEY: Record<Kind, string> = {
  xstock: "whaile:risk-ack:xstock",
  ondoStock: "whaile:risk-ack:ondo-stock",
  usdy: "whaile:risk-ack:usdy",
};

const TEXT_KEY: Record<Kind, MessageKey> = {
  xstock: "assetRisk.xstock",
  ondoStock: "assetRisk.ondoStock",
  usdy: "assetRisk.usdy",
};

export const getAssetRiskKind = (...symbols: (string | undefined | null)[]): Kind | null => {
  for (const s of symbols) {
    if (!s) continue;
    if (s.toUpperCase() === "USDY") return "usdy";
    const stock = XSTOCKS.find((x) => x.symbol.toLowerCase() === s.toLowerCase());
    if (stock) return stock.issuer === "ondo" ? "ondoStock" : "xstock";
  }
  return null;
};

const readAck = (kind: Kind) => {
  try { return localStorage.getItem(STORAGE_KEY[kind]) === "1"; } catch { return false; }
};

export const useAssetRiskAck = (kind: Kind | null) => {
  const [acked, setAcked] = useState(() => (kind ? readAck(kind) : true));
  useEffect(() => { setAcked(kind ? readAck(kind) : true); }, [kind]);
  const acknowledge = () => {
    if (!kind) return;
    try { localStorage.setItem(STORAGE_KEY[kind], "1"); } catch { /* ignore */ }
    setAcked(true);
  };
  return { acked, acknowledge };
};

export const AssetRiskNotice: React.FC<{ kind: Kind; onAcknowledge: () => void }> = ({ kind, onAcknowledge }) => {
  const { t } = useLanguage();
  return (
    <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-2">
      <p className="text-xs leading-relaxed text-muted-foreground">{t(TEXT_KEY[kind])}</p>
      <Button type="button" variant="outline" size="sm" className="w-full" onClick={onAcknowledge}>
        {t("assetRisk.ack")}
      </Button>
    </div>
  );
};
