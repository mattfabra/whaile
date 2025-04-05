
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Leaf, HelpCircle, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export const EcoModeToggle: React.FC = () => {
  const [ecoModeEnabled, setEcoModeEnabled] = useState(false);
  const [carbonOffset, setCarbonOffset] = useState(true);
  const [solidarityContribution, setSolidarityContribution] = useState(false);
  const [weeklyMissions, setWeeklyMissions] = useState(true);
  const { toast } = useToast();

  // Load eco mode status from localStorage on component mount
  useEffect(() => {
    const savedData = localStorage.getItem('whAileUserData');
    if (savedData) {
      const userData = JSON.parse(savedData);
      if (userData.ecoMode) {
        setEcoModeEnabled(userData.ecoMode);
        if (userData.ecoSettings) {
          setCarbonOffset(userData.ecoSettings.carbonOffset ?? true);
          setSolidarityContribution(userData.ecoSettings.solidarityContribution ?? false);
          setWeeklyMissions(userData.ecoSettings.weeklyMissions ?? true);
        }
      }
    }
  }, []);

  // Save eco mode status to localStorage when it changes
  const handleEcoModeToggle = (enabled: boolean) => {
    setEcoModeEnabled(enabled);
    
    // Save to localStorage
    try {
      const savedData = localStorage.getItem('whAileUserData') || '{}';
      const userData = JSON.parse(savedData);
      
      const updatedData = {
        ...userData,
        ecoMode: enabled,
        ecoSettings: {
          carbonOffset,
          solidarityContribution,
          weeklyMissions
        }
      };
      
      localStorage.setItem('whAileUserData', JSON.stringify(updatedData));
      
      toast({
        title: enabled ? "Modo WhAiLe Verde Ativado!" : "Modo WhAiLe Verde Desativado",
        description: enabled 
          ? "Suas transações agora geram impacto positivo automaticamente." 
          : "Você pode reativar o modo eco a qualquer momento.",
        variant: enabled ? "default" : "destructive",
      });
    } catch (error) {
      console.error("Error saving eco mode settings:", error);
    }
  };

  const saveSettings = () => {
    try {
      const savedData = localStorage.getItem('whAileUserData') || '{}';
      const userData = JSON.parse(savedData);
      
      const updatedData = {
        ...userData,
        ecoMode: ecoModeEnabled,
        ecoSettings: {
          carbonOffset,
          solidarityContribution,
          weeklyMissions
        }
      };
      
      localStorage.setItem('whAileUserData', JSON.stringify(updatedData));
      
      toast({
        title: "Configurações salvas",
        description: "Suas preferências de impacto foram atualizadas.",
      });
    } catch (error) {
      console.error("Error saving eco settings:", error);
    }
  };

  return (
    <Card className="bg-card shadow-md border-green-800/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center">
          Modo WhAiLe Verde
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-5 w-5 ml-1 text-muted-foreground"
            onClick={() => toast({
              title: "Modo WhAiLe Verde", 
              description: "Ative para tornar suas transações sustentáveis automaticamente e obter um selo exclusivo no seu perfil."
            })}
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </Button>
        </CardTitle>
        <CardDescription>Torne suas transações mais sustentáveis</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Leaf className={`h-5 w-5 ${ecoModeEnabled ? 'text-green-400' : 'text-muted-foreground'}`} />
              <span className="font-medium">Ativar Modo WhAiLe Verde</span>
            </div>
            <Switch
              checked={ecoModeEnabled}
              onCheckedChange={handleEcoModeToggle}
              className={ecoModeEnabled ? "data-[state=checked]:bg-green-500" : ""}
            />
          </div>

          <div className="pt-2 border-t border-border">
            <h3 className="font-medium text-sm mb-3 flex items-center">
              <Settings className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
              Configurações de Impacto
            </h3>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="carbon-offset" className="text-sm flex-1 cursor-pointer">
                  Offset de carbono automático
                </label>
                <Switch
                  id="carbon-offset"
                  checked={carbonOffset}
                  disabled={!ecoModeEnabled}
                  onCheckedChange={setCarbonOffset}
                  className={carbonOffset && ecoModeEnabled ? "data-[state=checked]:bg-green-500" : ""}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label htmlFor="solidarity-contribution" className="text-sm flex-1 cursor-pointer">
                  Contribuição para pools solidários
                </label>
                <Switch
                  id="solidarity-contribution"
                  checked={solidarityContribution}
                  disabled={!ecoModeEnabled}
                  onCheckedChange={setSolidarityContribution}
                  className={solidarityContribution && ecoModeEnabled ? "data-[state=checked]:bg-green-500" : ""}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label htmlFor="weekly-missions" className="text-sm flex-1 cursor-pointer">
                  Participação em missões semanais
                </label>
                <Switch
                  id="weekly-missions"
                  checked={weeklyMissions}
                  disabled={!ecoModeEnabled}
                  onCheckedChange={setWeeklyMissions}
                  className={weeklyMissions && ecoModeEnabled ? "data-[state=checked]:bg-green-500" : ""}
                />
              </div>
            </div>
            
            <Button 
              className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white" 
              disabled={!ecoModeEnabled}
              onClick={saveSettings}
            >
              Salvar Configurações
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
