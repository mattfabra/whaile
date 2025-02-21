
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Shield, Users } from "lucide-react";

export const InsuranceOptions = () => {
  const navigate = useNavigate();

  return (
    <Card className="p-4">
      <h2 className="mb-4 text-2xl font-semibold">Insurance Options</h2>
      <div className="grid gap-4 grid-cols-2">
        <Button 
          className="h-auto py-3"
          variant="outline"
          onClick={() => navigate("/blockchain-insurance")}
        >
          <Shield className="mr-2 h-4 w-4" />
          Blockchain Insurance
        </Button>
        <Button 
          className="h-auto py-3"
          variant="outline"
          onClick={() => navigate("/p2p-insurance")}
        >
          <Users className="mr-2 h-4 w-4" />
          P2P Insurance
        </Button>
      </div>
    </Card>
  );
};
