import { Card } from "@/components/ui/card";
import { Wallet } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export const WalletGate = () => {
  const { t } = useLanguage();
  return (
    <Card className="p-8 text-center">
      <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
      <h2 className="text-2xl font-bold mb-4">{t("common.connectWallet")}</h2>
      <p className="text-muted-foreground mb-6">
        {t("earn.walletGate")}
      </p>
    </Card>
  );
};
