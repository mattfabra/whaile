import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GlassBackButton } from "@/components/ui/glass-back-button";
import { MyWalletContent } from "@/components/wallet/MyWalletPanel";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Wallet() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [walletView, setWalletView] = useState<"main" | "send" | "review">("main");

  return (
    <div className="container mx-auto max-w-lg space-y-6 px-4 py-6 lg:max-w-4xl lg:px-6 lg:py-8">
      {walletView === "main" ? (
        <GlassBackButton onClick={() => navigate("/")} label={t("wallet.backHome")} />
      ) : null}

      <main className="space-y-5">
        {walletView === "main" ? (
          <div>
            <h1 className="text-2xl font-bold text-foreground">{t("wallet.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("wallet.manage")}</p>
          </div>
        ) : null}
        <MyWalletContent variant="page" onViewChange={setWalletView} />
      </main>
    </div>
  );
}
