
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Leaf, Droplets, Zap, ArrowRight } from "lucide-react";

export const ImpactSummary: React.FC = () => {
  // In a real app, these values would come from an API or blockchain data
  const communityStats = {
    co2Neutralized: 12450, // kg
    treesPlanted: 1350,
    renewableEnergy: 48500, // kWh
    impactTransactions: 128750,
    // Current goals
    co2Goal: 15000,
    treesGoal: 2000,
    energyGoal: 50000
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(2)}K`;
    return num.toFixed(2);
  };

  const calculateProgress = (current: number, goal: number): number => {
    return Math.min((current / goal) * 100, 100);
  };

  return (
    <Card className="bg-card shadow-md border-green-800/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg md:text-xl flex items-center">
          <span className="text-green-400 mr-1">●</span> Impacto Coletivo da Comunidade
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-green-500/5 border border-green-400/10 flex flex-col">
            <div className="flex items-center mb-1">
              <Leaf className="h-4 w-4 text-green-400 mr-2" />
              <span className="text-sm font-medium">CO₂ Neutralizado</span>
            </div>
            <div className="mt-auto">
              <div className="text-2xl font-bold">{formatNumber(communityStats.co2Neutralized)}<span className="text-sm font-normal ml-1">kg</span></div>
              <Progress 
                value={calculateProgress(communityStats.co2Neutralized, communityStats.co2Goal)} 
                className="h-1 mt-1 bg-green-950/30" 
              />
              <div className="text-xs text-muted-foreground mt-1 flex justify-between">
                <span>Meta: {formatNumber(communityStats.co2Goal)}kg</span>
                <span>{Math.round(calculateProgress(communityStats.co2Neutralized, communityStats.co2Goal))}%</span>
              </div>
            </div>
          </div>
          
          <div className="p-4 rounded-lg bg-green-500/5 border border-green-400/10 flex flex-col">
            <div className="flex items-center mb-1">
              <Droplets className="h-4 w-4 text-green-400 mr-2" />
              <span className="text-sm font-medium">Árvores Plantadas</span>
            </div>
            <div className="mt-auto">
              <div className="text-2xl font-bold">{formatNumber(communityStats.treesPlanted)}</div>
              <Progress 
                value={calculateProgress(communityStats.treesPlanted, communityStats.treesGoal)} 
                className="h-1 mt-1 bg-green-950/30" 
              />
              <div className="text-xs text-muted-foreground mt-1 flex justify-between">
                <span>Meta: {formatNumber(communityStats.treesGoal)}</span>
                <span>{Math.round(calculateProgress(communityStats.treesPlanted, communityStats.treesGoal))}%</span>
              </div>
            </div>
          </div>
          
          <div className="p-4 rounded-lg bg-green-500/5 border border-green-400/10 flex flex-col">
            <div className="flex items-center mb-1">
              <Zap className="h-4 w-4 text-green-400 mr-2" />
              <span className="text-sm font-medium">Energia Renovável</span>
            </div>
            <div className="mt-auto">
              <div className="text-2xl font-bold">{formatNumber(communityStats.renewableEnergy)}<span className="text-sm font-normal ml-1">kWh</span></div>
              <Progress 
                value={calculateProgress(communityStats.renewableEnergy, communityStats.energyGoal)} 
                className="h-1 mt-1 bg-green-950/30" 
              />
              <div className="text-xs text-muted-foreground mt-1 flex justify-between">
                <span>Meta: {formatNumber(communityStats.energyGoal)}kWh</span>
                <span>{Math.round(calculateProgress(communityStats.renewableEnergy, communityStats.energyGoal))}%</span>
              </div>
            </div>
          </div>
          
          <div className="p-4 rounded-lg bg-green-500/5 border border-green-400/10 flex flex-col">
            <div className="flex items-center mb-1">
              <ArrowRight className="h-4 w-4 text-green-400 mr-2" />
              <span className="text-sm font-medium">Transações com Impacto</span>
            </div>
            <div className="mt-auto">
              <div className="text-2xl font-bold">{formatNumber(communityStats.impactTransactions)}</div>
              <div className="h-1 mt-1 bg-green-950/30 rounded-full">
                <div className="h-full bg-green-400/50 rounded-full w-full"></div>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                <span>Crescimento semanal: +{formatNumber(Math.round(communityStats.impactTransactions * 0.05))}</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
