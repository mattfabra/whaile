
import { Button } from "@/components/ui/button";
import { 
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger
} from "@/components/ui/navigation-menu";

interface ExperienceLevelFilterProps {
  experienceLevel: string;
  setExperienceLevel: (level: string) => void;
  experienceLevelLabels: Record<string, string>;
}

export const ExperienceLevelFilter = ({ 
  experienceLevel, 
  setExperienceLevel,
  experienceLevelLabels
}: ExperienceLevelFilterProps) => {
  return (
    <div className="mb-6">
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Filtrar por nível: {experienceLevelLabels[experienceLevel]}</NavigationMenuTrigger>
            <NavigationMenuContent>
              <div className="w-48 p-2">
                <Button 
                  variant={experienceLevel === "all" ? "default" : "ghost"} 
                  className="w-full justify-start mb-1" 
                  onClick={() => setExperienceLevel("all")}
                >
                  Todos os níveis
                </Button>
                <Button 
                  variant={experienceLevel === "beginner" ? "default" : "ghost"} 
                  className="w-full justify-start mb-1" 
                  onClick={() => setExperienceLevel("beginner")}
                >
                  Iniciante
                </Button>
                <Button 
                  variant={experienceLevel === "intermediate" ? "default" : "ghost"} 
                  className="w-full justify-start mb-1" 
                  onClick={() => setExperienceLevel("intermediate")}
                >
                  Intermediário
                </Button>
                <Button 
                  variant={experienceLevel === "advanced" ? "default" : "ghost"} 
                  className="w-full justify-start" 
                  onClick={() => setExperienceLevel("advanced")}
                >
                  Avançado
                </Button>
              </div>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  );
};
