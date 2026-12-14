import { useLocation, Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Home, AlertTriangle, ArrowLeft, RefreshCcw } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
    toast.error(t("notFound.toast"));
  }, [location.pathname, t]);

  const handleForceReload = () => {
    window.location.href = "/";
  };

  const availableRoutes = [
    { path: "/", name: "Home" },
    { path: "/deposit", name: "Deposit" },
    { path: "/education", name: "Education" },
    { path: "/earn", name: "Earn" },
    { path: "/lending", name: "Lending" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center p-8 max-w-lg">
        <div className="flex justify-center mb-4">
          <AlertTriangle className="h-16 w-16 text-warning" />
        </div>
        <h1 className="text-6xl font-bold mb-4">404</h1>
        <div className="bg-muted/30 p-4 rounded-md mb-6">
          <p className="text-xl font-medium mb-2">{t("notFound.title")}</p>
          <p className="text-muted-foreground mb-2">
            {t("notFound.bodyBefore")}{" "}
            <span className="font-mono bg-muted/50 px-2 py-1 rounded">{location.pathname}</span>{" "}
            {t("notFound.bodyAfter")}
          </p>
          <p className="text-sm text-muted-foreground mb-2">
            URL: {window.location.href}
          </p>
        </div>

        <div className="mb-8">
          <h3 className="text-lg font-medium mb-2">{t("notFound.available")}</h3>
          <div className="text-sm text-muted-foreground grid grid-cols-2 gap-2">
            {availableRoutes.map((route) => (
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
              {t("notFound.goHome")}
            </Link>
          </Button>

          <Button onClick={handleForceReload} size="lg" variant="secondary" className="flex items-center gap-2">
            <RefreshCcw className="h-4 w-4" />
            {t("notFound.reload")}
          </Button>

          <Button asChild size="lg" variant="outline">
            <button onClick={() => navigate(-1)} className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              {t("common.back")}
            </button>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
