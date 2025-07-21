
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InfoIcon, Heart, MessageSquare, Users } from "lucide-react";

interface HowItWorksModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({
  open,
  onOpenChange,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <InfoIcon className="h-5 w-5 text-primary" />
            Como Funciona a Comunidade
          </DialogTitle>
          <DialogDescription className="text-sm">
            Participe, contribua e seja recompensado
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 sm:space-y-6 my-2">
          <div className="text-center">
            <h3 className="font-semibold text-base sm:text-lg mb-2">
              📱 Poste → 🏆 Ganhe Pontos → 🚀 Suba de Nível
            </h3>
            <p className="text-sm text-muted-foreground">
              Quanto mais você contribui, mais benefícios você ganha!
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-sm sm:text-base">💰 Como ganhar pontos:</h4>
            <div className="grid gap-2 text-sm">
              <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                <MessageSquare className="h-4 w-4 text-primary flex-shrink-0" />
                <span>Criar um post: <strong>+3 pontos</strong></span>
              </div>
              <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                <MessageSquare className="h-4 w-4 text-primary flex-shrink-0" />
                <span>Comentar: <strong>+2 pontos</strong></span>
              </div>
              <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                <Heart className="h-4 w-4 text-primary flex-shrink-0" />
                <span>Receber curtida: <strong>+1 ponto</strong></span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-sm sm:text-base">🎯 Níveis e Benefícios:</h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 p-2 rounded-lg bg-green-500/10">
                <Badge variant="outline" className="text-green-600 border-green-600">
                  🟢 Contributor
                </Badge>
                <span className="text-xs sm:text-sm">10+ pontos - Chat da comunidade</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-blue-500/10">
                <Badge variant="outline" className="text-blue-600 border-blue-600">
                  🔵 Expert
                </Badge>
                <span className="text-xs sm:text-sm">50+ pontos - Descontos em taxas</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-purple-500/10">
                <Badge variant="outline" className="text-purple-600 border-purple-600">
                  🟣 Oracle
                </Badge>
                <span className="text-xs sm:text-sm">Top 10 - Comandos extras + canal alpha</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10">
                <Badge variant="outline" className="text-amber-600 border-amber-600">
                  🔶 Core Whale
                </Badge>
                <span className="text-xs sm:text-sm">Top 1 - Acesso exclusivo total</span>
              </div>
            </div>
          </div>

          <div className="text-center p-3 sm:p-4 bg-primary/10 rounded-lg border border-primary/20">
            <p className="text-sm font-medium">
              🐋 <strong>Compartilhe, conecte-se e evolua!</strong>
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)} className="w-full sm:w-auto min-h-[44px]">
            Entendi!
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
