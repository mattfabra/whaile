import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, Plus, Wallet, MessageCircle } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { MyWalletPanel } from "@/components/wallet/MyWalletPanel";
import { UnlockModal } from "@/components/wallet/UnlockModal";
import { AddFundsModal } from "@/components/onramp/AddFundsModal";
import { WhatsAppConnectCard } from "@/components/settings/WhatsAppConnectCard";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/responsive-dialog";
import { useLanguage } from "@/contexts/LanguageContext";

/**
 * Berry-inspired Home header: liquid-glass pills for settings, add funds, wallet, WhatsApp.
 */
export function HomeTopBar() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { t } = useLanguage();
  const { profile } = useAuth();
  const { isAuthenticated, isLocked, login } = useUnifiedWallet();
  const hasWhatsApp = !!profile?.whatsapp_number;

  const [walletPanelOpen, setWalletPanelOpen] = useState(false);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [showAddFunds, setShowAddFunds] = useState(false);
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);

  const openWallet = () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    if (isLocked) {
      setUnlockModalOpen(true);
      return;
    }
    const isTouchOrSmallViewport = window.matchMedia("(pointer: coarse), (max-width: 767px)").matches;
    if (isMobile || isTouchOrSmallViewport) {
      navigate("/wallet");
      return;
    }
    setWalletPanelOpen(true);
  };

  return (
    <>
      <header className="home-top-glass sticky top-0 z-40 box-content pt-[env(safe-area-inset-top)]">
        <div className="pointer-events-none absolute inset-0 -z-10 home-top-glass-blur" aria-hidden />
        <div className="mx-auto flex h-14 max-w-md items-center justify-between gap-2 px-4 lg:max-w-7xl lg:px-6">
          <button
            type="button"
            className="home-glass-pill liquid-glass"
            aria-label={t("nav.settings")}
            onClick={() => navigate("/settings")}
          >
            <Settings className="h-4 w-4" strokeWidth={2.25} />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="home-glass-pill liquid-glass gap-1.5"
              aria-label={t("nav.addFunds")}
              onClick={() => setShowAddFunds(true)}
            >
              <Plus className="h-4 w-4" strokeWidth={2.25} />
              <span className="text-xs font-semibold tracking-tight">{t("nav.funds")}</span>
            </button>

            <button
              type="button"
              className="home-glass-pill liquid-glass"
              aria-label={t("nav.myWallet")}
              onClick={openWallet}
            >
              <Wallet className="h-4 w-4" strokeWidth={2.25} />
            </button>

            <button
              type="button"
              className="home-glass-pill liquid-glass"
              aria-label={hasWhatsApp ? t("nav.whatsappConnected") : t("nav.connectWhatsAppAria")}
              onClick={() => setWhatsappModalOpen(true)}
            >
              <MessageCircle className="h-4 w-4" strokeWidth={2.25} />
            </button>
          </div>
        </div>
      </header>

      <MyWalletPanel open={walletPanelOpen} onOpenChange={setWalletPanelOpen} />
      <UnlockModal open={unlockModalOpen} onOpenChange={setUnlockModalOpen} />
      <AddFundsModal open={showAddFunds} onOpenChange={setShowAddFunds} defaultToken="USDC" />
      <Dialog open={whatsappModalOpen} onOpenChange={setWhatsappModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("nav.connectWhatsApp")}</DialogTitle>
            <DialogDescription>{t("nav.connectWhatsAppHint")}</DialogDescription>
          </DialogHeader>
          <WhatsAppConnectCard withCard={false} />
        </DialogContent>
      </Dialog>
    </>
  );
}
