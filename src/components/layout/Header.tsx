import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { GraduationCap, Users, Wallet, LogOut, Book, Download, Lock, Plus, Settings } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { UserProfile } from "@/components/user/UserProfile";
import { useAuth } from "@/contexts/AuthContext";
import { hexToHslConverter } from "@/utils/themeUtils";
import { SecurityAlerts } from "@/components/security/SecurityAlerts";
import { SolanaNetworkIndicator } from "@/components/wallet/SolanaNetworkIndicator";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { usePrivyWallet } from "@/contexts/PrivyWalletContext";
import { WalletUnlock } from "@/components/wallet/WalletUnlock";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Header = () => {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { isConnected, address, walletType, lockAllWallets, unlockWallet, isWalletLocked, disconnectWallet } = useUnifiedWallet();
  const { login: privyLogin, isAuthenticated: isPrivyAuth, connectWallet, disconnectExternalWallet } = usePrivyWallet();
  const location = useLocation();
  const [showUnlockModal, setShowUnlockModal] = React.useState(false);

  const truncateAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  const handleCreateWallet = () => {
    privyLogin();
  };

  const handleConnectWallet = () => {
    // If WhAiLe wallet is active, disconnect it first
    if (walletType === 'whaile') {
      disconnectWallet();
    }
    // Use Privy's native connectWallet modal
    connectWallet();
  };

  const handleReconnectWhaile = () => {
    // If wallet is locked, show unlock modal instead
    if (isWalletLocked) {
      setShowUnlockModal(true);
      return;
    }
    // If external wallet is active, disconnect it first
    if (walletType === 'external') {
      disconnectExternalWallet();
    }
    privyLogin();
  };

  const handleUnlockConfirm = () => {
    unlockWallet();
    setShowUnlockModal(false);
    toast.success('Wallet desbloqueada com sucesso!');
  };

  const handleLockWallet = () => {
    if (walletType === 'external') {
      disconnectExternalWallet();
    }
    lockAllWallets();
    toast.info('Wallet bloqueada com sucesso.');
  };

  const handleAuthAction = () => {
    if (user) {
      signOut();
    } else {
      navigate('/auth');
    }
  };

  // Ensure theme is applied whenever Header is rendered or route changes
  useEffect(() => {
    try {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        const userData = JSON.parse(savedData);
        if (userData.theme === "custom" && userData.customThemeColor) {
          const hslColor = hexToHslConverter(userData.customThemeColor);
          document.documentElement.style.setProperty('--primary', hslColor);
          document.documentElement.style.setProperty('--accent', hslColor);
          document.documentElement.style.setProperty('--ring', hslColor);
          document.documentElement.setAttribute('data-theme', 'custom');
        }
      }
    } catch (error) {
      console.error("Error reapplying theme in Header:", error);
    }
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="px-4 py-3">
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-between w-full">
            <div className="w-10"></div>
            <div className="flex flex-col items-center">
              <h1 className="text-2xl font-bold text-center">🐳 WhAiLe</h1>
              <p className="text-xs text-muted-foreground text-center">Your AI-Powered Crypto DEX.</p>
            </div>
            <div className="flex items-center gap-2">
              {isConnected && address ? (
                <>
                  <SolanaNetworkIndicator />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/wallet')}
                    className="gap-1"
                  >
                    <Wallet className="h-3 w-3" />
                    <span className="text-xs">{truncateAddress(address)}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLockWallet}
                    className="gap-1"
                    title="Bloquear Wallet"
                  >
                    <Lock className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/wallet')}
                    className="gap-1"
                  >
                    <span className="text-xs hidden sm:inline">My Wallet</span>
                  </Button>
                  <SecurityAlerts />
                  <NotificationCenter />
                  {user && profile && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="flex flex-col items-center gap-0.5 cursor-pointer hover:opacity-80 transition-opacity min-h-0">
                          <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-base">
                            {profile.preferences?.emoji || "👤"}
                          </div>
                          <span className="text-[9px] text-muted-foreground leading-tight max-w-[60px] truncate">
                            {profile.display_name || "Usuário"}
                          </span>
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={() => navigate('/settings')} className="cursor-pointer">
                          <Settings className="h-3.5 w-3.5 mr-2" />
                          Configurações
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={handleAuthAction} className="cursor-pointer text-destructive">
                          <LogOut className="h-3.5 w-3.5 mr-2" />
                          Sair
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </>
              ) : (
                <div className="flex items-center gap-2">
                  {isPrivyAuth ? (
                    <>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={handleReconnectWhaile}
                        className="gap-1"
                      >
                        <Wallet className="h-3 w-3" />
                        <span className="text-xs">WhAiLe Wallet</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleConnectWallet}
                        className="gap-1"
                      >
                        <Wallet className="h-3 w-3" />
                        <span className="text-xs">Connect Wallet</span>
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={handleCreateWallet}
                        className="gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        <span className="text-xs">Create Wallet</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleConnectWallet}
                        className="gap-1"
                      >
                        <Wallet className="h-3 w-3" />
                        <span className="text-xs">Connect Wallet</span>
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex justify-center items-center gap-2 mt-3 flex-wrap">
          <Button
            onClick={() => navigate('/install')}
            variant="default"
            className={`gap-1 px-3 py-1 ${location.pathname === '/install' ? 'bg-primary/90' : ''}`}
            size="sm"
          >
            <Download className="h-4 w-4" />
            <span className="text-xs">Install App</span>
          </Button>
          <Button
            onClick={() => navigate('/education')}
            variant="outline"
            className={`gap-1 px-3 py-1 ${location.pathname === '/education' ? 'bg-accent text-accent-foreground' : ''}`}
            size="sm"
          >
            <GraduationCap className="h-4 w-4" />
            <span className="text-xs">Education</span>
          </Button>
          <Button
            onClick={() => navigate('/community')}
            variant="outline"
            className={`gap-1 px-3 py-1 ${location.pathname === '/community' ? 'bg-accent text-accent-foreground' : ''}`}
            size="sm"
          >
            <Users className="h-4 w-4" />
            <span className="text-xs">Community</span>
          </Button>
          <Button
            onClick={() => navigate('/docs')}
            variant="outline"
            className={`gap-1 px-3 py-1 ${location.pathname === '/docs' || location.pathname === '/documentation' ? 'bg-accent text-accent-foreground' : ''}`}
            size="sm"
          >
            <Book className="h-4 w-4" />
            <span className="text-xs">Docs</span>
          </Button>
          <Button
            onClick={() => navigate('/settings')}
            variant="outline"
            className={`gap-1 px-3 py-1 ${location.pathname === '/settings' ? 'bg-accent text-accent-foreground' : ''}`}
            size="sm"
          >
            <Settings className="h-4 w-4" />
            <span className="text-xs">Settings</span>
          </Button>
        </div>
      </div>
      <WalletUnlock
        open={showUnlockModal}
        onOpenChange={setShowUnlockModal}
        onConfirm={handleUnlockConfirm}
      />
    </header>
  );
};
