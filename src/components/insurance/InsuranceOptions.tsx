
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

export const InsuranceOptions = () => {
  const navigate = useNavigate();

  return (
    <Card className="p-4">
      <h2 className="mb-4 text-2xl font-semibold">Insurance Options</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Button 
          className="w-full p-6 h-auto"
          variant="outline"
          onClick={() => navigate("/blockchain-insurance")}
        >
          <div className="text-left">
            <h3 className="text-lg font-semibold mb-2">Blockchain Insurance</h3>
            <p className="text-sm text-muted-foreground">
              Secure your crypto assets with blockchain-based insurance coverage
            </p>
          </div>
        </Button>
        <Button 
          className="w-full p-6 h-auto"
          variant="outline"
          onClick={() => navigate("/p2p-insurance")}
        >
          <div className="text-left">
            <h3 className="text-lg font-semibold mb-2">P2P Insurance</h3>
            <p className="text-sm text-muted-foreground">
              Join a peer-to-peer insurance pool for shared protection
            </p>
          </div>
        </Button>
      </div>
    </Card>
  );
};
