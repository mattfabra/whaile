import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Wallet, Loader2, LogOut } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
import { WalletSelector } from "@/components/wallet/WalletSelector";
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
  const { address, isConnected, isLoading: unifiedLoading } = useUnifiedWallet();
  const { disconnect: disconnectExternal } = useWalletConnection();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showSelector, setShowSelector] = useState(false);

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleClick = () => {
    setShowSelector(true);
  };

  const handleDisconnectExternal = () => {
    disconnectExternal();
    toast.success('Carteira desconectada!');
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
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant={variant} 
              size={size} 
              className={`gap-2 ${className || ''}`}
            >
              <span>🦊</span>
              <Wallet className="h-4 w-4" />
              {size !== "icon" && truncateAddress(address)}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-background/95 backdrop-blur-sm z-50">
            <DropdownMenuLabel>Minha Carteira</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleDisconnectExternal}>
              <LogOut className="h-4 w-4 mr-2" />
              Desconectar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <WalletOnboarding open={showOnboarding} onOpenChange={setShowOnboarding} />
        <WalletSelector open={showSelector} onOpenChange={setShowSelector} />
      </>
    );
  }

  return (
    <>
      <Button 
        variant={variant} 
        size={size} 
        onClick={handleClick} 
        className={`gap-2 ${className || ''}`}
      >
        <Wallet className="h-4 w-4" />
        {size !== "icon" && "Connect Wallet"}
      </Button>

      <WalletOnboarding open={showOnboarding} onOpenChange={setShowOnboarding} />
      <WalletSelector open={showSelector} onOpenChange={setShowSelector} />
    </>
  );
};
