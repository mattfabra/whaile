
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
import { AlertCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface CreateProposalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateProposalDialog: React.FC<CreateProposalDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const proposalTypes = [
    { value: "parameter", label: "Mudança de Parâmetros", description: "Alterar taxas, limites ou configurações" },
    { value: "upgrade", label: "Upgrade de Protocolo", description: "Melhorias técnicas ou novos recursos" },
    { value: "treasury", label: "Gestão de Tesouraria", description: "Uso de fundos do protocolo" },
    { value: "emergency", label: "Proposta de Emergência", description: "Ações urgentes de segurança" }
  ];

  const handleSubmit = async () => {
    if (!title || !description || !type) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos para continuar.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Here you would implement the actual proposal creation logic
      console.log("Creating proposal:", { title, description, type });
      
      toast({
        title: "Proposta criada",
        description: "Sua proposta foi enviada para votação da comunidade.",
      });
      
      onOpenChange(false);
      // Reset form
      setTitle("");
      setDescription("");
      setType("");
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível criar a proposta.",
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
          <DialogTitle>Criar Nova Proposta</DialogTitle>
          <DialogDescription>
            Submeta uma proposta para votação da comunidade
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="type">Tipo de Proposta</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo da proposta" />
              </SelectTrigger>
              <SelectContent>
                {proposalTypes.map((proposalType) => (
                  <SelectItem key={proposalType.value} value={proposalType.value}>
                    <div>
                      <div className="font-medium">{proposalType.label}</div>
                      <div className="text-xs text-muted-foreground">{proposalType.description}</div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Título da Proposta</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Reduzir taxa de serviço para 0.5%"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição Detalhada</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva a proposta, motivação, implementação técnica e impacto esperado..."
              rows={6}
            />
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 text-amber-500" />
              <div className="text-sm">
                <h4 className="font-medium mb-1">Requisitos para Proposta</h4>
                <ul className="text-muted-foreground space-y-1">
                  <li>• Mínimo de 10,000 votes de poder de voto</li>
                  <li>• Proposta será votada por 7 dias</li>
                  <li>• Quórum mínimo de 25% de participação</li>
                  <li>• Maioria simples (>50%) para aprovação</li>
                </ul>
              </div>
            </div>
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
              {isSubmitting ? "Criando..." : "Criar Proposta"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
