
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/responsive-dialog";
import { LendingDialog } from "@/components/lending/LendingDialog";
import { useLanguage } from "@/contexts/LanguageContext";

interface EmptyPositionsCardProps {
  type: "lending" | "borrowing";
}

export function EmptyPositionsCard({ type }: EmptyPositionsCardProps) {
  const isLending = type === "lending";
  const { t } = useLanguage();
  
  return (
    <Card className="bg-muted">
      <CardContent className="py-6 text-center">
        <p className="text-muted-foreground">
          {isLending 
            ? t("lendingPage.emptyLend")
            : t("lendingPage.emptyBorrow")
          }
        </p>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="default" className="mt-4">
              {isLending ? t("lendingPage.lendTokens") : t("lendingPage.takeLoan")}
            </Button>
          </DialogTrigger>
          <LendingDialog />
        </Dialog>
      </CardContent>
    </Card>
  );
}
