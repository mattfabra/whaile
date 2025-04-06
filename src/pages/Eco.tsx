
import React, { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImpactSummary } from "@/components/eco/ImpactSummary";
import { PersonalImpact } from "@/components/eco/PersonalImpact";
import { EcoModeToggle } from "@/components/eco/EcoModeToggle";
import { WeeklyMissions } from "@/components/eco/WeeklyMissions";
import { TransparencySection } from "@/components/eco/TransparencySection";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const EcoPage: React.FC = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "WhAiLe - Eco";
    setIsLoaded(true);
  }, []);

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />

      <main className="px-4 py-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-center mb-8 mt-2">
            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-1"
              onClick={handleBack}
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="text-xs">Voltar</span>
            </Button>
            
            <h1 className="text-2xl md:text-3xl font-bold">
              Eco <span className="text-green-400">🌍</span>
            </h1>
            
            <div className="w-[70px]"></div> {/* Spacer for balance */}
          </div>
          
          <p className="text-lg font-medium text-center mb-1">
            "Transforme cada transação em uma ação pelo futuro."
          </p>
          <p className="text-sm text-muted-foreground text-center max-w-xl mx-auto mb-8">
            Com a WhAiLe, sua jornada no cripto também é um impacto positivo no mundo real.
          </p>

          {/* Main Content */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-1 md:col-span-2">
              <ImpactSummary />
            </div>
            
            <div className="space-y-4">
              <PersonalImpact />
              <EcoModeToggle />
            </div>
            
            <div className="space-y-4">
              <WeeklyMissions />
            </div>
            
            <div className="col-span-1 md:col-span-2">
              <TransparencySection />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default EcoPage;
