
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ThumbsUp, ThumbsDown, ExternalLink } from "lucide-react";

interface ClaimVotingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  claim: any;
}

export const ClaimVotingDialog: React.FC<ClaimVotingDialogProps> = ({
  open,
  onOpenChange,
  claim,
}) => {
  const [vote, setVote] = useState<boolean | null>(null);
  const [comment, setComment] = useState("");

  const handleVote = (voteValue: boolean) => {
    setVote(voteValue);
    // Here you would implement the actual voting logic
    console.log(`Voted ${voteValue ? 'approve' : 'reject'} for claim ${claim.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        {!claim ? (
          <div className="p-4">
            <p>Nenhum sinistro selecionado</p>
          </div>
        ) : (
          <>
        <DialogHeader>
          <DialogTitle>Votar em Sinistro #{claim.id?.slice(-8)}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Valor Solicitado</Label>
              <p className="text-2xl font-bold">${claim.amount?.toLocaleString()}</p>
            </div>
            <div>
              <Label>Status</Label>
              <Badge variant="outline">{claim.status}</Badge>
            </div>
          </div>

          <div>
            <Label>Motivo</Label>
            <p className="text-sm bg-muted p-3 rounded">{claim.reason}</p>
          </div>

          <div>
            <Label>Evidências</Label>
            <div className="text-sm bg-muted p-3 rounded space-y-2">
              <p>{claim.evidence}</p>
              <Button variant="outline" size="sm" className="gap-2">
                <ExternalLink className="h-3 w-3" />
                Verificar Evidências
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Seu Voto</Label>
            <div className="flex gap-2">
              <Button
                variant={vote === true ? "default" : "outline"}
                onClick={() => handleVote(true)}
                className="flex-1 gap-2"
              >
                <ThumbsUp className="h-4 w-4" />
                Aprovar
              </Button>
              <Button
                variant={vote === false ? "destructive" : "outline"}
                onClick={() => handleVote(false)}
                className="flex-1 gap-2"
              >
                <ThumbsDown className="h-4 w-4" />
                Rejeitar
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comment">Comentário (opcional)</Label>
            <Textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Justifique seu voto..."
              rows={3}
            />
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">Informações de Votação</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Seu poder de voto é proporcional à sua contribuição no pool</li>
              <li>• Votações maliciosas podem resultar em penalidades</li>
              <li>• O resultado é determinado por maioria ponderada</li>
            </ul>
          </div>

          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button disabled={vote === null} className="flex-1">
              Confirmar Voto
            </Button>
          </div>
        </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
