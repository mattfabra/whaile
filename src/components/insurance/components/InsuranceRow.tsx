
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { InsurancePosition } from "@/hooks/insurance";
import { formatCurrency } from "@/lib/utils";
import { InsuranceTypeIcon } from "./InsuranceTypeIcon";
import { StatusIcon } from "./StatusIcon";
import { useState } from "react";

interface InsuranceRowProps {
  position: InsurancePosition;
  onRenew: (id: string) => void;
  onWithdraw: (id: string) => void;
}

export const InsuranceRow = ({
  position,
  onRenew,
  onWithdraw,
}: InsuranceRowProps) => {
  const [isLoading, setIsLoading] = useState(false);
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  const handleAction = async (action: "renew" | "withdraw") => {
    setIsLoading(true);
    try {
      if (action === "renew") {
        await onRenew(position.id);
      } else {
        await onWithdraw(position.id);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Get information about position type
  const getTypeLabel = () => {
    switch (position.type) {
      case "blockchain":
        return "Blockchain";
      case "p2p":
        return "P2P Pool";
      case "full":
        return "Full Pack";
      default:
        return "Unknown";
    }
  };

  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-1">
          <InsuranceTypeIcon type={position.type} />
          <span>{getTypeLabel()}</span>
        </div>
      </TableCell>
      <TableCell className="font-mono text-xs">
        {position.id.length > 12
          ? `${position.id.slice(0, 6)}...${position.id.slice(-4)}`
          : position.id}
      </TableCell>
      <TableCell>{formatCurrency(position.coverageAmount)}</TableCell>
      <TableCell>{formatCurrency(position.premium)}</TableCell>
      <TableCell>
        <div className="text-xs whitespace-nowrap">
          {formatDate(position.startDate)} - {formatDate(position.endDate)}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          <StatusIcon status={position.status} />
          <span className="capitalize">{position.status}</span>
        </div>
      </TableCell>
      <TableCell className="text-right space-x-1">
        {position.type === "p2p" ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleAction("withdraw")}
            disabled={isLoading}
          >
            Resgatar
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleAction("renew")}
            disabled={isLoading}
          >
            Renovar
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
};
