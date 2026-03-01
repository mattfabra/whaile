import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Wallet, Lock, Loader2 } from "lucide-react";
import { usePrivyWallet } from "@/contexts/PrivyWalletContext";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
import { WalletUnlock } from "@/components/wallet/WalletUnlock";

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
  const { address, isLocked, hasWallet, isLoading } = usePrivyWallet();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const [isCheckingWallet, setIsCheckingWallet] = useState(true);

  useEffect(() => {
    // Small delay to check wallet status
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
    } else if (isLocked) {
      setShowUnlock(true);
    }
  };

  if (isCheckingWallet || isLoading) {
    return (
      <Button variant={variant} size={size} disabled className={`gap-2 ${className || ''}`}>
        <Loader2 className="h-4 w-4 animate-spin" />
        {size !== "icon" && "Loading..."}
      </Button>
    );
  }

  if (!isLocked && address) {
    return (
      <>
        <Button 
          variant={variant} 
          size={size} 
          className={`gap-2 ${className || ''}`}
          onClick={() => {}}
        >
          <Wallet className="h-4 w-4" />
          {size !== "icon" && truncateAddress(address)}
        </Button>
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
    </>
  );
};
