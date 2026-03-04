import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Wallet, Lock, Loader2, Settings, LogOut } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { usePrivyWallet } from "@/contexts/PrivyWalletContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
import { WalletUnlock } from "@/components/wallet/WalletUnlock";
import { WalletSwitcher } from "@/components/wallet/WalletSwitcher";
import { WalletSelector } from "@/components/wallet/WalletSelector";
import { LockWalletDialog } from "@/components/wallet/LockWalletDialog";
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
  const { address, walletType, isConnected, isLoading: unifiedLoading } = useUnifiedWallet();
  const { hasWallet, isLocked, isLoading: localLoading, lockWallet } = usePrivyWallet();
  const { disconnect: disconnectExternal } = useWalletConnection();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const [showSelector, setShowSelector] = useState(false);
  const [showLockDialog, setShowLockDialog] = useState(false);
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
      setShowSelector(true);
    } else if (isLocked && hasWallet) {
      setShowUnlock(true);
    }
  };

  const getWalletIcon = () => {
    if (walletType === 'external') return '🦊';
    return '🐳';
  };

  const handleLockWallet = () => {
    lockWallet();
    setShowLockDialog(false);
    toast.success('Wallet bloqueada com sucesso!');
  };

  const handleDisconnectExternal = () => {
    disconnectExternal();
    toast.success('Carteira externa desconectada!');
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
      <>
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
            <DropdownMenuContent align="end" className="w-56 bg-background/95 backdrop-blur-sm z-50">
              <DropdownMenuLabel>Minha Carteira</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setShowSelector(true)}>
                <Settings className="h-4 w-4 mr-2" />
                Gerenciar Carteiras
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {walletType === 'whaile' && (
                <DropdownMenuItem onClick={() => setShowLockDialog(true)}>
                  <Lock className="h-4 w-4 mr-2" />
                  🔒 Bloquear
                </DropdownMenuItem>
              )}
              {walletType === 'external' && (
                <DropdownMenuItem onClick={handleDisconnectExternal}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Desconectar
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <WalletSwitcher />
        </div>

        {/* ALWAYS render dialogs */}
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

        <LockWalletDialog
          open={showLockDialog}
          onOpenChange={setShowLockDialog}
          onConfirm={handleLockWallet}
        />
      </>
    );
  }

  // Not connected or locked - render button
  return (
    <>
      <Button 
        variant={variant} 
        size={size} 
        onClick={handleClick} 
        className={`gap-2 ${className || ''}`}
      >
        {isLocked ? <Lock className="h-4 w-4" /> : <Wallet className="h-4 w-4" />}
        {size !== "icon" && (hasWallet ? "Unlock" : "Create / Connect")}
      </Button>

      {/* ALWAYS render dialogs - moved outside conditional */}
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

      <LockWalletDialog
        open={showLockDialog}
        onOpenChange={setShowLockDialog}
        onConfirm={handleLockWallet}
      />
    </>
  );
};
