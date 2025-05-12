
import { Check, Clock } from "lucide-react";

type StatusIconProps = {
  status: string;
};

export const StatusIcon = ({ status }: StatusIconProps) => {
  switch (status) {
    case "active":
      return <Check className="h-4 w-4 text-green-500" />;
    case "pending":
      return <Clock className="h-4 w-4 text-amber-500" />;
    default:
      return null;
  }
};
