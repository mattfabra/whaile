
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
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { UserData } from "./types";
import { ProfileHeader } from "./profile/ProfileHeader";
import { ProfileOption } from "./profile/ProfileOption";
import { SecurityDialog } from "./dialogs/SecurityDialog";
import { ThemeDialog } from "./dialogs/ThemeDialog";
import { SupportDialog } from "./dialogs/SupportDialog";
import { EditProfileDialog } from "./dialogs/EditProfileDialog";
import { ProModeDialog } from "./dialogs/ProModeDialog";
import { useUserProfile } from "./hooks/useUserProfile";

export const UserProfile: React.FC = () => {
  const { 
    userData,
    showSecurityDialog, setShowSecurityDialog,
    showThemeDialog, setShowThemeDialog,
    showProfileDialog, setShowProfileDialog,
    showProModeDialog, setShowProModeDialog,
    showEmojiPicker, setShowEmojiPicker,
    disconnect
  } = useUserProfile();
  
  const { isConnected } = useWalletConnection();
  
  return (
    <Sheet>
      <SheetTrigger asChild>
        <div className="flex flex-col items-center cursor-pointer">
          <Avatar className="h-10 w-10 border-2 border-primary/30">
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
            userData={userData}
            isConnected={isConnected}
            showEmojiPicker={showEmojiPicker}
            setShowEmojiPicker={setShowEmojiPicker}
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
            
            <ProModeDialog 
              open={showProModeDialog} 
              onOpenChange={setShowProModeDialog} 
            />

            {isConnected && (
              <ProfileOption 
                icon={<X className="h-5 w-5" />}
                label="Disconnect Wallet"
                onClick={disconnect}
                color="text-destructive"
                border={true}
              />
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
