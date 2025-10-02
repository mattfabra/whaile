import React from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";

interface ProfileHeaderProps {
  isConnected: boolean;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({ 
  isConnected
}) => {
  const { profile } = useAuth();

  return (
    <div className="text-center space-y-4">
      {/* Avatar */}
      <Avatar className="h-24 w-24 mx-auto border-2 border-primary/30">
        <AvatarFallback className="text-5xl bg-gradient-to-br from-primary/10 to-primary/5">
          {profile?.preferences?.emoji || "👤"}
        </AvatarFallback>
      </Avatar>

      {/* Name */}
      <div className="space-y-2">
        <h2 className="text-2xl font-bold">{profile?.display_name || "Usuário Anônimo"}</h2>
        
        {/* Connection Status */}
        <div className="flex items-center justify-center gap-2">
          <div className={`h-2 w-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-muted-foreground'}`} />
          <p className="text-sm text-muted-foreground">
            {isConnected ? "Carteira Conectada" : "Carteira Desconectada"}
          </p>
        </div>
      </div>
    </div>
  );
};