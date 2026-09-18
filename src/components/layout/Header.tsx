import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { LogOut, Settings, Lock, Wallet, ExternalLink, MessageCircle } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { hexToHslConverter } from "@/utils/themeUtils";
import { MyWalletPanel } from "@/components/wallet/MyWalletPanel";
import { UnlockModal } from "@/components/wallet/UnlockModal";
import { ExternalWalletBadge } from "@/components/wallet/ExternalWalletBadge";
import { AddFundsButton } from "@/components/onramp/AddFundsButton";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/contexts/AuthContext";
import { WhatsAppConnectCard } from "@/components/settings/WhatsAppConnectCard";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/responsive-dialog";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const abbreviateAddress = (addr: string) =>
  addr ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : '';

const mobileFlowControl = "group relative isolate shrink-0 overflow-hidden transition-[color,border-color,background-color,transform,border-radius] duration-500 before:absolute before:left-1/2 before:top-1/2 before:-z-10 before:h-0 before:w-0 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-primary before:transition-[width,height] before:duration-700 active:scale-95 active:text-primary-foreground active:before:h-40 active:before:w-40 motion-reduce:transition-none motion-reduce:before:transition-none md:before:hidden md:active:scale-100";

export const Header = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isConnected, walletAddress, isLocked, login, connectExternalWallet, logout, externalWalletClientType } = useUnifiedWallet();
  const location = useLocation();
  const isMobile = useIsMobile();

  const [walletPanelOpen, setWalletPanelOpen] = useState(false);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const { profile } = useAuth();
  const hasWhatsApp = !!profile?.whatsapp_number;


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

  const handleOpenWallet = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    const isTouchOrSmallViewport = window.matchMedia('(pointer: coarse), (max-width: 767px)').matches;

    if (isMobile || isTouchOrSmallViewport) {
      navigate('/wallet');
      return;
    }

    setWalletPanelOpen(true);
  };

  const whatsappModalTitle = "Conecte seu WhatsApp";
  const whatsappModalDescription = "Fale com o Alfred e opere pela Whaile direto no WhatsApp.";
  const whatsappModalContent = <WhatsAppConnectCard withCard={false} />;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="w-full max-w-full overflow-x-hidden px-3 py-2">
        <div className="flex flex-col items-center gap-2">
          {/* Brand */}
          <div className="flex flex-col items-center leading-tight">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Whaile</h1>
            <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">
              Plataforma de investimentos com IA
            </p>
          </div>

          {/* Wallet section */}
          <div className="flex w-full min-w-0 flex-nowrap items-center justify-start gap-1.5 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:justify-center md:overflow-visible md:pb-0">
            {!isConnected ? (
              <>
                <Button onClick={handleWalletButtonClick} variant="default" size="sm" className={`${mobileFlowControl} h-8 gap-1.5`}>
                  <Wallet className="h-3.5 w-3.5" />
                  <span className="text-xs">Whaile Wallet</span>
                </Button>
                <Button onClick={() => connectExternalWallet()} variant="outline" size="sm" className={`${mobileFlowControl} h-8 gap-1.5`}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="text-xs">Wallet externa</span>
                </Button>
              </>
            ) : isLocked ? (
              <Button onClick={handleWalletButtonClick} variant="outline" size="sm" className={`${mobileFlowControl} h-8 gap-1.5`}>
                <Lock className="h-3.5 w-3.5" />
                <span className="text-xs">Whaile Wallet</span>
              </Button>
            ) : (
              <>
                {/* Solana network indicator */}
                <div className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2">
                  <img
                    src="https://assets.coingecko.com/coins/images/4128/small/solana.png"
                    alt="Solana"
                    loading="lazy"
                    className="w-3.5 h-3.5 rounded-full object-contain"
                  />
                  <span className="text-[10px] text-muted-foreground">Solana</span>
                </div>

                <div className="shrink-0">
                  <ExternalWalletBadge clientType={externalWalletClientType} />
                </div>

                {/* Address dropdown */}
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className={`${mobileFlowControl} h-8 max-w-[110px] gap-1 truncate font-mono text-xs`}>
                      {walletAddress ? abbreviateAddress(walletAddress) : '...'}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="w-40" onCloseAutoFocus={(e) => e.preventDefault()}>
                    <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive">
                      <LogOut className="h-3.5 w-3.5 mr-2" />
                      Sair
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <AddFundsButton
                  label="Adicionar fundos"
                  className={`${mobileFlowControl} h-8 gap-1 bg-primary font-semibold text-primary-foreground`}
                />

                <Button
                  onPointerDown={(event) => event.stopPropagation()}
                  onTouchStart={(event) => event.stopPropagation()}
                  onClick={handleOpenWallet}
                  variant="default"
                  size="sm"
                  className={`${mobileFlowControl} h-8 gap-1 text-xs`}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  Minha carteira
                </Button>

                <Button
                  onClick={() => setWhatsappModalOpen(true)}
                  variant="outline"
                  size="sm"
                  className={`${mobileFlowControl} h-8 gap-1 text-xs`}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {hasWhatsApp ? "WhatsApp conectado" : "Conecte a Whaile no WhatsApp"}
                </Button>

              </>
            )}

            <Button
              onClick={() => navigate('/settings')}
              variant="outline"
              size="sm"
              aria-label="Configurações"
              className={`${mobileFlowControl} h-8 w-8 p-0 ${location.pathname === '/settings' ? 'bg-accent text-accent-foreground' : ''}`}
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Panels */}
      <MyWalletPanel open={walletPanelOpen} onOpenChange={setWalletPanelOpen} />
      <UnlockModal open={unlockModalOpen} onOpenChange={setUnlockModalOpen} />
      
      <Dialog open={whatsappModalOpen} onOpenChange={setWhatsappModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{whatsappModalTitle}</DialogTitle>
            <DialogDescription>{whatsappModalDescription}</DialogDescription>
          </DialogHeader>
          {whatsappModalContent}
        </DialogContent>
      </Dialog>
    </header>
  );
};
