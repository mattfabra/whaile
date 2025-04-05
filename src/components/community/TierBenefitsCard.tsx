
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Rocket, Gift, Award } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tier } from "./types";
import { getTierBadge } from "./utils";

interface TierBenefitsCardProps {
  currentTier: Tier;
  nextTier: Tier | null;
  currentPoints: number;
  nextTierPoints: number | null;
}

export const TierBenefitsCard: React.FC<TierBenefitsCardProps> = ({
  currentTier,
  nextTier,
  currentPoints,
  nextTierPoints
}) => {
  const { toast } = useToast();

  const benefits = {
    contributor: [
      { icon: <MessageSquare className="h-4 w-4 text-green-500" />, text: "Acesso ao chat da comunidade" },
    ],
    expert: [
      { icon: <MessageSquare className="h-4 w-4 text-green-500" />, text: "Acesso ao chat da comunidade" },
      { icon: <Rocket className="h-4 w-4 text-blue-500" />, text: "Descontos em taxas de swap e seguros" },
    ],
    oracle: [
      { icon: <MessageSquare className="h-4 w-4 text-green-500" />, text: "Acesso ao chat da comunidade" },
      { icon: <Rocket className="h-4 w-4 text-blue-500" />, text: "Descontos em taxas de swap e seguros" },
      { icon: <Gift className="h-4 w-4 text-purple-500" />, text: "IA com mais comandos + canal alpha fechado" },
    ],
    core_whale: [
      { icon: <MessageSquare className="h-4 w-4 text-green-500" />, text: "Acesso ao chat da comunidade" },
      { icon: <Rocket className="h-4 w-4 text-blue-500" />, text: "Descontos em taxas de swap e seguros" },
      { icon: <Gift className="h-4 w-4 text-purple-500" />, text: "IA com mais comandos + canal alpha fechado" },
      { icon: <Award className="h-4 w-4 text-amber-500" />, text: "Airdrops, early access, reuniões com os founders" },
    ]
  };

  const handleInfoClick = () => {
    toast({
      title: "Programa de Recompensas",
      description: "Suba de tier para desbloquear mais benefícios e vantagens exclusivas.",
    });
  };

  const currentBenefits = benefits[currentTier] || [];
  const currentTierInfo = getTierBadge(currentTier);
  const nextTierInfo = nextTier ? getTierBadge(nextTier) : null;
  
  // Progress calculation for next tier
  const progressToNextTier = nextTierPoints 
    ? Math.min(Math.round((currentPoints / nextTierPoints) * 100), 100) 
    : 100;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Seus Benefícios</CardTitle>
          <Badge 
            variant="outline" 
            className={`${currentTierInfo.className}`}
          >
            {currentTierInfo.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium mb-2">Benefícios Atuais:</h4>
            <ul className="space-y-2">
              {currentBenefits.map((benefit, index) => (
                <li key={index} className="flex items-center gap-2 text-sm">
                  {benefit.icon}
                  <span>{benefit.text}</span>
                </li>
              ))}
            </ul>
          </div>
          
          {nextTier && (
            <div className="pt-2 border-t">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-medium">
                  Próximo Tier: <span className={nextTierInfo?.textClass}>{nextTierInfo?.label}</span>
                </h4>
                <span className="text-xs text-muted-foreground">
                  {currentPoints}/{nextTierPoints} pontos
                </span>
              </div>
              <Progress value={progressToNextTier} className="h-2 mb-2" />
              <p className="text-xs text-muted-foreground">
                Faltam {nextTierPoints! - currentPoints} pontos para o próximo tier
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
