
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InsuranceOptions } from "./InsuranceOptions";
import { InsurancePositions } from "./InsurancePositions";
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";

interface InsuranceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InsuranceDialog({ open, onOpenChange }: InsuranceDialogProps) {
  const [activeTab, setActiveTab] = useState<string>("options");
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Shield className="h-5 w-5 text-primary" />
            Proteção de Ativos Digitais
          </DialogTitle>
          <DialogDescription className="text-sm">
            Proteja seus ativos digitais contra riscos com nossas soluções de seguro baseadas em blockchain.
          </DialogDescription>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-2 mb-6">
            <TabsTrigger value="options">Opções de Seguro</TabsTrigger>
            <TabsTrigger value="positions">Minhas Posições de Seguro</TabsTrigger>
          </TabsList>
          
          <TabsContent value="options">
            <InsuranceOptions />
          </TabsContent>
          
          <TabsContent value="positions">
            <InsurancePositions />
          </TabsContent>
        </Tabs>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
