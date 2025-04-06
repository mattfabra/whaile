
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  FileText, ExternalLink, GanttChart, Check, BarChart4, FileCode 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export const TransparencySection: React.FC = () => {
  const isMobile = useIsMobile();
  // Sample data for projects and their impact
  const projects = [
    {
      id: "proj1",
      name: "Reflorestamento Amazônia",
      allocation: 45, // percentage
      impact: "12,500 árvores plantadas",
      lastUpdate: "há 3 dias"
    },
    {
      id: "proj2",
      name: "Energia Solar Comunitária",
      allocation: 30,
      impact: "48,500 kWh gerados",
      lastUpdate: "há 1 semana"
    },
    {
      id: "proj3",
      name: "Reciclagem de E-waste",
      allocation: 15,
      impact: "3.2 toneladas recicladas",
      lastUpdate: "há 2 dias"
    },
    {
      id: "proj4",
      name: "Educação Ambiental",
      allocation: 10,
      impact: "17 comunidades atendidas",
      lastUpdate: "há 5 dias"
    }
  ];

  return (
    <Card className="bg-card shadow-md border-green-800/20 mt-4">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center">
          <FileText className="h-4 w-4 text-green-400 mr-2" />
          Transparência On-Chain
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isMobile ? (
          // Mobile view - use Collapsible instead of Tabs
          <div className="space-y-4">
            <Collapsible className="w-full border rounded-md">
              <CollapsibleTrigger className="flex justify-between items-center w-full p-3 hover:bg-muted/50 transition-colors">
                <div className="flex items-center">
                  <Check className="h-4 w-4 text-green-400 mr-2" />
                  <span>Projetos Apoiados</span>
                </div>
                <span className="text-xs text-green-400">Ver</span>
              </CollapsibleTrigger>
              <CollapsibleContent className="p-3">
                <div className="space-y-3">
                  {projects.map(project => (
                    <div 
                      key={project.id}
                      className="p-3 rounded-lg border border-border bg-card/50 flex flex-col"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-medium text-sm">{project.name}</h3>
                          <div className="flex items-center text-xs text-muted-foreground mt-1">
                            <Check className="h-3 w-3 text-green-500 mr-1" />
                            <span>Certificado</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-2 space-y-1 text-xs">
                        <div>
                          <span className="text-muted-foreground">Impacto: </span>
                          <span className="font-medium">{project.impact}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Última atualização: </span>
                          <span>{project.lastUpdate}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>

            <Collapsible className="w-full border rounded-md">
              <CollapsibleTrigger className="flex justify-between items-center w-full p-3 hover:bg-muted/50 transition-colors">
                <div className="flex items-center">
                  <BarChart4 className="h-4 w-4 text-green-400 mr-2" />
                  <span>Alocação de Recursos</span>
                </div>
                <span className="text-xs text-green-400">Ver</span>
              </CollapsibleTrigger>
              <CollapsibleContent className="p-3">
                <div className="space-y-2 mt-1 pb-2">
                  {projects.map(project => (
                    <div key={project.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div 
                          className="w-3 h-3 rounded-full bg-green-500 mr-2"
                          style={{ opacity: project.allocation / 100 }}
                        />
                        <span className="text-sm truncate max-w-[140px]">{project.name}</span>
                      </div>
                      <span className="text-sm font-medium">{project.allocation}%</span>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>

            <Collapsible className="w-full border rounded-md">
              <CollapsibleTrigger className="flex justify-between items-center w-full p-3 hover:bg-muted/50 transition-colors">
                <div className="flex items-center">
                  <FileCode className="h-4 w-4 text-green-400 mr-2" />
                  <span>Smart Contracts</span>
                </div>
                <span className="text-xs text-green-400">Ver</span>
              </CollapsibleTrigger>
              <CollapsibleContent className="p-3">
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-border">
                    <span>WhAileEcoRegistry.sol</span>
                    <span className="font-mono text-green-400 text-[10px]">0x42..3a7f</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-border">
                    <span>CarbonOffset.sol</span>
                    <span className="font-mono text-green-400 text-[10px]">0xf5..8e2d</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-border">
                    <span>ImpactTracker.sol</span>
                    <span className="font-mono text-green-400 text-[10px]">0x7c..1f4b</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span>CommunityPool.sol</span>
                    <span className="font-mono text-green-400 text-[10px]">0xa5..9d31</span>
                  </div>
                </div>
                
                <div className="mt-4 pt-3 border-t border-border">
                  <div className="flex items-center mb-2">
                    <GanttChart className="h-4 w-4 mr-2 text-green-400" />
                    <h3 className="font-medium text-sm">Oráculos</h3>
                  </div>
                  
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-border">
                      <span>Chainlink Carbon</span>
                      <span className="font-mono">2h atrás</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-border">
                      <span>API3 Climate</span>
                      <span className="font-mono">6h atrás</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span>WhAiLe Dataset</span>
                      <span className="font-mono">12h atrás</span>
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        ) : (
          // Desktop view - use Tabs as before
          <Tabs defaultValue="projects">
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="projects">Projetos Apoiados</TabsTrigger>
              <TabsTrigger value="allocation">Alocação de Recursos</TabsTrigger>
              <TabsTrigger value="contracts">Smart Contracts</TabsTrigger>
            </TabsList>
            
            <TabsContent value="projects" className="space-y-4">
              <div className="grid gap-3">
                {projects.map(project => (
                  <div 
                    key={project.id}
                    className="p-3 rounded-lg border border-border bg-card/50 flex flex-col"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium">{project.name}</h3>
                        <div className="flex items-center text-xs text-muted-foreground mt-1">
                          <Check className="h-3 w-3 text-green-500 mr-1" />
                          <span>Certificado</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-6 w-6">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="text-muted-foreground">Impacto:</div>
                        <div className="font-medium">{project.impact}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Última atualização:</div>
                        <div>{project.lastUpdate}</div>
                      </div>
                    </div>
                  </div>
                ))}
                
                <Button 
                  variant="outline" 
                  className="mt-2 border-dashed border-border" 
                  size="sm"
                >
                  Ver todos os projetos apoiados
                </Button>
              </div>
            </TabsContent>
            
            <TabsContent value="allocation" className="space-y-4">
              <div className="aspect-square max-h-56 relative mx-auto">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-full h-full flex items-center justify-center">
                    <BarChart4 className="h-full w-full text-green-500/10" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <div className="text-xs text-muted-foreground">Alocação</div>
                      <div className="text-lg font-bold">Transparente</div>
                      <div className="text-xs text-muted-foreground mt-1">100% rastreável</div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2 mt-4">
                {projects.map(project => (
                  <div key={project.id} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div 
                        className="w-3 h-3 rounded-full bg-green-500 mr-2"
                        style={{ opacity: project.allocation / 100 }}
                      />
                      <span className="text-sm">{project.name}</span>
                    </div>
                    <span className="text-sm font-medium">{project.allocation}%</span>
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="contracts" className="space-y-4">
              <div className="p-4 rounded-lg border border-border bg-card/50">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium flex items-center">
                    <FileCode className="h-4 w-4 mr-2 text-green-400" />
                    Smart Contracts
                  </h3>
                  <Button variant="outline" size="sm" className="h-7">
                    Verificar <ExternalLink className="h-3 w-3 ml-1" />
                  </Button>
                </div>
                
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-border">
                    <span>WhAileEcoRegistry.sol</span>
                    <span className="font-mono text-green-400">0x42e8f...3a7f</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-border">
                    <span>CarbonOffset.sol</span>
                    <span className="font-mono text-green-400">0xf5a1c...8e2d</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-border">
                    <span>ImpactTracker.sol</span>
                    <span className="font-mono text-green-400">0x7c39d...1f4b</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span>CommunityPool.sol</span>
                    <span className="font-mono text-green-400">0xa5e2c...9d31</span>
                  </div>
                </div>
              </div>
              
              <div className="p-4 rounded-lg border border-border bg-card/50">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium flex items-center">
                    <GanttChart className="h-4 w-4 mr-2 text-green-400" />
                    Oráculos
                  </h3>
                </div>
                
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-border">
                    <span>Chainlink Carbon Credits</span>
                    <span className="font-mono">Atualizado há 2h</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-border">
                    <span>API3 Climate Data</span>
                    <span className="font-mono">Atualizado há 6h</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span>WhAiLe Impact Dataset</span>
                    <span className="font-mono">Atualizado há 12h</span>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
};
