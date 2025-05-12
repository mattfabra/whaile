
import { Shield, Users, Package } from "lucide-react";

type InsuranceTypeIconProps = {
  type: string;
};

export const InsuranceTypeIcon = ({ type }: InsuranceTypeIconProps) => {
  switch (type) {
    case "blockchain":
      return <Shield className="h-4 w-4 text-primary" />;
    case "p2p":
      return <Users className="h-4 w-4 text-indigo-500" />;
    case "full":
      return <Package className="h-4 w-4 text-amber-500" />;
    default:
      return <Shield className="h-4 w-4" />;
  }
};
