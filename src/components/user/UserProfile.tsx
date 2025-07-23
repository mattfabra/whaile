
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
  TrendingUp,
  Bot,
  Users,
  Globe,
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
  
  const { user } = useAuth();
  const navigate = useNavigate();
  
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
            isConnected={!!user}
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

            <Separator className="my-4" />
            
            <div className="space-y-1">
              <h4 className="text-sm font-medium text-muted-foreground mb-2">Advanced Features</h4>
              <ProfileOption 
                icon={<TrendingUp className="h-5 w-5" />}
                label="Advanced Trading"
                onClick={() => navigate('/advanced-trading')}
              />
              <ProfileOption 
                icon={<Bot className="h-5 w-5" />}
                label="AI Analytics"
                onClick={() => navigate('/ai-analytics')}
              />
              <ProfileOption 
                icon={<Users className="h-5 w-5" />}
                label="Social Trading"
                onClick={() => navigate('/social-trading')}
              />
              <ProfileOption 
                icon={<Globe className="h-5 w-5" />}
                label="Web3 Dashboard"
                onClick={() => navigate('/web3')}
              />
            </div>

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
