
import { useLocation, Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Home, AlertTriangle, ArrowLeft, RefreshCcw } from "lucide-react";
import { toast } from "sonner";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(10);
  const [attemptedRedirect, setAttemptedRedirect] = useState(false);
  
  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
    console.log("Current URL:", window.location.href);
    console.log("Browser User Agent:", navigator.userAgent);
    console.log("Is iframe:", window.self !== window.top);
    
    // Show a toast notification
    toast.error("Página não encontrada. Redirecionando em breve...");
    
    // Auto-redirect after a short delay if this seems to be a navigation error
    const timer = setTimeout(() => {
      // If we're stuck for too long on the 404 page, try to go home
      console.log("Auto-redirecting from 404 page to home");
      setAttemptedRedirect(true);
      
      // Check if we're at root level already
      if (location.pathname === "/" || location.pathname === "") {
        // Force a full page reload if we're already at root
        window.location.href = "/";
      } else {
        navigate("/");
      }
    }, 10000);
    
    // Countdown timer
    const countdownInterval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => {
      clearTimeout(timer);
      clearInterval(countdownInterval);
    };
  }, [location.pathname, navigate]);

  const handleForceReload = () => {
    // Force a hard reload of the application
    window.location.href = "/";
  };

  const availableRoutes = [
    { path: "/", name: "Home" },
    { path: "/blockchain-insurance", name: "Blockchain Insurance" },
    { path: "/p2p-insurance", name: "P2P Insurance" },
    { path: "/insurance-dashboard", name: "Insurance Dashboard" },
    { path: "/full-coverage-pack", name: "Full Coverage Pack" },
    { path: "/deposit", name: "Deposit" },
    { path: "/education", name: "Education" },
    { path: "/community", name: "Community" },
    { path: "/staking", name: "Staking" }
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center p-8 max-w-lg">
        <div className="flex justify-center mb-4">
          <AlertTriangle className="h-16 w-16 text-yellow-500" />
        </div>
        <h1 className="text-6xl font-bold mb-4">404</h1>
        <div className="bg-muted/30 p-4 rounded-md mb-6">
          <p className="text-xl font-medium mb-2">Página Não Encontrada</p>
          <p className="text-muted-foreground mb-2">
            A página <span className="font-mono bg-muted/50 px-2 py-1 rounded">{location.pathname}</span> não foi encontrada.
          </p>
          <p className="text-sm text-muted-foreground mb-2">
            URL: {window.location.href}
          </p>
          {attemptedRedirect && (
            <p className="text-sm text-red-500 font-medium">
              Redirecionamento automático falhou. Por favor, clique em um dos botões abaixo.
            </p>
          )}
          {!attemptedRedirect && (
            <p className="text-sm font-medium">
              Redirecionando para a página inicial em {countdown} segundos...
            </p>
          )}
        </div>
        
        <div className="mb-8">
          <h3 className="text-lg font-medium mb-2">Páginas Disponíveis:</h3>
          <div className="text-sm text-muted-foreground grid grid-cols-2 gap-2">
            {availableRoutes.map(route => (
              <Link 
                key={route.path} 
                to={route.path}
                className="hover:underline hover:text-primary text-left"
              >
                {route.name}
              </Link>
            ))}
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild size="lg" variant="default">
            <Link to="/" className="flex items-center gap-2">
              <Home className="h-4 w-4" />
              Ir para Home
            </Link>
          </Button>
          
          <Button onClick={handleForceReload} size="lg" variant="secondary" className="flex items-center gap-2">
            <RefreshCcw className="h-4 w-4" />
            Recarregar Aplicação
          </Button>
          
          <Button asChild size="lg" variant="outline">
            <button onClick={() => navigate(-1)} className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </button>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
