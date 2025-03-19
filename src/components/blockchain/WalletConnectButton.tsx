
import React from 'react';
import { Button } from "@/components/ui/button";
import { Wallet, LogOut, Loader2 } from "lucide-react";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";

export const WalletConnectButton: React.FC = () => {
  const { isConnected, isConnecting, account, connect, disconnect } = useWalletConnection();

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (isConnecting) {
    return (
      <Button variant="outline" disabled className="gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        Conectando...
      </Button>
    );
  }

  if (isConnected && account) {
    return (
      <Button variant="outline" onClick={disconnect} className="gap-2">
        <LogOut className="h-4 w-4" />
        {truncateAddress(account)}
      </Button>
    );
  }

  return (
    <Button variant="outline" onClick={connect} className="gap-2">
      <Wallet className="h-4 w-4" />
      Conectar Carteira
    </Button>
  );
};
