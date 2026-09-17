
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/responsive-dialog";
import { LendingDialog } from "@/components/lending/LendingDialog";

interface EmptyPositionsCardProps {
  type: "lending" | "borrowing";
}

export function EmptyPositionsCard({ type }: EmptyPositionsCardProps) {
  const isLending = type === "lending";
  
  return (
    <Card className="bg-muted">
      <CardContent className="py-6 text-center">
        <p className="text-muted-foreground">
          {isLending 
            ? "Você ainda não possui posições de empréstimo ativas."
            : "Você ainda não possui financiamentos ativos."
          }
        </p>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="default" className="mt-4">
              {isLending ? "Emprestar tokens" : "Tomar empréstimo"}
            </Button>
          </DialogTrigger>
          <LendingDialog />
        </Dialog>
      </CardContent>
    </Card>
  );
}
