import React from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Palette, Check } from "lucide-react";
import { ProfileOption } from "../profile/ProfileOption";
import { useUserProfile } from "../hooks/useUserProfile";
import { themeColors } from "../types";

interface ThemeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ThemeDialog: React.FC<ThemeDialogProps> = ({ open, onOpenChange }) => {
  const { userData, handleColorChange } = useUserProfile();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <div>
          <ProfileOption 
            icon={<Palette className="h-5 w-5" />}
            label="Personalizar Tema"
          />
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Personalizar Tema
          </DialogTitle>
          <DialogDescription>
            Escolha a cor do seu tema personalizado
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Cores Disponíveis</Label>
            <div className="grid grid-cols-4 gap-3">
              {themeColors.map((themeColor) => {
                const isSelected = userData.customThemeColor === themeColor.color && userData.theme === 'custom';
                
                return (
                  <button
                    key={themeColor.name}
                    onClick={() => handleColorChange(themeColor.color)}
                    className={`group relative h-20 rounded-xl flex flex-col items-center justify-center gap-2 transition-all ${
                      isSelected
                        ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105'
                        : 'hover:scale-105 hover:ring-2 hover:ring-primary/50 hover:ring-offset-2 hover:ring-offset-background'
                    }`}
                    style={{ 
                      backgroundColor: themeColor.color === '#000000' ? 'rgba(0,0,0,0.85)' : themeColor.color,
                    }}
                  >
                    {isSelected && (
                      <div className="absolute top-1 right-1 h-5 w-5 rounded-full bg-background flex items-center justify-center">
                        <Check className="h-3 w-3 text-primary" />
                      </div>
                    )}
                    <span 
                      className="text-xs font-semibold px-2 py-1 rounded-md"
                      style={{ 
                        color: ['#ffffff', '#000000', '#3B82F6'].includes(themeColor.color) ? 
                          (themeColor.color === '#ffffff' ? '#000000' : '#ffffff') : 
                          '#ffffff',
                        backgroundColor: 'rgba(0,0,0,0.2)'
                      }}
                    >
                      {themeColor.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t">
            <div className="flex items-center gap-3 p-4 rounded-lg bg-secondary/30">
              <div 
                className="h-12 w-12 rounded-lg"
                style={{ backgroundColor: userData.customThemeColor }}
              />
              <div>
                <p className="text-sm font-medium">Cor Selecionada</p>
                <p className="text-xs text-muted-foreground">
                  {themeColors.find(c => c.color === userData.customThemeColor)?.name || 'Azul'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};