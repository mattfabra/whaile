import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { GlassBackButton } from "@/components/ui/glass-back-button";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { useLanguage } from "@/contexts/LanguageContext";

const BuyTokens = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    document.title = t("buyTokens.docTitle");
  }, [t]);

  return (
    <div className="container mx-auto p-4 pb-20 lg:max-w-6xl lg:px-6 lg:py-8">
      <GlassBackButton onClick={() => navigate(-1)} className="mb-4" />

      <h1 className="sr-only">{t("home.buyTokens")}</h1>

      <div className="mx-auto w-full lg:max-w-4xl">
        <QuickTrade />
      </div>
    </div>
  );
};

export default BuyTokens;
