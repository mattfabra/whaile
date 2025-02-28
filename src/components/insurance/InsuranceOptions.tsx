
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Shield, Users } from "lucide-react";

export const InsuranceOptions = () => {
  const navigate = useNavigate();

  return (
    <Card className="p-6 border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-white">
      <h2 className="mb-4 text-2xl font-semibold text-indigo-800 flex items-center">
        <Shield className="h-6 w-6 mr-2 text-indigo-600" />
        Insurance Options
      </h2>
      
      <div className="grid gap-4 grid-cols-2">
        <Button 
          className="h-auto py-6 whitespace-normal text-sm flex flex-col items-center gap-3 bg-background hover:bg-indigo-200 border border-indigo-200"
          variant="outline"
          onClick={() => navigate("/blockchain-insurance")}
        >
          <Shield className="h-6 w-6 text-indigo-600" />
          <span className="font-semibold">Blockchain Insurance</span>
        </Button>
        <Button 
          className="h-auto py-6 whitespace-normal text-sm flex flex-col items-center gap-3 bg-background hover:bg-indigo-200 border border-indigo-200"
          variant="outline"
          onClick={() => navigate("/p2p-insurance")}
        >
          <Users className="h-6 w-6 text-indigo-600" />
          <span className="font-semibold">P2P Insurance</span>
        </Button>
      </div>
    </Card>
  );
};
