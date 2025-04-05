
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
import { InfoIcon, ThumbsUp, Rocket, Award, Crown } from "lucide-react";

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
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <InfoIcon className="h-5 w-5 text-primary" />
            Como Funciona o Programa de Contribuições
          </DialogTitle>
          <DialogDescription>
            Um guia simples sobre nosso sistema de pontos e recompensas
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 my-2">
          <div className="space-y-2">
            <h3 className="font-semibold text-lg">
              A WhAiLe acredita que as melhores ideias nascem da comunidade.
            </h3>
            <p className="text-sm">
              Criamos a aba <strong>Community</strong> para você compartilhar, discutir e construir junto com outros usuários — e ser reconhecido por isso.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">Você posta. Você contribui. Você sobe.</h3>
            <p className="text-sm">
              Cada curtida, comentário e ideia valiosa te dá pontos. Quanto mais pontos, mais <strong>recompensas, visibilidade e influência</strong>.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold">Como ganhar pontos:</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2">
                <ThumbsUp className="h-4 w-4 text-primary" />
                <span>Criar um post: +3 pts</span>
              </div>
              <div className="flex items-center gap-2">
                <ThumbsUp className="h-4 w-4 text-primary" />
                <span>Comentar: +2 pts</span>
              </div>
              <div className="flex items-center gap-2">
                <ThumbsUp className="h-4 w-4 text-primary" />
                <span>Curtida recebida: +1 pt</span>
              </div>
              <div className="flex items-center gap-2">
                <ThumbsUp className="h-4 w-4 text-primary" />
                <span>Resposta recebida: +2 pts</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold">Tiers e Insígnias:</h3>
            <div className="grid gap-2 text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-green-500/10 text-green-500">
                  🟢 Contributor
                </Badge>
                <span>10+ pontos - Acesso ao chat da comunidade</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-blue-500/10 text-blue-500">
                  🔵 Expert
                </Badge>
                <span>50+ pontos - Descontos em taxas de swap e seguros</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-purple-500/10 text-purple-500">
                  🟣 Oracle
                </Badge>
                <span>Top 10 - IA com mais comandos + canal alpha</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-amber-500/10 text-amber-500">
                  🔶 Core Whale
                </Badge>
                <span>Top 1 - Airdrops, early access, reuniões exclusivas</span>
              </div>
            </div>
          </div>

          <p className="text-sm font-medium mt-4 pt-2 border-t">
            Seu conhecimento vale. Sua participação importa.<br />
            <strong>Seja um Contributor. Torne-se um Whale.</strong>
          </p>
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            Entendi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
