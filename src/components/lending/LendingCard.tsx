
import { Wallet } from "lucide-react";
import { DialogTrigger } from "@/components/ui/dialog";
import { Dialog } from "@/components/ui/dialog";
import { LendingDialog } from "./LendingDialog";

export function LendingCard({ isInDialog = false }: { isInDialog?: boolean }) {
  if (isInDialog) {
    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-center mb-2">
          <Wallet className="h-12 w-12 text-primary" />
        </div>
        
        <div className="text-center mb-4">
          <p className="text-sm text-muted-foreground">
            Empreste seus ativos ou obtenha empréstimos usando colateral.
          </p>
        </div>
      </div>
    );
  }
  
  return (
    <Dialog>
      <DialogTrigger asChild>
        <div className="p-4 space-y-4 cursor-pointer hover:bg-accent/20 rounded-lg transition-colors">
          <div className="flex items-center justify-center mb-2">
            <Wallet className="h-12 w-12 text-primary" />
          </div>
          
          <div className="text-center mb-4">
            <p className="text-sm text-muted-foreground">
              Empreste seus ativos ou obtenha empréstimos usando colateral.
            </p>
          </div>
        </div>
      </DialogTrigger>
      <LendingDialog />
    </Dialog>
  );
}
