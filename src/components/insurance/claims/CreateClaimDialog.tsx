
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, Upload } from "lucide-react";
import { useInsurance } from "@/hooks/useInsurance";
import { toast } from "@/hooks/use-toast";

interface CreateClaimDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateClaimDialog: React.FC<CreateClaimDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const { policies, createClaim } = useInsurance();
  const [selectedPolicy, setSelectedPolicy] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activePolicies = policies.filter(p => p.active);

  const handleSubmit = async () => {
    if (!selectedPolicy || !amount || !reason || !evidence) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos para continuar.",
        variant: "destructive",
      });
      return;
    }

    const amountNum = parseFloat(amount);
    const policy = policies.find(p => p.id === selectedPolicy);
    
    if (policy && amountNum > policy.coverageAmount) {
      toast({
        title: "Valor excede cobertura",
        description: `O valor solicitado excede a cobertura de $${policy.coverageAmount.toLocaleString()}.`,
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      const claim = await createClaim(selectedPolicy, amountNum, reason, evidence);
      
      if (claim) {
        toast({
          title: "Sinistro criado",
          description: "Seu sinistro foi enviado para análise da comunidade.",
        });
        onOpenChange(false);
        // Reset form
        setSelectedPolicy("");
        setAmount("");
        setReason("");
        setEvidence("");
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível criar o sinistro.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Criar Novo Sinistro</DialogTitle>
          <DialogDescription>
            Solicite indenização para um evento coberto pela sua apólice
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="policy">Apólice</Label>
            <Select value={selectedPolicy} onValueChange={setSelectedPolicy}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione sua apólice" />
              </SelectTrigger>
              <SelectContent>
                {activePolicies.map((policy) => (
                  <SelectItem key={policy.id} value={policy.id}>
                    Apólice #{policy.id.slice(-8)} - Cobertura: ${policy.coverageAmount.toLocaleString()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Valor Solicitado (USD)</Label>
            <Input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Motivo do Sinistro</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Descreva detalhadamente o que aconteceu..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="evidence">Evidências</Label>
            <Textarea
              id="evidence"
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="Links para transações, capturas de tela, documentos..."
              rows={3}
            />
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <AlertCircle className="h-4 w-4" />
              <span>Inclua links, hashes de transação e outras evidências verificáveis</span>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">Processo de Validação</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Seu sinistro será analisado pela comunidade</li>
              <li>• Contribuidores do pool votarão na validação</li>
              <li>• Processo típico leva 3-7 dias</li>
              <li>• Pagamento automático após aprovação</li>
            </ul>
          </div>

          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? "Enviando..." : "Criar Sinistro"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
