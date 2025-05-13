
import { Shield, Users, Package } from "lucide-react";
import { cn } from "@/lib/utils";

interface InsuranceTypeIconProps {
  type: "blockchain" | "p2p" | "full";
  className?: string;
  size?: number;
}

export const InsuranceTypeIcon = ({
  type,
  className,
  size = 16,
}: InsuranceTypeIconProps) => {
  switch (type) {
    case "blockchain":
      return <Shield className={cn("text-primary", className)} size={size} />;
    case "p2p":
      return <Users className={cn("text-indigo-500", className)} size={size} />;
    case "full":
      return <Package className={cn("text-amber-500", className)} size={size} />;
    default:
      return <Shield className={className} size={size} />;
  }
};
