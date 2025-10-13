import { NetworkSwitcher } from "@/components/wallet/NetworkSwitcher";
import { WalletConnectButton } from "@/components/blockchain/WalletConnectButton";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { Wallet as WalletIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const AppHeader = () => {
  const { walletType, isConnected, address } = useUnifiedWallet();
  const { currentNetwork } = useNetwork();

  const getWalletTypeName = () => {
    if (!isConnected || !address) return null;
    return walletType === 'whaile' ? '🐋 WhAiLe' : '🦊 MetaMask';
  };

  const walletName = getWalletTypeName();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <WalletIcon className="h-5 w-5 text-primary" />
          <span className="font-semibold text-sm hidden sm:inline">WhAiLe Wallet</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {walletName && (
            <Badge variant="secondary" className="hidden sm:flex gap-1.5 text-xs">
              <span>{walletName}</span>
            </Badge>
          )}
          
          <NetworkSwitcher />
          <WalletConnectButton variant="outline" size="sm" />
        </div>
      </div>
    </header>
  );
};
