
import React, { useState } from "react";
import { 
  Sheet, 
  SheetContent, 
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Settings, 
  Sun, 
  Moon, 
  HelpCircle, 
  Edit, 
  Layout, 
  TrendingUp,
  LogOut
} from "lucide-react";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";

export type UserData = {
  name: string;
  emoji: string;
  theme: "light" | "dark" | "system";
  proBulder: boolean;
};

const defaultUserData: UserData = {
  name: "Trader",
  emoji: "🐳",
  theme: "dark",
  proBulder: false
};

export const UserProfile: React.FC = () => {
  const [userData, setUserData] = useState<UserData>(defaultUserData);
  const { isConnected, disconnect } = useWalletConnection();
  
  const handleThemeChange = (theme: "light" | "dark" | "system") => {
    setUserData(prev => ({ ...prev, theme }));
    // Here you would actually change the theme in your app
  };

  const handleProBuilderToggle = () => {
    setUserData(prev => ({ ...prev, proBulder: !prev.proBulder }));
  };

  const ProfileOption = ({ icon, label, onClick }: { 
    icon: React.ReactNode, 
    label: string, 
    onClick?: () => void 
  }) => (
    <Button 
      variant="ghost" 
      className="w-full justify-start py-6 px-3 h-auto"
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        {icon}
        <span>{label}</span>
      </div>
    </Button>
  );

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" className="p-1 h-auto w-auto rounded-full">
          <Avatar className="h-8 w-8 border-2 border-primary/30">
            <AvatarFallback className="text-sm bg-primary/10">
              {userData.emoji}
            </AvatarFallback>
          </Avatar>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[85vw] sm:max-w-md">
        <div className="space-y-6 py-3">
          <div className="text-center mb-6">
            <Avatar className="h-20 w-20 mx-auto mb-3 border-2 border-primary/30">
              <AvatarFallback className="text-3xl bg-primary/10">
                {userData.emoji}
              </AvatarFallback>
            </Avatar>
            <h2 className="text-xl font-bold">{userData.name}</h2>
            <p className="text-sm text-muted-foreground">
              {isConnected ? "Carteira Conectada" : "Carteira Desconectada"}
            </p>
          </div>

          <div className="space-y-1">
            <ProfileOption 
              icon={<Edit className="h-5 w-5 text-primary" />}
              label="Editar Perfil"
            />
            
            <ProfileOption 
              icon={<Settings className="h-5 w-5 text-primary" />}
              label="Configurações da Carteira"
            />
            
            <ProfileOption 
              icon={userData.theme === 'dark' ? 
                <Sun className="h-5 w-5 text-primary" /> : 
                <Moon className="h-5 w-5 text-primary" />
              }
              label={userData.theme === 'dark' ? "Tema Claro" : "Tema Escuro"}
              onClick={() => handleThemeChange(userData.theme === 'dark' ? 'light' : 'dark')}
            />
            
            <ProfileOption 
              icon={<Layout className="h-5 w-5 text-primary" />}
              label="Ajustes de Layout"
            />
            
            <ProfileOption 
              icon={<TrendingUp className="h-5 w-5 text-primary" />}
              label={userData.proBulder ? "Desativar Modo PRO" : "Ativar Modo Investidor PRO"}
              onClick={handleProBuilderToggle}
            />
            
            <ProfileOption 
              icon={<HelpCircle className="h-5 w-5 text-primary" />}
              label="Suporte"
            />
            
            <ProfileOption 
              icon={<Users className="h-5 w-5 text-primary" />}
              label="Comunidade"
            />

            {isConnected && (
              <ProfileOption 
                icon={<LogOut className="h-5 w-5 text-destructive" />}
                label="Desconectar Carteira"
                onClick={disconnect}
              />
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
