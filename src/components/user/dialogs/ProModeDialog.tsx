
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
import { 
  TrendingUp,
  BarChart3,
  Activity
} from "lucide-react";
import { ProfileOption } from "../profile/ProfileOption";
import { useUserProfile } from "../hooks/useUserProfile";

interface ProModeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ProModeDialog: React.FC<ProModeDialogProps> = ({ open, onOpenChange }) => {
  const { userData, handleProBuilderToggle } = useUserProfile();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <div>
          <ProfileOption 
            icon={<TrendingUp className="h-5 w-5" />}
            label={userData.proBulder ? "Disable PRO Mode" : "Enable PRO Investor Mode"}
          />
        </div>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>PRO Investor Mode</DialogTitle>
          <DialogDescription>
            Access advanced trading features and analytics
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex items-center gap-4">
            <div className="text-4xl">🦈</div>
            <div>
              <h3 className="text-lg font-semibold mb-1">
                {userData.proBulder ? "Currently using PRO Mode" : "Upgrade to PRO Mode"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {userData.proBulder 
                  ? "You have access to advanced trading features" 
                  : "Unlock detailed market analytics and advanced tools"}
              </p>
            </div>
          </div>
          
          <div className="space-y-4 pt-4">
            <h3 className="font-semibold text-primary">Advanced Dashboard Features</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                <BarChart3 className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">P/L History Analytics</p>
                  <p className="text-xs text-muted-foreground">Track profit/loss by asset and time period</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                <Activity className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">Sector Exposure Analysis</p>
                  <p className="text-xs text-muted-foreground">View your allocation across DeFi, NFTs, and more</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                <TrendingUp className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">Real-time Portfolio Evolution</p>
                  <p className="text-xs text-muted-foreground">Visualize your portfolio growth over time</p>
                </div>
              </div>
            </div>
            
            <h3 className="font-semibold text-primary pt-2">Market Intelligence</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                <Activity className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">Whale Movement Alerts</p>
                  <p className="text-xs text-muted-foreground">Get notified about significant market movements</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                <BarChart3 className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">On-Chain Data Analysis</p>
                  <p className="text-xs text-muted-foreground">Real-time gas fees and network activity</p>
                </div>
              </div>
            </div>
          </div>
          
          <Button 
            className="w-full mt-4"
            onClick={handleProBuilderToggle}
          >
            {userData.proBulder ? "Disable PRO Mode" : "Enable PRO Mode"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
