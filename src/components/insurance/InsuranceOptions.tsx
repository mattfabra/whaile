
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Shield, Users, FileText, Landmark, Wallet } from "lucide-react";

export const InsuranceOptions = () => {
  const navigate = useNavigate();

  return (
    <Card className="p-6 border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-white">
      <h2 className="mb-4 text-2xl font-semibold text-indigo-800 flex items-center">
        <Shield className="h-6 w-6 mr-2 text-indigo-600" />
        Insurance Options
      </h2>
      
      <p className="text-muted-foreground mb-6">
        Protect your crypto assets with our comprehensive insurance solutions. 
        Choose the option that best suits your needs.
      </p>
      
      <div className="grid gap-4 grid-cols-2">
        <Button 
          className="h-auto py-6 whitespace-normal text-sm flex flex-col items-center gap-3 bg-indigo-100 text-indigo-800 hover:bg-indigo-200 border border-indigo-200"
          variant="outline"
          onClick={() => navigate("/blockchain-insurance")}
        >
          <Shield className="h-6 w-6 text-indigo-600" />
          <span className="font-semibold">Blockchain Insurance</span>
          <span className="text-xs text-center">Protect against smart contract failures & protocol hacks</span>
        </Button>
        <Button 
          className="h-auto py-6 whitespace-normal text-sm flex flex-col items-center gap-3 bg-indigo-100 text-indigo-800 hover:bg-indigo-200 border border-indigo-200"
          variant="outline"
          onClick={() => navigate("/p2p-insurance")}
        >
          <Users className="h-6 w-6 text-indigo-600" />
          <span className="font-semibold">P2P Insurance</span>
          <span className="text-xs text-center">Community-driven protection with shared risk pools</span>
        </Button>
      </div>
      
      <div className="mt-4 grid gap-4 grid-cols-3">
        <Card className="p-3 border border-indigo-100 bg-white flex flex-col items-center text-center">
          <FileText className="h-5 w-5 text-indigo-600 mb-2" />
          <span className="text-xs font-medium">Coverage Details</span>
        </Card>
        <Card className="p-3 border border-indigo-100 bg-white flex flex-col items-center text-center">
          <Landmark className="h-5 w-5 text-indigo-600 mb-2" />
          <span className="text-xs font-medium">Claims Process</span>
        </Card>
        <Card className="p-3 border border-indigo-100 bg-white flex flex-col items-center text-center">
          <Wallet className="h-5 w-5 text-indigo-600 mb-2" />
          <span className="text-xs font-medium">Premium Calculator</span>
        </Card>
      </div>
    </Card>
  );
};
