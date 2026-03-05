import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Wallet, Loader2 } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";

interface LocalWalletButtonProps {
  variant?: "default" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export const LocalWalletButton: React.FC<LocalWalletButtonProps> = ({ 
  variant = "outline",
  size = "default",
  className
}) => {
  const { address, isConnected, isLoading } = useUnifiedWallet();
  const [showOnboarding, setShowOnboarding] = useState(false);

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (isLoading) {
    return (
      <Button variant={variant} size={size} disabled className={`gap-2 ${className || ''}`}>
        <Loader2 className="h-4 w-4 animate-spin" />
        {size !== "icon" && "Loading..."}
      </Button>
    );
  }

  if (isConnected && address) {
    return (
      <Button variant={variant} size={size} className={`gap-2 ${className || ''}`}>
        <Wallet className="h-4 w-4" />
        {size !== "icon" && truncateAddress(address)}
      </Button>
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
