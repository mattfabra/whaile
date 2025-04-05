
import React from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Settings } from "lucide-react";
import { ProfileOption } from "../profile/ProfileOption";
import { useUserProfile } from "../hooks/useUserProfile";
import { themeColors } from "../types";

interface ThemeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ThemeDialog: React.FC<ThemeDialogProps> = ({ open, onOpenChange }) => {
  const { userData, handleThemeChange, handleColorChange } = useUserProfile();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <div>
          <ProfileOption 
            icon={userData.theme === 'dark' ? 
              <Sun className="h-5 w-5" /> : 
              <Moon className="h-5 w-5" />
            }
            label="Theme Customization"
          />
        </div>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Theme Customization</DialogTitle>
          <DialogDescription>
            Personalize your app appearance
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-1 gap-2">
            <Button 
              variant={userData.theme === "system" ? "default" : "outline"}
              className="flex flex-col h-auto p-4 gap-2"
              onClick={() => handleThemeChange("system")}
            >
              <Settings className="h-5 w-5" />
              <span>System Default</span>
            </Button>
            
            <div className="pt-4 border-t mt-2">
              <h3 className="text-sm font-medium mb-3">Custom Colors</h3>
              <div className="grid grid-cols-3 gap-2">
                {themeColors.map((themeColor) => (
                  <button
                    key={themeColor.name}
                    onClick={() => handleColorChange(themeColor.color)}
                    className={`h-20 rounded-md flex flex-col items-center justify-center gap-1 border-2 transition-all ${
                      userData.customThemeColor === themeColor.color && userData.theme === 'custom'
                        ? 'border-primary'
                        : 'border-transparent hover:border-primary/50'
                    }`}
                    style={{ 
                      backgroundColor: themeColor.color === '#000000' ? 'rgba(0,0,0,0.8)' : themeColor.color,
                      color: ['#ffffff', '#000000'].includes(themeColor.color) ? 
                        (themeColor.color === '#ffffff' ? '#000000' : '#ffffff') : 
                        undefined
                    }}
                  >
                    <span className="text-xs font-medium" style={{ 
                      color: ['#ffffff', '#000000'].includes(themeColor.color) ? 
                        (themeColor.color === '#ffffff' ? '#000000' : '#ffffff') : 
                        undefined
                    }}>
                      {themeColor.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
