
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { DrawerTrigger } from "@/components/ui/drawer";

interface EmptyStateCardProps {
  mode: "lending" | "borrowing";
}

export function EmptyStateCard({ mode }: EmptyStateCardProps) {
  return (
    <div className="text-center py-4">
      <p className="text-muted-foreground mb-3">
        {mode === "lending"
          ? "Você ainda não tem posições de empréstimo"
          : "Você ainda não tem empréstimos ativos"}
      </p>
      <DrawerTrigger asChild>
        <Button className="mobile-button bg-primary">
          <Plus className="h-4 w-4 mr-1" /> 
          {mode === "lending" ? "Emprestar Tokens" : "Tomar Empréstimo"}
        </Button>
      </DrawerTrigger>
    </div>
  );
}
