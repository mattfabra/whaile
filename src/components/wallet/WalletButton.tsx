import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Wallet, Lock, Loader2, Plus } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useLocalWallet } from "@/contexts/LocalWalletContext";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
import { WalletUnlock } from "@/components/wallet/WalletUnlock";
import { WalletSwitcher } from "@/components/wallet/WalletSwitcher";
import { WalletSelector } from "@/components/wallet/WalletSelector";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  const { address, walletType, isConnected, isLoading: unifiedLoading } = useUnifiedWallet();
  const { hasWallet, isLocked, isLoading: localLoading, lockWallet } = useLocalWallet();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const [showSelector, setShowSelector] = useState(false);
  const [isCheckingWallet, setIsCheckingWallet] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsCheckingWallet(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [hasWallet]);

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleClick = () => {
    if (!hasWallet) {
      setShowOnboarding(true);
    } else if (isLocked && walletType === 'whaile') {
      setShowUnlock(true);
    }
  };

  const getWalletIcon = () => {
    if (walletType === 'external') return '🦊';
    return '🐳';
  };

  if (isCheckingWallet || unifiedLoading || localLoading) {
    return (
      <Button variant={variant} size={size} disabled className={`gap-2 ${className || ''}`}>
        <Loader2 className="h-4 w-4 animate-spin" />
        {size !== "icon" && "Loading..."}
      </Button>
    );
  }

  // Connected state
  if (isConnected && address) {
    return (
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant={variant} 
              size={size} 
              className={`gap-2 ${className || ''}`}
            >
              <span>{getWalletIcon()}</span>
              <Wallet className="h-4 w-4" />
              {size !== "icon" && truncateAddress(address)}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Minha Carteira</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setShowSelector(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Conectar Outra Carteira
            </DropdownMenuItem>
            {walletType === 'whaile' && (
              <DropdownMenuItem onClick={lockWallet}>
                <Lock className="h-4 w-4 mr-2" />
                Bloquear Carteira
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <WalletSwitcher />
      </div>
    );
  }

  // Not connected or locked
  return (
    <>
      <Button 
        variant={variant} 
        size={size} 
        onClick={handleClick} 
        className={`gap-2 ${className || ''}`}
      >
        {isLocked ? <Lock className="h-4 w-4" /> : <Wallet className="h-4 w-4" />}
        {size !== "icon" && (hasWallet ? "Unlock" : "Create Wallet")}
      </Button>

      <WalletOnboarding 
        open={showOnboarding} 
        onOpenChange={setShowOnboarding}
      />
      
      <WalletUnlock 
        open={showUnlock} 
        onOpenChange={setShowUnlock}
      />

      <WalletSelector
        open={showSelector}
        onOpenChange={setShowSelector}
      />
    </>
  );
};
