
import React, { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImpactSummary } from "@/components/eco/ImpactSummary";
import { PersonalImpact } from "@/components/eco/PersonalImpact";
import { EcoModeToggle } from "@/components/eco/EcoModeToggle";
import { WeeklyMissions } from "@/components/eco/WeeklyMissions";
import { TransparencySection } from "@/components/eco/TransparencySection";
import { Button } from "@/components/ui/button";
import { ArrowLeft, HelpCircle, Leaf } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

const EcoPage: React.FC = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    document.title = "WhAiLe - Eco";
    setIsLoaded(true);
  }, []);

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate('/');
  };

  const handleShowInfo = () => {
    toast({
      title: "Como Funciona o WhAiLe Verde",
      description: "Através do WhAiLe Verde, cada transação contribui para projetos ambientais. Ative o modo verde para neutralizar sua pegada de carbono e participar de missões de impacto.",
      duration: 6000,
    });
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />

      <main className="px-4 py-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-center mb-6 mt-2">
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
            
            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-1"
              onClick={handleShowInfo}
            >
              <HelpCircle className="h-4 w-4" />
              <span className="text-xs">Como Funciona</span>
            </Button>
          </div>
          
          <Card className="mb-8 p-5 bg-gradient-to-r from-green-500/10 to-green-400/5 border-green-500/20">
            <div className="flex flex-col md:flex-row items-center gap-4">
              <div className="bg-green-500/20 p-3 rounded-full">
                <Leaf className="h-8 w-8 text-green-500" />
              </div>
              <div>
                <h2 className="text-xl font-semibold mb-1">Transforme cada transação em ação</h2>
                <p className="text-muted-foreground max-w-2xl">
                  Com a WhAiLe, sua jornada no cripto também gera impacto positivo no mundo real. 
                  Ative o modo verde e faça parte da mudança.
                </p>
              </div>
            </div>
          </Card>

          {/* Main Content - Now with tabs for better organization */}
          <Tabs defaultValue="impact" className="mb-12">
            <TabsList className="grid grid-cols-3 mb-6">
              <TabsTrigger value="impact">Impacto Coletivo</TabsTrigger>
              <TabsTrigger value="personal">Seu Impacto</TabsTrigger>
              <TabsTrigger value="transparency">Transparência</TabsTrigger>
            </TabsList>
            
            <TabsContent value="impact" className="space-y-4">
              <ImpactSummary />
              <WeeklyMissions />
            </TabsContent>
            
            <TabsContent value="personal" className="space-y-4">
              <PersonalImpact />
              <EcoModeToggle />
            </TabsContent>
            
            <TabsContent value="transparency">
              <TransparencySection />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default EcoPage;
