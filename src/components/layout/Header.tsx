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
import { syncAccentPresetToProfile, toggleAccentPreset } from "@/lib/theme/accentTheme";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const abbreviateAddress = (addr: string) =>
  addr ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : '';

const mobileFlowControl = "relative shrink-0 overflow-hidden !rounded-full transition-colors duration-200 motion-reduce:transition-none";

export const Header = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isConnected, walletAddress, isLocked, login, connectExternalWallet, logout, externalWalletClientType } = useUnifiedWallet();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { t } = useLanguage();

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

  const whatsappModalTitle = t("nav.connectWhatsApp");
  const whatsappModalDescription = t("nav.connectWhatsAppHint");
  const whatsappModalContent = <WhatsAppConnectCard withCard={false} />;

  return (
    <>
    <header className={`fixed inset-x-0 top-0 box-content h-16 pt-[env(safe-area-inset-top)] ${walletPanelOpen ? 'z-[40]' : 'z-40'}`}>
      <div aria-hidden="true" className="header-top-blur pointer-events-none absolute inset-0 -bottom-3" />
      <div className="relative mx-auto flex h-full w-full max-w-full items-center gap-3 pl-3 lg:max-w-7xl lg:pl-6">
          {/* Brand — toque alterna destaque azul/rosa */}
          <button
            type="button"
            className="shrink-0 text-lg font-bold text-foreground sm:text-xl min-h-11 px-1 -ml-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t("nav.accentToggle")}
            onClick={() => {
              const next = toggleAccentPreset();
              void syncAccentPresetToProfile(next, profile?.user_id);
              toast.message(next === "pink" ? t("nav.accentPink") : t("nav.accentBlue"));
            }}
          >
            whaile
          </button>

          {/* Wallet section */}
          <nav aria-label={t("nav.accountControls")} className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto overscroll-x-contain whitespace-nowrap py-2 pr-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:justify-end lg:pr-6">
            {!isConnected ? (
              <>
                <Button onClick={handleWalletButtonClick} variant="default" size="sm" aria-label="Whaile Wallet" className={`${mobileFlowControl} h-11 gap-1.5 px-3 md:h-8`}>
                  <Wallet className="h-3.5 w-3.5" />
                  <span className="text-[11px] md:text-xs">Whaile Wallet</span>
                </Button>
                <Button onClick={() => connectExternalWallet()} variant="outline" size="sm" aria-label={t("nav.externalWallet")} className={`${mobileFlowControl} h-11 gap-1.5 px-3 md:h-8`}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="text-[11px] md:text-xs">{t("nav.externalWallet")}</span>
                </Button>
              </>
            ) : isLocked ? (
              <Button onClick={handleWalletButtonClick} variant="outline" size="sm" aria-label="Whaile Wallet" className={`${mobileFlowControl} h-11 gap-1.5 px-3 md:h-8`}>
                <Lock className="h-3.5 w-3.5" />
                <span className="text-[11px] md:text-xs">Whaile Wallet</span>
              </Button>
            ) : (
              <>
                {/* Solana network indicator */}
                <div className="flex h-11 shrink-0 items-center justify-center gap-1 px-1 md:h-8 md:gap-1.5" title="Rede Solana">
                  <img
                    src="https://assets.coingecko.com/coins/images/4128/small/solana.png"
                    alt="Solana"
                    loading="lazy"
                    className="w-3.5 h-3.5 rounded-full object-contain"
                  />
                  <span className="whitespace-nowrap text-[10px] text-muted-foreground md:text-[10px]">Solana</span>
                </div>

                <div className="shrink-0 [&>div]:h-11 [&>div]:justify-center [&>div]:px-2 [&_span]:text-[10px] md:[&>div]:h-auto">
                  <ExternalWalletBadge clientType={externalWalletClientType} />
                </div>

                {/* Address dropdown */}
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className={`${mobileFlowControl} h-11 gap-1 px-2 font-mono text-[10px] md:h-8 md:px-3 md:text-xs`}>
                      {walletAddress ? abbreviateAddress(walletAddress) : '...'}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="w-40" onCloseAutoFocus={(e) => e.preventDefault()}>
                    <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive">
                      <LogOut className="h-3.5 w-3.5 mr-2" />
                      {t("nav.logout")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <AddFundsButton
                  label={isMobile ? t("nav.funds") : t("nav.addFunds")}
                  aria-label={t("nav.addFunds")}
                  className={`${mobileFlowControl} h-11 gap-1 bg-primary px-2 font-semibold text-primary-foreground md:h-8 md:px-3 [&>span]:whitespace-nowrap [&>span]:text-[10px] md:[&>span]:text-xs`}
                />

                <Button
                  onPointerDown={(event) => event.stopPropagation()}
                  onTouchStart={(event) => event.stopPropagation()}
                  onClick={handleOpenWallet}
                  variant="default"
                  size="sm"
                  aria-label={t("nav.myWallet")}
                  className={`${mobileFlowControl} h-11 gap-1 px-2 text-[10px] md:h-8 md:px-3 md:text-xs`}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap md:hidden">{t("nav.wallet")}</span>
                  <span className="hidden whitespace-nowrap md:inline">{t("nav.myWallet")}</span>
                </Button>

                <Button
                  onClick={() => setWhatsappModalOpen(true)}
                  variant="outline"
                  size="sm"
                  aria-label={hasWhatsApp ? t("nav.whatsappConnected") : t("nav.connectWhatsAppAria")}
                  className={`${mobileFlowControl} h-11 gap-1 px-2 text-[10px] md:h-8 md:px-3 md:text-xs`}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap md:hidden">WhatsApp</span>
                  <span className="hidden whitespace-nowrap md:inline">
                    {hasWhatsApp ? t("nav.whatsappConnected") : t("nav.connectWhatsAppAria")}
                  </span>
                </Button>

              </>
            )}

            <Button
              onClick={() => navigate('/settings')}
              variant="outline"
              size="sm"
              aria-label={t("nav.settings")}
              className={`${mobileFlowControl} h-11 gap-1 px-2 text-[10px] md:h-8 md:px-3 md:text-xs ${location.pathname === '/settings' ? 'bg-accent text-accent-foreground' : ''}`}
            >
              <Settings className="h-4 w-4" />
              <span className="whitespace-nowrap md:hidden">{t("nav.settingsShort")}</span>
              <span className="hidden whitespace-nowrap md:inline">{t("nav.settings")}</span>
            </Button>
          </nav>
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
    <div className="box-content h-16 shrink-0 pt-[env(safe-area-inset-top)]" aria-hidden="true" />
    </>
  );
};
