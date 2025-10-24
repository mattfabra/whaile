
import React from "react";
import { 
  Sheet, 
  SheetContent, 
  SheetTrigger,
} from "@/components/ui/sheet";
import { 
  Settings, 
  Sun, 
  Moon, 
  HelpCircle, 
  Edit, 
  X,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { UserData } from "./types";
import { ProfileHeader } from "./profile/ProfileHeader";
import { ProfileOption } from "./profile/ProfileOption";
import { SecurityDialog } from "./dialogs/SecurityDialog";
import { ThemeDialog } from "./dialogs/ThemeDialog";
import { SupportDialog } from "./dialogs/SupportDialog";
import { EditProfileDialog } from "./dialogs/EditProfileDialog";
import { useUserProfile } from "./hooks/useUserProfile";
import { useNavigate } from "react-router-dom";
import { Separator } from "@/components/ui/separator";

export const UserProfile: React.FC = () => {
  const { 
    userData,
    showSecurityDialog, setShowSecurityDialog,
    showThemeDialog, setShowThemeDialog,
    showProfileDialog, setShowProfileDialog,
    showEmojiPicker, setShowEmojiPicker,
    disconnect
  } = useUserProfile();
  
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  
  // Phase 4: Force re-render when profile changes
  const profileKey = `${profile?.updated_at}-${profile?._renderKey || 'default'}`;
  
  return (
    <Sheet key={profileKey}>
      <SheetTrigger asChild key={`trigger-${profileKey}`}>
        <div className="flex flex-col items-center cursor-pointer">
          <Avatar className="h-10 w-10 border-2 border-primary/30" key={`avatar-${profileKey}`}>
            <AvatarFallback className="text-lg bg-primary/10">
              {userData.emoji}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs font-medium mt-1">{userData.name}</span>
        </div>
      </SheetTrigger>
      <SheetContent side="right" className="w-[85vw] sm:max-w-md">
        <div className="space-y-6 py-3">
          <ProfileHeader 
            isConnected={!!user}
          />

          <div className="space-y-1">
            <SecurityDialog 
              open={showSecurityDialog} 
              onOpenChange={setShowSecurityDialog} 
            />
            
            <ThemeDialog 
              open={showThemeDialog} 
              onOpenChange={setShowThemeDialog} 
            />
            
            <SupportDialog />
            
            <EditProfileDialog 
              open={showProfileDialog} 
              onOpenChange={setShowProfileDialog} 
            />


            {user && (
              <>
                <Separator className="my-4" />
                <ProfileOption 
                  icon={<X className="h-5 w-5" />}
                  label="Disconnect Wallet"
                  onClick={disconnect}
                  color="text-destructive"
                  border={true}
                />
              </>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
