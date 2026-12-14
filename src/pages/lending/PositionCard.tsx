
import { Card, CardContent } from "@/components/ui/card";
import { CryptoBalanceDisplay } from "@/components/common/CryptoBalanceDisplay";
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage } from "@/lib/i18n/messages";

interface PositionCardProps {
  position: LendingPosition | BorrowingPosition;
  type: "lending" | "borrowing";
}

export function PositionCard({ position, type }: PositionCardProps) {
  const isLending = type === "lending";
  const lendingPosition = position as LendingPosition;
  const borrowingPosition = position as BorrowingPosition;
  const { t } = useLanguage();
  
  return (
    <Card className="border-primary/40">
      <CardContent className="pt-4">
        <div className="flex items-center mb-2">
          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-xs font-semibold mr-2">
            {position.asset.substring(0, 2)}
          </div>
          <div>
            <p className="font-medium">{position.asset}</p>
            <p className="text-xs text-muted-foreground">
              {isLending ? lendingPosition.apy : borrowingPosition.apr}% {isLending ? "APY" : "APR"}
            </p>
          </div>
        </div>
        <div className="space-y-1 mt-4">
          <div className="flex justify-between">
            <span className="text-sm">{isLending ? t("lendingPage.lentValue") : t("lendingPage.borrowedValue")}</span>
            <span className="font-medium">
              <CryptoBalanceDisplay 
                value={position.amount} 
                symbol={position.asset}
                maxDecimals={6}
                className="font-medium"
              />
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-sm">{t("lendingPage.rate")}</span>
            <span className="font-medium text-primary">
              {isLending ? `${lendingPosition.apy}${t("lendingPage.perYear")}` : `${borrowingPosition.apr}${t("lendingPage.perYear")}`}
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-sm">{isLending ? t("lendingPage.accruedYield") : t("lendingPage.currentDebt")}</span>
            <span className={`font-medium ${isLending ? "text-success" : "text-warning"}`}>
              {isLending && "+"}
              <CryptoBalanceDisplay 
                value={isLending ? position.interest : position.amount + position.interest} 
                symbol={position.asset}
                maxDecimals={6}
                className="font-medium"
              />
            </span>
          </div>
          
          {isLending && (
            <div className="flex justify-between">
              <span className="text-sm">{t("lendingPage.totalAvailable")}</span>
              <span className="font-medium text-success">
                <CryptoBalanceDisplay 
                  value={position.amount + position.interest} 
                  symbol={position.asset}
                  maxDecimals={6}
                  className="font-medium"
                />
              </span>
            </div>
          )}
          
          {!isLending && borrowingPosition.collateral && (
            <div className="flex justify-between">
              <span className="text-sm">{t("lendingPage.collateralDeposited")}</span>
              <span className="font-medium text-primary">
                <CryptoBalanceDisplay 
                  value={borrowingPosition.collateral.amount} 
                  symbol={borrowingPosition.collateral.asset}
                  maxDecimals={6}
                  className="font-medium"
                />
              </span>
            </div>
          )}
          
          {!isLending && (
            <div className="flex justify-between">
              <span className="text-sm">{t("lendingPage.term")}</span>
              <span className="font-medium">
                {borrowingPosition.duration ? fillMessage(t("lendingPage.days"), borrowingPosition.duration) : t("lendingPage.indefinite")}
              </span>
            </div>
          )}
          
          <div className="flex justify-between">
            <span className="text-sm">{t("lendingPage.startDate")}</span>
            <span className="font-medium">{new Date(position.startDate).toLocaleDateString()}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
