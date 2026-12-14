import { StandardLiquidity } from "./StandardLiquidity";
import { useLanguage } from "@/contexts/LanguageContext";

export const EarnLiquidity = () => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t("earn.liquidityTitle")}</h2>
      </div>
      <StandardLiquidity />
    </div>
  );
};
