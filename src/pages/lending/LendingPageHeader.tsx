
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogTrigger } from "@/components/ui/responsive-dialog";
import { LendingDialog } from "@/components/lending/LendingDialog";

export function LendingPageHeader() {
  const navigate = useNavigate();
  
  return (
    <>
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>
      
      <h1 className="text-3xl font-bold mb-6">Empréstimos e Financiamentos</h1>
      
      <Dialog>
        <DialogTrigger asChild>
          <Button size="lg" className="mb-8">
            Gerenciar Empréstimos
          </Button>
        </DialogTrigger>
        <LendingDialog />
      </Dialog>
    </>
  );
}
