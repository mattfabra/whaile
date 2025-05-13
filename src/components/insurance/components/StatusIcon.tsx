
import { Check, Clock, X, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusIconProps {
  status: "active" | "expired" | "pending" | "paid";
  className?: string;
}

export const StatusIcon = ({ status, className }: StatusIconProps) => {
  switch (status) {
    case "active":
      return <Check className={cn("text-green-500", className)} size={16} />;
    case "expired":
      return <X className={cn("text-red-500", className)} size={16} />;
    case "pending":
      return <Clock className={cn("text-amber-500", className)} size={16} />;
    case "paid":
      return <AlertTriangle className={cn("text-blue-500", className)} size={16} />;
    default:
      return null;
  }
};
