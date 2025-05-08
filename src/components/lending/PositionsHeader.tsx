
import { Button } from "@/components/ui/button";
import { DrawerTrigger } from "@/components/ui/drawer";
import { Plus } from "lucide-react";

interface PositionsHeaderProps {
  mode: "lending" | "borrowing";
  count: number;
}

export function PositionsHeader({ mode, count }: PositionsHeaderProps) {
  return (
    <div className="flex justify-between items-center mb-2">
      <h3 className="text-sm font-medium">
        {mode === "lending" 
          ? `Suas posições (${count})`
          : `Empréstimos ativos (${count})`
        }
      </h3>
      <DrawerTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus className="h-4 w-4 mr-1" /> 
          {mode === "lending" ? "Nova" : "Novo"}
        </Button>
      </DrawerTrigger>
    </div>
  );
}
