
import { Button } from "@/components/ui/button";
import { GraduationCap, Users, Wallet, ChevronDown } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { UserProfile } from "@/components/user/UserProfile";
import { useEffect, useState } from "react";
import { hexToHslConverter } from "@/utils/themeUtils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  // Ensure theme is applied whenever Header is rendered or route changes
  useEffect(() => {
    try {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        const userData = JSON.parse(savedData);
        
        if (userData.theme === "custom" && userData.customThemeColor) {
          // Convert hex to HSL for CSS variables
          const hslColor = hexToHslConverter(userData.customThemeColor);
          document.documentElement.style.setProperty('--primary', hslColor);
          document.documentElement.style.setProperty('--accent', hslColor);
          document.documentElement.style.setProperty('--ring', hslColor);
          document.documentElement.setAttribute('data-theme', 'custom');
          console.log(`Custom theme reapplied in Header for route ${location.pathname}:`, hslColor);
        }
      }
    } catch (error) {
      console.error("Error reapplying theme in Header:", error);
    }
  }, [location.pathname]); // Re-apply when route changes
  
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="px-4 py-3">
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-between w-full">
            <div className="w-10"></div>
            <div className="flex flex-col items-center">
              <h1 className="text-2xl font-bold text-center">🐳 WhAiLe</h1>
              <p className="text-xs text-muted-foreground text-center">Your AI-Powered Crypto Wallet</p>
            </div>
            <UserProfile />
          </div>
        </div>
        <div className="flex justify-center items-center gap-2 mt-3 flex-wrap">
          <Button 
            onClick={() => navigate('/education')}
            variant="outline"
            className={`gap-1 px-3 py-1 ${location.pathname === '/education' ? 'bg-accent text-accent-foreground' : ''}`}
            size="sm"
          >
            <GraduationCap className="h-4 w-4" />
            <span className="text-xs">Education</span>
          </Button>
          <Button 
            onClick={() => navigate('/community')}
            variant="outline"
            className={`gap-1 px-3 py-1 ${location.pathname === '/community' ? 'bg-accent text-accent-foreground' : ''}`}
            size="sm"
          >
            <Users className="h-4 w-4" />
            <span className="text-xs">Community</span>
          </Button>
          <Button 
            onClick={() => navigate('/deposit')}
            variant="outline"
            className={`gap-1 px-3 py-1 ${location.pathname === '/deposit' ? 'bg-accent text-accent-foreground' : ''}`}
            size="sm"
          >
            <Wallet className="h-4 w-4" />
            <span className="text-xs">Deposit</span>
          </Button>
          
          <DropdownMenu open={showAdvanced} onOpenChange={setShowAdvanced}>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="outline"
                className="gap-1 px-3 py-1"
                size="sm"
              >
                <span className="text-xs">Advanced</span>
                <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-48">
              <DropdownMenuItem onClick={() => navigate('/web3')}>
                🌐 Web3 Dashboard
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/advanced-trading')}>
                📈 Advanced Trading
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/ai-analytics')}>
                🤖 AI Analytics
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/social-trading')}>
                👥 Social Trading
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};
