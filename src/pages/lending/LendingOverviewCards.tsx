
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage } from "@/lib/i18n/messages";

interface LendingOverviewCardsProps {
  totalLent: number;
  totalBorrowed: number;
  lendingPositionsCount: number;
  borrowingPositionsCount: number;
}

export function LendingOverviewCards({
  totalLent,
  totalBorrowed,
  lendingPositionsCount,
  borrowingPositionsCount
}: LendingOverviewCardsProps) {
  const { t } = useLanguage();
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xl">{t("lendingPage.totalProvided")}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">${totalLent.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {fillMessage(t("lendingPage.activePositions"), lendingPositionsCount)}
          </p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xl">{t("lendingPage.totalBorrowed")}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">${totalBorrowed.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {fillMessage(t("lendingPage.activePositions"), borrowingPositionsCount)}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
