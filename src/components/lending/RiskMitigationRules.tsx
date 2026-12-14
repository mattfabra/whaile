
import { Button } from "@/components/ui/button";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useLanguage } from "@/contexts/LanguageContext";

export function RiskMitigationRules() {
  const { t } = useLanguage();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="icon" className="h-8 w-8">
          <Info className="h-4 w-4" />
          <span className="sr-only">{t("borrow.riskRulesAria")}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent className="max-w-sm">
        <div className="text-sm">
          <p className="font-medium mb-1">{t("borrow.riskRulesTitle")}</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>{t("borrow.riskRulesMaxLtv")}</li>
            <li>{t("borrow.riskRulesLiq")}</li>
            <li>{t("borrow.riskRulesDiversified")}</li>
          </ul>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
