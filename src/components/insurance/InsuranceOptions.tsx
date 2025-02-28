
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Shield, Users } from "lucide-react";

export const InsuranceOptions = () => {
  const navigate = useNavigate();

  return (
    <Card className="p-6 border-2 border-muted bg-card">
      <h2 className="mb-4 text-2xl font-semibold text-foreground flex items-center">
        <Shield className="h-6 w-6 mr-2 text-primary" />
        Insurance Options
      </h2>
      
      <div className="grid gap-4 grid-cols-2">
        <Button 
          className="h-auto py-6 whitespace-normal text-sm flex flex-col items-center gap-3 bg-background hover:bg-muted border border-border"
          variant="outline"
          onClick={() => navigate("/blockchain-insurance")}
        >
          <Shield className="h-6 w-6 text-primary" />
          <span className="font-semibold">Blockchain Insurance</span>
        </Button>
        <Button 
          className="h-auto py-6 whitespace-normal text-sm flex flex-col items-center gap-3 bg-background hover:bg-muted border border-border"
          variant="outline"
          onClick={() => navigate("/p2p-insurance")}
        >
          <Users className="h-6 w-6 text-primary" />
          <span className="font-semibold">P2P Insurance</span>
        </Button>
      </div>
    </Card>
  );
};
