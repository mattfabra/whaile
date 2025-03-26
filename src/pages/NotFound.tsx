
import { useLocation, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Home, AlertTriangle } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const [availableRoutes, setAvailableRoutes] = useState<string[]>([]);

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
    console.log("Current URL:", window.location.href);
    
    // Collect and display available routes for debugging
    setAvailableRoutes([
      "/",
      "/index",
      "/blockchain-insurance",
      "/p2p-insurance",
      "/insurance-dashboard",
      "/full-coverage-pack",
      "/buy/:symbol",
      "/deposit",
      "/education",
      "/community",
      "/staking"
    ]);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center p-8 max-w-lg">
        <div className="flex justify-center mb-4">
          <AlertTriangle className="h-16 w-16 text-yellow-500" />
        </div>
        <h1 className="text-6xl font-bold mb-4">404</h1>
        <div className="bg-muted/30 p-4 rounded-md mb-6">
          <p className="text-xl font-medium mb-2">Page Not Found</p>
          <p className="text-muted-foreground mb-2">
            The page at <span className="font-mono bg-muted/50 px-2 py-1 rounded">{location.pathname}</span> could not be found.
          </p>
          <p className="text-sm text-muted-foreground">
            URL: {window.location.href}
          </p>
        </div>
        
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-2">Available Routes:</h3>
          <div className="text-sm text-muted-foreground grid grid-cols-2 gap-2">
            {availableRoutes.map(route => (
              <Link 
                key={route} 
                to={route.includes(':') ? route.split(':')[0] : route}
                className="hover:underline hover:text-primary text-left"
              >
                {route}
              </Link>
            ))}
          </div>
        </div>
        
        <Button asChild size="lg">
          <Link to="/" className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Return to Home
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
