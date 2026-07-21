import React, { useState } from 'react';
import { Wallet as WalletIcon } from 'lucide-react';

interface WalletMeta {
  label: string;
  logo: string;
}

// Known wallet client types (as returned by Privy's `walletClientType`)
const WALLET_META: Record<string, WalletMeta> = {
  phantom: { label: 'Phantom', logo: 'https://phantom.app/favicon.ico' },
  solflare: { label: 'Solflare', logo: 'https://solflare.com/favicon.ico' },
  backpack: { label: 'Backpack', logo: 'https://backpack.app/favicon.ico' },
  binance_wallet: {
    label: 'Binance',
    logo: 'https://bin.bnbstatic.com/static/images/common/favicon.ico',
  },
  coinbase_wallet: {
    label: 'Coinbase',
    logo: 'https://www.coinbase.com/favicon.ico',
  },
  trust: { label: 'Trust', logo: 'https://trustwallet.com/favicon.ico' },
  glow: { label: 'Glow', logo: 'https://glow.app/favicon.ico' },
  exodus: { label: 'Exodus', logo: 'https://www.exodus.com/favicon.ico' },
  walletconnect: {
    label: 'WalletConnect',
    logo: 'https://walletconnect.com/favicon.ico',
  },
};

const prettify = (id: string) =>
  id
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

interface Props {
  clientType: string | null;
}

export const ExternalWalletBadge: React.FC<Props> = ({ clientType }) => {
  const [imgError, setImgError] = useState(false);

  if (!clientType) return null;

  const meta = WALLET_META[clientType.toLowerCase()];
  const label = meta?.label ?? prettify(clientType);
  const logo = meta?.logo;

  return (
    <div
      className="flex items-center gap-1 px-2 py-1 rounded-md bg-muted/50 border border-border"
      title={`Conectado via ${label}`}
    >
      {logo && !imgError ? (
        <img
          src={logo}
          alt={label}
          className="w-3 h-3 rounded-sm object-contain"
          onError={() => setImgError(true)}
          loading="lazy"
        />
      ) : (
        <WalletIcon className="w-3 h-3 text-muted-foreground" />
      )}
      <span className="text-[10px] text-muted-foreground">{label}</span>
    </div>
  );
};
