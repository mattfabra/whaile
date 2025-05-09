
import { Button } from "@/components/ui/button";
import { Wallet } from "lucide-react";
import { 
  Dialog, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { LendingDialog } from "./LendingDialog";

export function LendingCard({ isInDialog = false }: { isInDialog?: boolean }) {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-center mb-2">
        <Wallet className="h-12 w-12 text-primary" />
      </div>
      
      <div className="text-center mb-4">
        <p className="text-sm text-muted-foreground mb-4">
          Empreste seus ativos ou obtenha empréstimos usando colateral.
        </p>
        
        <Dialog>
          <DialogTrigger asChild>
            <Button className="w-full">
              Explorar Empréstimos
            </Button>
          </DialogTrigger>
          <LendingDialog />
        </Dialog>
      </div>
    </div>
  );
}
