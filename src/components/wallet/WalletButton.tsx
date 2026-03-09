import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Wallet, Loader2, LogOut } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { usePrivyWallet } from "@/contexts/PrivyWalletContext";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

interface WalletButtonProps {
  variant?: "default" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export const WalletButton: React.FC<WalletButtonProps> = ({ 
  variant = "outline",
  size = "default",
  className
}) => {
  const { address, isConnected, isLoading: unifiedLoading, walletType } = useUnifiedWallet();
  const { disconnect: disconnectExternal } = useWalletConnection();
  const { logout: logoutPrivy } = usePrivyWallet();
  const [showOnboarding, setShowOnboarding] = useState(false);

  const truncateAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  const handleDisconnect = async () => {
    if (walletType === 'whaile') {
      await logoutPrivy();
      toast.success('WhAiLe Wallet desconectada!');
    } else {
      disconnectExternal();
      toast.success('Carteira desconectada!');
    }
  };

  if (unifiedLoading) {
    return (
      <Button variant={variant} size={size} disabled className={`gap-2 ${className || ''}`}>
        <Loader2 className="h-4 w-4 animate-spin" />
        {size !== "icon" && "Loading..."}
      </Button>
    );
  }

  if (isConnected && address) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={variant} size={size} className={`gap-2 ${className || ''}`}>
            <span>{walletType === 'whaile' ? '🐳' : '🦊'}</span>
            <Wallet className="h-4 w-4" />
            {size !== "icon" && truncateAddress(address)}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 bg-background/95 backdrop-blur-sm z-50">
          <DropdownMenuLabel>
            {walletType === 'whaile' ? '🐳 WhAiLe Wallet' : '🔗 Carteira Externa'}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleDisconnect}>
            <LogOut className="h-4 w-4 mr-2" />
            Desconectar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <>
      <Button 
        variant={variant} 
        size={size} 
        onClick={() => setShowOnboarding(true)} 
        className={`gap-2 ${className || ''}`}
      >
        <Wallet className="h-4 w-4" />
        {size !== "icon" && "Connect Wallet"}
      </Button>
      <WalletOnboarding open={showOnboarding} onOpenChange={setShowOnboarding} />
    </>
  );
};
