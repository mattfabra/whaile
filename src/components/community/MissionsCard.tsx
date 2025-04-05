
import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Rocket, Gift, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Mission } from "./types";

interface MissionsCardProps {
  missions: Mission[];
  onClaimReward: (missionId: number) => void;
}

export const MissionsCard: React.FC<MissionsCardProps> = ({
  missions,
  onClaimReward
}) => {
  const { toast } = useToast();

  const handleInfoClick = (mission: Mission) => {
    toast({
      title: `Missão: ${mission.title}`,
      description: mission.description,
    });
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Rocket className="h-5 w-5 text-primary" />
          Missões Semanais
        </h3>
        <Badge variant="outline" className="bg-primary/10 text-primary">
          +10 pts por missão
        </Badge>
      </div>
      
      <div className="space-y-4">
        {missions.map((mission) => (
          <div key={mission.id} className="border rounded-md p-3">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-medium text-sm">{mission.title}</h4>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-6 w-6 p-0" 
                    onClick={() => handleInfoClick(mission)}
                  >
                    <Info className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{mission.description}</p>
              </div>
              <div className="text-xs font-semibold">
                {mission.current}/{mission.required}
              </div>
            </div>
            
            <Progress
              value={(mission.current / mission.required) * 100}
              className="h-2 mb-2"
            />
            
            <div className="flex justify-end">
              {mission.completed ? (
                mission.claimed ? (
                  <Badge variant="outline" className="bg-muted text-muted-foreground">
                    Recompensa Coletada
                  </Badge>
                ) : (
                  <Button 
                    size="sm" 
                    className="text-xs"
                    onClick={() => onClaimReward(mission.id)}
                  >
                    <Gift className="h-3.5 w-3.5 mr-1" />
                    Coletar Recompensa
                  </Button>
                )
              ) : (
                <Badge variant="outline" className="bg-muted/50 text-muted-foreground">
                  Em Progresso
                </Badge>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
