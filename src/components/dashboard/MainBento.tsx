
import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { ProDashboard } from "@/components/pro/ProDashboard";

export const MainBento = () => {
  const loadUserData = () => {
    try {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        return JSON.parse(savedData);
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    }
    return null;
  };
  
  const userData = loadUserData();
  const isProMode = userData?.proBulder || false;
  
  return (
    <>
      <div className="grid grid-cols-1 gap-3 mb-4">
        <Card className="overflow-hidden border-primary/20 p-3">
          <PortfolioSummary />
        </Card>
        
        <div className="grid grid-cols-2 gap-3">
          <Card className="overflow-hidden p-3">
            <PersonalPortfolio />
          </Card>
          
          <Card className="overflow-hidden p-3">
            <AssetDistribution />
          </Card>
        </div>
      </div>
      
      {isProMode && (
        <div className="mb-4">
          <Card className="overflow-hidden border-primary/20">
            <div className="px-4 py-2 bg-muted/10 font-semibold flex items-center gap-2">
              <div className="h-5 w-5 flex items-center justify-center text-primary">🦈</div>
              PRO Dashboard
            </div>
            <div className="p-3">
              <ProDashboard />
            </div>
          </Card>
        </div>
      )}
    </>
  );
};
