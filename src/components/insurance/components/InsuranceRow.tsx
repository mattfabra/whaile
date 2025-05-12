
import { Button } from "@/components/ui/button";
import { TableRow, TableCell } from "@/components/ui/table";
import { InsuranceTypeIcon } from "./InsuranceTypeIcon";
import { StatusIcon } from "./StatusIcon";
import { formatDate } from "../utils/dateFormatter";
import { InsurancePosition } from "@/hooks/insurance/types/insuranceTypes";
import { formatCurrency } from "@/components/trading/utils/formatters";
import { useToast } from "@/hooks/use-toast";

type InsuranceRowProps = {
  position: InsurancePosition;
  onRenew: (id: string) => void;
  onWithdraw: (id: string) => void;
};

export const InsuranceRow = ({
  position,
  onRenew,
  onWithdraw,
}: InsuranceRowProps) => {
  const { toast } = useToast();
  
  const handleRenew = (id: string) => {
    onRenew(id);
    toast({
      title: "Renovation requested",
      description: `Policy ${id} renewal in progress`
    });
  };
  
  const handleWithdraw = (id: string) => {
    onWithdraw(id);
    toast({
      title: "Withdrawal requested",
      description: `Processing withdrawal for position ${id}`
    });
  };
  
  return (
    <TableRow key={position.id}>
      <TableCell>
        <div className="flex items-center gap-1">
          <InsuranceTypeIcon type={position.type} />
          <span className="text-xs capitalize hidden sm:inline">
            {position.type === "p2p" ? "P2P" : 
             position.type === "blockchain" ? "Blockchain" : 
             "Full Pack"}
          </span>
        </div>
      </TableCell>
      <TableCell className="font-mono text-xs">{position.id}</TableCell>
      <TableCell>{formatCurrency(position.coverageAmount, 2, "USD")}</TableCell>
      <TableCell>
        <div>
          {formatCurrency(position.premium, 2, "USD")}
          {position.type === "p2p" && position.apy && (
            <div className="text-xs text-green-500 mt-1">
              APY: {position.apy}% 
              <span className="ml-1">
                (+{formatCurrency(position.yield || 0, 2, "USD")})
              </span>
            </div>
          )}
        </div>
      </TableCell>
      <TableCell className="text-xs">
        {formatDate(position.startDate)} - {formatDate(position.endDate)}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          <StatusIcon status={position.status} />
          <span className="text-xs capitalize">
            {position.status}
          </span>
        </div>
      </TableCell>
      <TableCell className="space-x-1 text-right">
        <Button 
          variant="outline" 
          size="sm" 
          className="text-xs"
          onClick={() => handleRenew(position.id)}
        >
          Renovar
        </Button>
        {position.type === "p2p" && (
          <Button 
            variant="outline" 
            size="sm" 
            className="text-xs"
            onClick={() => handleWithdraw(position.id)}
          >
            Resgatar
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
};
