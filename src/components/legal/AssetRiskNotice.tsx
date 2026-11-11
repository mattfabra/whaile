import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { XSTOCKS } from "@/config/xstocks";

type Kind = "xstock" | "usdy";
const STORAGE_KEY: Record<Kind, string> = {
  xstock: "whaile:risk-ack:xstock",
  usdy: "whaile:risk-ack:usdy",
};

export const getAssetRiskKind = (...symbols: (string | undefined | null)[]): Kind | null => {
  for (const s of symbols) {
    if (!s) continue;
    if (s.toUpperCase() === "USDY") return "usdy";
    if (XSTOCKS.some((x) => x.symbol.toLowerCase() === s.toLowerCase())) return "xstock";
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

const TEXT: Record<Kind, string> = {
  xstock:
    "xStocks são tokens lastreados emitidos pela Backed Assets que acompanham o preço do respectivo ativo (por exemplo, AAPLx acompanha o preço de Apple e TSLAx acompanha o preço de Tesla). Eles não conferem direitos de sócio, voto ou dividendos societários diretos.",
  usdy:
    "USDY é um token de rendimento lastreado em títulos de curto prazo do Tesouro dos EUA e depósitos bancários, emitido pela Ondo Finance.",
};

export const AssetRiskNotice: React.FC<{ kind: Kind; onAcknowledge: () => void }> = ({ kind, onAcknowledge }) => (
  <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-2">
    <p className="text-xs leading-relaxed text-muted-foreground">{TEXT[kind]}</p>
    <Button type="button" variant="outline" size="sm" className="w-full" onClick={onAcknowledge}>
      Entendi e estou ciente
    </Button>
  </div>
);
