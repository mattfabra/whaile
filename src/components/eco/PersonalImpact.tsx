
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Leaf, Award } from "lucide-react";

export const PersonalImpact: React.FC = () => {
  // In a real app, these values would come from an API or blockchain
  const [userImpact, setUserImpact] = useState({
    co2Neutralized: 1.2, // kg
    treesContribution: 0.05,
    energyContribution: 3.5, // kWh
    hasEcoMode: false,
    rank: 246,
    totalUsers: 1240
  });

  // Simulate fetching user data
  useEffect(() => {
    // This would be an API call in a real app
    const simulatedDelay = setTimeout(() => {
      // Check if eco mode was enabled in localStorage
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        const userData = JSON.parse(savedData);
        if (userData.ecoMode) {
          setUserImpact(prev => ({
            ...prev,
            hasEcoMode: true,
            co2Neutralized: prev.co2Neutralized * 1.5,
            treesContribution: prev.treesContribution * 1.5,
            energyContribution: prev.energyContribution * 1.5,
            rank: Math.max(prev.rank - 50, 1)
          }));
        }
      }
    }, 500);
    
    return () => clearTimeout(simulatedDelay);
  }, []);

  // Format number to show max 2 decimal places
  const formatNumber = (num: number): string => {
    return num.toFixed(2);
  };

  return (
    <Card className="bg-card shadow-md border-green-800/20">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            Seu Impacto
          </CardTitle>
          {userImpact.hasEcoMode && (
            <Badge className="bg-green-500/20 text-green-400 hover:bg-green-500/30">
              <Leaf className="h-3 w-3 mr-1" /> WhAiLe Verde
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xl font-bold">{formatNumber(userImpact.co2Neutralized)} kg</div>
              <div className="text-sm text-muted-foreground">de CO₂ neutralizado</div>
            </div>
            <div className="h-14 w-14 bg-green-500/10 rounded-full flex items-center justify-center">
              <Leaf className="h-8 w-8 text-green-400" />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-card/50 rounded-lg border border-border">
              <div className="text-sm font-bold">{formatNumber(userImpact.treesContribution)} árvores</div>
              <div className="text-xs text-muted-foreground">contribuição</div>
            </div>
            <div className="p-3 bg-card/50 rounded-lg border border-border">
              <div className="text-sm font-bold">{formatNumber(userImpact.energyContribution)} kWh</div>
              <div className="text-xs text-muted-foreground">energia renovável</div>
            </div>
          </div>
          
          <div className="pt-3 border-t border-border">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-400" />
              <div className="text-sm">
                Você está entre os top <span className="font-bold">{Math.round(userImpact.rank / userImpact.totalUsers * 100)}%</span> dos contribuidores
              </div>
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Posição #{userImpact.rank} de {userImpact.totalUsers} usuários
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
