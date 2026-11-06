import React, { useState } from "react";
import { Wallet as WalletIcon } from "lucide-react";

// Domains used to fetch a 128px official icon for each known wallet.
const WALLET_DOMAINS: Record<string, { label: string; domain: string }> = {
  phantom: { label: "Phantom", domain: "phantom.app" },
  solflare: { label: "Solflare", domain: "solflare.com" },
  backpack: { label: "Backpack", domain: "backpack.app" },
  metamask: { label: "MetaMask", domain: "metamask.io" },
  binance_wallet: { label: "Binance", domain: "binance.com" },
  coinbase_wallet: { label: "Coinbase", domain: "coinbase.com" },
  trust: { label: "Trust", domain: "trustwallet.com" },
  glow: { label: "Glow", domain: "glow.app" },
  exodus: { label: "Exodus", domain: "exodus.com" },
  walletconnect: { label: "WalletConnect", domain: "walletconnect.com" },
};

export const getExternalWalletLabel = (clientType: string | null) => {
  if (!clientType) return "Carteira externa";
  const meta = WALLET_DOMAINS[clientType.toLowerCase()];
  return meta?.label ?? clientType.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
};

export const ExternalWalletLogo: React.FC<{ clientType: string | null; size?: number }> = ({ clientType, size = 32 }) => {
  const [failed, setFailed] = useState(false);
  const meta = clientType ? WALLET_DOMAINS[clientType.toLowerCase()] : undefined;
  const label = getExternalWalletLabel(clientType);

  if (!meta || failed) {
    return (
      <span className="flex shrink-0 items-center justify-center rounded-lg border border-border bg-muted" style={{ width: size, height: size }}>
        <WalletIcon className="h-4 w-4 text-muted-foreground" />
      </span>
    );
  }
  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${meta.domain}&sz=128`}
      alt={label}
      width={size}
      height={size}
      className="shrink-0 rounded-lg object-contain"
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
};
