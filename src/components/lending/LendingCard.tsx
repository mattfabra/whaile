
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Wallet } from "lucide-react";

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
        
        <Button asChild className="w-full">
          <Link to="/lending">
            Explorar Empréstimos
          </Link>
        </Button>
      </div>
    </div>
  );
}
