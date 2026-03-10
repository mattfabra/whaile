import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { GraduationCap, Users, LogOut, Book, Download, Settings, Lock, Wallet, ExternalLink } from "lucide-react";
import { useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { hexToHslConverter } from "@/utils/themeUtils";
import { SecurityAlerts } from "@/components/security/SecurityAlerts";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { MyWalletPanel } from "@/components/wallet/MyWalletPanel";
import { UnlockModal } from "@/components/wallet/UnlockModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const abbreviateAddress = (addr: string) =>
  addr ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : '';

export const Header = () => {
  const navigate = useNavigate();
  const { user: supabaseUser, profile, signOut } = useAuth();
  const { isAuthenticated, walletAddress, isLocked, login, logout } = useUnifiedWallet();
  const location = useLocation();

  const [walletPanelOpen, setWalletPanelOpen] = useState(false);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);

  const handleAuthAction = async () => {
    if (supabaseUser) {
      await signOut();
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

  const handleWalletButtonClick = () => {
    if (!isAuthenticated) {
      login();
    } else if (isLocked) {
      setUnlockModalOpen(true);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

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
              <SecurityAlerts />
              <NotificationCenter />
              {(supabaseUser && profile) && (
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
            </div>
          </div>

          {/* Wallet section */}
          <div className="flex items-center justify-center gap-2 mt-2 w-full">
            {!isAuthenticated ? (
              <>
                <Button onClick={handleWalletButtonClick} variant="default" size="sm" className="gap-2">
                  <Wallet className="h-4 w-4" />
                  <span className="text-xs">Whaile Wallet</span>
                </Button>
                <Button onClick={() => login()} variant="outline" size="sm" className="gap-2">
                  <ExternalLink className="h-4 w-4" />
                  <span className="text-xs">Conectar wallet externa</span>
                </Button>
              </>
            ) : isLocked ? (
              <Button onClick={handleWalletButtonClick} variant="outline" size="sm" className="gap-2">
                <Lock className="h-4 w-4" />
                <span className="text-xs">Whaile Wallet</span>
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                {/* Solana network indicator */}
                <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-muted/50 border border-border">
                  <div className="w-3 h-3 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
                  <span className="text-[10px] text-muted-foreground">Solana</span>
                </div>

                {/* Address dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-1 text-xs font-mono">
                      {walletAddress ? abbreviateAddress(walletAddress) : '...'}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="w-40">
                    <DropdownMenuItem onClick={() => navigate('/settings')} className="cursor-pointer">
                      <Settings className="h-3.5 w-3.5 mr-2" />
                      Configurações
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive">
                      <LogOut className="h-3.5 w-3.5 mr-2" />
                      Sair
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* My Wallet button */}
                <Button onClick={() => setWalletPanelOpen(true)} variant="default" size="sm" className="gap-1 text-xs">
                  <Wallet className="h-3.5 w-3.5" />
                  My Wallet
                </Button>
              </div>
            )}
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

      {/* Panels */}
      <MyWalletPanel open={walletPanelOpen} onOpenChange={setWalletPanelOpen} />
      <UnlockModal open={unlockModalOpen} onOpenChange={setUnlockModalOpen} />
    </header>
  );
};
