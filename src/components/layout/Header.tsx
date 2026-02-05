import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  GraduationCap, Users, Wallet, LogIn, LogOut, Book, Download,
  TrendingUp, Coins, HandCoins, Vote, BarChart3, Home
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { UserProfile } from "@/components/user/UserProfile";
import { useAuth } from "@/contexts/AuthContext";
import { WalletButton } from "@/components/wallet/WalletButton";
import { hexToHslConverter } from "@/utils/themeUtils";
import { SecurityAlerts } from "@/components/security/SecurityAlerts";
import { NetworkSwitcher } from "@/components/wallet/NetworkSwitcher";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";

export const Header = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const handleAuthAction = () => {
    if (user) {
      signOut();
    } else {
      navigate('/auth');
    }
  };
  const location = useLocation();
  
  // Ensure theme is applied whenever Header is rendered or route changes
  useEffect(() => {
    try {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        const userData = JSON.parse(savedData);
        
        if (userData.theme === "custom" && userData.customThemeColor) {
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
  }, [location.pathname]);
  
  const isActive = (path: string) => location.pathname === path;
  
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="px-4 py-3">
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-between w-full">
            <div className="w-10"></div>
            <div className="flex flex-col items-center cursor-pointer" onClick={() => navigate('/')}>
              <h1 className="text-2xl font-bold text-center">🐳 WhAiLe</h1>
              <p className="text-xs text-muted-foreground text-center">Your AI-Powered Crypto Wallet</p>
            </div>
            <div className="flex items-center gap-2">
              {user ? (
                <>
                  <NetworkSwitcher />
                  <WalletButton variant="outline" size="sm" />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/wallet')}
                    className="gap-1"
                  >
                    <Wallet className="h-3 w-3" />
                    <span className="text-xs hidden sm:inline">My Wallet</span>
                  </Button>
                  <SecurityAlerts />
                  <NotificationCenter />
                  <UserProfile />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleAuthAction}
                    className="gap-1"
                  >
                    <LogOut className="h-3 w-3" />
                  </Button>
                </>
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleAuthAction}
                  className="gap-1"
                >
                  <LogIn className="h-3 w-3" />
                  <span className="text-xs">Entrar</span>
                </Button>
              )}
            </div>
          </div>
        </div>
        
        {/* Primary Navigation - DeFi Features */}
        <div className="flex justify-center items-center gap-1 md:gap-2 mt-3 flex-wrap">
          <Button 
            onClick={() => navigate('/')}
            variant={isActive('/') ? 'default' : 'ghost'}
            className="gap-1 px-2 md:px-3 py-1"
            size="sm"
          >
            <Home className="h-4 w-4" />
            <span className="text-xs hidden sm:inline">Home</span>
          </Button>
          <Button 
            onClick={() => navigate('/trade')}
            variant={isActive('/trade') ? 'default' : 'outline'}
            className="gap-1 px-2 md:px-3 py-1"
            size="sm"
          >
            <TrendingUp className="h-4 w-4" />
            <span className="text-xs">Trade</span>
          </Button>
          <Button 
            onClick={() => navigate('/earn')}
            variant={isActive('/earn') ? 'default' : 'outline'}
            className="gap-1 px-2 md:px-3 py-1"
            size="sm"
          >
            <Coins className="h-4 w-4" />
            <span className="text-xs">Earn</span>
          </Button>
          <Button 
            onClick={() => navigate('/lending')}
            variant={isActive('/lending') ? 'default' : 'outline'}
            className="gap-1 px-2 md:px-3 py-1"
            size="sm"
          >
            <HandCoins className="h-4 w-4" />
            <span className="text-xs">Borrow</span>
          </Button>
          <Button 
            onClick={() => navigate('/governance')}
            variant={isActive('/governance') ? 'default' : 'outline'}
            className="gap-1 px-2 md:px-3 py-1"
            size="sm"
          >
            <Vote className="h-4 w-4" />
            <span className="text-xs hidden sm:inline">Govern</span>
          </Button>
          <Button 
            onClick={() => navigate('/analytics')}
            variant={isActive('/analytics') ? 'default' : 'outline'}
            className="gap-1 px-2 md:px-3 py-1"
            size="sm"
          >
            <BarChart3 className="h-4 w-4" />
            <span className="text-xs hidden sm:inline">Analytics</span>
          </Button>
        </div>

        {/* Secondary Navigation - Info & Support */}
        <div className="flex justify-center items-center gap-1 md:gap-2 mt-2 flex-wrap">
          <Button 
            onClick={() => navigate('/install')}
            variant="ghost"
            className={`gap-1 px-2 py-1 text-muted-foreground hover:text-foreground ${isActive('/install') ? 'text-foreground' : ''}`}
            size="sm"
          >
            <Download className="h-3 w-3" />
            <span className="text-xs">Install</span>
          </Button>
          <Button 
            onClick={() => navigate('/education')}
            variant="ghost"
            className={`gap-1 px-2 py-1 text-muted-foreground hover:text-foreground ${isActive('/education') ? 'text-foreground' : ''}`}
            size="sm"
          >
            <GraduationCap className="h-3 w-3" />
            <span className="text-xs">Learn</span>
          </Button>
          <Button 
            onClick={() => navigate('/community')}
            variant="ghost"
            className={`gap-1 px-2 py-1 text-muted-foreground hover:text-foreground ${isActive('/community') ? 'text-foreground' : ''}`}
            size="sm"
          >
            <Users className="h-3 w-3" />
            <span className="text-xs">Community</span>
          </Button>
          <Button 
            onClick={() => navigate('/docs')}
            variant="ghost"
            className={`gap-1 px-2 py-1 text-muted-foreground hover:text-foreground ${isActive('/docs') ? 'text-foreground' : ''}`}
            size="sm"
          >
            <Book className="h-3 w-3" />
            <span className="text-xs">Docs</span>
          </Button>
        </div>
      </div>
    </header>
  );
};
