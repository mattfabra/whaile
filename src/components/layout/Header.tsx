import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { GraduationCap, Users, Wallet, LogOut, Book, Download, Lock, Plus } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { UserProfile } from "@/components/user/UserProfile";
import { useAuth } from "@/contexts/AuthContext";
import { hexToHslConverter } from "@/utils/themeUtils";
import { SecurityAlerts } from "@/components/security/SecurityAlerts";
import { NetworkSwitcher } from "@/components/wallet/NetworkSwitcher";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { usePrivyWallet } from "@/contexts/PrivyWalletContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { WalletUnlock } from "@/components/wallet/WalletUnlock";
import { toast } from "sonner";

export const Header = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { isConnected, address, walletType, lockAllWallets, unlockWallet, isWalletLocked, disconnectWallet } = useUnifiedWallet();
  const { login: privyLogin, isAuthenticated: isPrivyAuth } = usePrivyWallet();
  const { connect: connectMetaMask, disconnect: disconnectExternal, isConnecting } = useWalletConnection();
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
    const hasEthereum = typeof window !== 'undefined' && !!(window as any).ethereum;
    if (!hasEthereum) {
      toast.error('MetaMask não encontrado. Instale a extensão no seu navegador.', {
        duration: 5000,
        action: {
          label: 'Instalar',
          onClick: () => window.open('https://metamask.io/download/', '_blank'),
        },
      });
      return;
    }
    connectMetaMask();
  };

  const handleReconnectWhaile = () => {
    // If wallet is locked, show unlock modal instead
    if (isWalletLocked) {
      setShowUnlockModal(true);
      return;
    }
    // If external wallet is active, disconnect it first
    if (walletType === 'external') {
      disconnectExternal();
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
      disconnectExternal();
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
                  <NetworkSwitcher />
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
                  {user && <UserProfile />}
                  {user && (
                    <Button variant="ghost" size="sm" onClick={handleAuthAction} className="gap-1">
                      <LogOut className="h-3 w-3" />
                    </Button>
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
                        disabled={isConnecting}
                        className="gap-1"
                      >
                        <Wallet className="h-3 w-3" />
                        <span className="text-xs">{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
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
                        disabled={isConnecting}
                        className="gap-1"
                      >
                        <Wallet className="h-3 w-3" />
                        <span className="text-xs">{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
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
