
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Target, CheckCircle2, Clock, Gift, Trophy } from "lucide-react";

interface Mission {
  id: string;
  title: string;
  description: string;
  reward: string;
  completed: boolean;
  progress?: number;
  deadline: string;
}

export const WeeklyMissions: React.FC = () => {
  const [missions, setMissions] = useState<Mission[]>([
    {
      id: "mission-1",
      title: "Doe parte dos seus rewards",
      description: "Doe pelo menos 5% dos seus rewards para projetos socioambientais",
      reward: "Badge Doador Verde",
      completed: false,
      progress: 0,
      deadline: "5 dias"
    },
    {
      id: "mission-2",
      title: "Modo ECO por uma semana",
      description: "Mantenha o modo WhAiLe Verde ativo por 7 dias consecutivos",
      reward: "+50 pontos de impacto",
      completed: true,
      progress: 100,
      deadline: "Completo"
    },
    {
      id: "mission-3",
      title: "Compartilhe conteúdo sustentável",
      description: "Compartilhe um conteúdo sobre sustentabilidade no cripto nas redes sociais",
      reward: "Badge Influencer Verde",
      completed: false,
      progress: 0,
      deadline: "3 dias"
    }
  ]);

  const completeMission = (missionId: string) => {
    setMissions(missions.map(mission => 
      mission.id === missionId 
        ? { ...mission, completed: true, progress: 100, deadline: "Completo" } 
        : mission
    ));
  };

  return (
    <Card className="bg-card shadow-md border-green-800/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center">
          <Target className="h-4 w-4 text-green-400 mr-2" />
          Missões Semanais
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {missions.map((mission) => (
            <div 
              key={mission.id} 
              className={`p-3 rounded-lg border ${mission.completed 
                ? 'border-green-500/30 bg-green-500/5' 
                : 'border-border bg-card/50'}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-medium text-sm flex items-center">
                    {mission.title}
                    {mission.completed && (
                      <CheckCircle2 className="h-3.5 w-3.5 ml-1.5 text-green-500" />
                    )}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {mission.description}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-between mt-3 text-xs">
                <div className="flex items-center">
                  <Clock className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
                  <span className={mission.completed ? "text-green-500" : ""}>
                    {mission.deadline}
                  </span>
                </div>
                <div className="flex items-center">
                  <Gift className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
                  <span>{mission.reward}</span>
                </div>
              </div>
              
              {/* Progress bar */}
              <div className="h-1.5 bg-muted/50 rounded-full mt-3">
                <div 
                  className="h-full bg-green-500 rounded-full" 
                  style={{ width: `${mission.progress || 0}%` }} 
                />
              </div>
              
              {!mission.completed && (
                <Button
                  className="w-full mt-3 text-xs h-8 bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => completeMission(mission.id)}
                >
                  Completar Missão
                </Button>
              )}
            </div>
          ))}
          
          <div className="flex justify-between items-center pt-3 border-t border-border">
            <div className="flex items-center">
              <Trophy className="h-4 w-4 text-amber-400 mr-1.5" />
              <span className="text-sm font-medium">Total completo:</span>
            </div>
            <Badge variant="outline" className="font-mono">
              {missions.filter(m => m.completed).length}/{missions.length}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
