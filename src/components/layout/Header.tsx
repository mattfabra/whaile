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

const mobileFlowControl = "group relative isolate min-w-0 shrink overflow-hidden rounded-full transition-[color,border-color,background-color,transform,border-radius] duration-700 ease-out md:shrink-0 before:absolute before:left-1/2 before:top-1/2 before:-z-10 before:h-4 before:w-4 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-primary before:opacity-0 before:transition-[width,height,opacity] before:duration-700 before:ease-out hover:rounded-md hover:border-transparent hover:text-primary-foreground hover:before:h-48 hover:before:w-48 hover:before:opacity-100 focus-visible:rounded-md focus-visible:text-primary-foreground focus-visible:before:h-48 focus-visible:before:w-48 focus-visible:before:opacity-100 active:scale-95 active:rounded-md active:text-primary-foreground active:before:h-48 active:before:w-48 active:before:opacity-100 [&>*]:transition-transform [&>*]:duration-700 [&>*]:ease-out hover:[&>*]:translate-x-0.5 md:hover:[&>*]:translate-x-1 focus-visible:[&>*]:translate-x-0.5 md:focus-visible:[&>*]:translate-x-1 active:[&>*]:translate-x-0.5 md:active:[&>*]:translate-x-1 motion-reduce:transition-none motion-reduce:before:transition-none motion-reduce:[&>*]:transition-none";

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
  const whatsappModalDescription = "Fale com o Whaile e opere direto pelo WhatsApp.";
  const whatsappModalContent = <WhatsAppConnectCard withCard={false} />;

  return (
    <>
    <header className="fixed inset-x-0 top-0 z-40 h-[156px] overflow-hidden border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:h-[104px] lg:h-[72px]">
      <div className="mx-auto h-full w-full max-w-full px-3 py-2 sm:px-4 md:px-3 lg:max-w-7xl lg:px-6">
        <div className="flex h-full flex-col items-center justify-center gap-1 sm:gap-2 lg:flex-row lg:justify-between lg:gap-6">
          {/* Brand */}
          <div className="flex flex-col items-center leading-tight lg:shrink-0 lg:items-start">
            <h1 className="text-lg font-bold tracking-tight sm:text-2xl">Whaile</h1>
            <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">
              Plataforma de investimentos com IA
            </p>
          </div>

          {/* Wallet section */}
          <div className={`grid w-full min-w-0 items-center gap-1.5 sm:gap-2 md:flex md:flex-nowrap md:justify-center md:gap-1.5 lg:w-auto lg:flex-1 lg:justify-end ${isConnected && !isLocked ? "grid-cols-4" : "grid-cols-3"}`}>
            {!isConnected ? (
              <>
                <Button onClick={handleWalletButtonClick} variant="default" size="sm" aria-label="Whaile Wallet" className={`${mobileFlowControl} h-11 w-full gap-1.5 px-2 md:h-8 md:w-auto md:px-3`}>
                  <Wallet className="h-3.5 w-3.5" />
                  <span className="text-[11px] md:text-xs">Whaile Wallet</span>
                </Button>
                <Button onClick={() => connectExternalWallet()} variant="outline" size="sm" aria-label="Wallet externa" className={`${mobileFlowControl} h-11 w-full gap-1.5 px-2 md:h-8 md:w-auto md:px-3`}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="text-[11px] md:text-xs">Wallet externa</span>
                </Button>
              </>
            ) : isLocked ? (
              <Button onClick={handleWalletButtonClick} variant="outline" size="sm" aria-label="Whaile Wallet" className={`${mobileFlowControl} h-11 w-full gap-1.5 px-2 md:h-8 md:w-auto md:px-3`}>
                <Lock className="h-3.5 w-3.5" />
                <span className="text-[11px] md:text-xs">Whaile Wallet</span>
              </Button>
            ) : (
              <>
                {/* Solana network indicator */}
                <div className="flex h-11 min-w-0 items-center justify-center gap-1 rounded-md border border-border bg-muted/50 px-2 md:h-8 md:shrink-0 md:gap-1.5" title="Rede Solana">
                  <img
                    src="https://assets.coingecko.com/coins/images/4128/small/solana.png"
                    alt="Solana"
                    loading="lazy"
                    className="w-3.5 h-3.5 rounded-full object-contain"
                  />
                  <span className="whitespace-nowrap text-[10px] text-muted-foreground md:text-[10px]">Solana</span>
                </div>

                <div className="min-w-0 [&>div]:h-11 [&>div]:justify-center [&>div]:px-2 [&_span]:text-[10px] md:shrink-0 md:[&>div]:h-auto">
                  <ExternalWalletBadge clientType={externalWalletClientType} />
                </div>

                {/* Address dropdown */}
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className={`${mobileFlowControl} h-11 w-full gap-1 truncate px-2 font-mono text-[10px] md:h-8 md:w-auto md:max-w-[110px] md:px-3 md:text-xs`}>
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
                  label={isMobile ? "Fundos" : "Adicionar fundos"}
                  aria-label="Adicionar fundos"
                  className={`${mobileFlowControl} h-11 w-full gap-1 bg-primary px-2 font-semibold text-primary-foreground md:h-8 md:w-auto md:px-3 [&>span]:whitespace-nowrap [&>span]:text-[10px] md:[&>span]:text-xs`}
                />

                <Button
                  onPointerDown={(event) => event.stopPropagation()}
                  onTouchStart={(event) => event.stopPropagation()}
                  onClick={handleOpenWallet}
                  variant="default"
                  size="sm"
                  aria-label="Minha carteira"
                  className={`${mobileFlowControl} h-11 w-full gap-1 px-2 text-[10px] md:h-8 md:w-auto md:px-3 md:text-xs`}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap md:hidden">Carteira</span>
                  <span className="hidden whitespace-nowrap md:inline">Minha carteira</span>
                </Button>

                <Button
                  onClick={() => setWhatsappModalOpen(true)}
                  variant="outline"
                  size="sm"
                  aria-label={hasWhatsApp ? "WhatsApp conectado" : "Conecte a Whaile no WhatsApp"}
                  className={`${mobileFlowControl} h-11 w-full gap-1 px-2 text-[10px] md:h-8 md:w-auto md:px-3 md:text-xs`}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap md:hidden">WhatsApp</span>
                  <span className="hidden whitespace-nowrap md:inline">
                    {hasWhatsApp ? "WhatsApp conectado" : "Conecte a Whaile no WhatsApp"}
                  </span>
                </Button>

              </>
            )}

            <Button
              onClick={() => navigate('/settings')}
              variant="outline"
              size="sm"
              aria-label="Configurações"
              className={`${mobileFlowControl} h-11 w-full gap-1 px-2 text-[10px] md:h-8 md:w-auto md:px-3 md:text-xs ${location.pathname === '/settings' ? 'bg-accent text-accent-foreground' : ''}`}
            >
              <Settings className="h-4 w-4" />
              <span className="whitespace-nowrap md:hidden">Ajustes</span>
              <span className="hidden whitespace-nowrap md:inline">Configurações</span>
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
    <div className="h-[156px] shrink-0 md:h-[104px] lg:h-[72px]" aria-hidden="true" />
    </>
  );
};
