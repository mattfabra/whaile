
import React from 'react';
import { Button } from "@/components/ui/button";
import { Wallet, LogOut, Loader2 } from "lucide-react";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";

interface WalletConnectButtonProps {
  variant?: "default" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string; // Added className prop
}

export const WalletConnectButton: React.FC<WalletConnectButtonProps> = ({ 
  variant = "outline",
  size = "default",
  className
}) => {
  const { isConnected, isConnecting, account, connect, disconnect } = useWalletConnection();

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (isConnecting) {
    return (
      <Button variant={variant} size={size} disabled className={`gap-2 ${className || ''}`}>
        <Loader2 className="h-4 w-4 animate-spin" />
        Connecting...
      </Button>
    );
  }

  if (isConnected && account) {
    return (
      <Button variant={variant} size={size} onClick={disconnect} className={`gap-2 ${className || ''}`}>
        <LogOut className="h-4 w-4" />
        {truncateAddress(account)}
      </Button>
    );
  }

  return (
    <Button variant={variant} size={size} onClick={() => connect()} className={`gap-2 ${className || ''}`}>
      <Wallet className="h-4 w-4" />
      Connect Wallet
    </Button>
  );
};
