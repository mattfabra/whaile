
import {
  Table,
  TableBody,
} from "@/components/ui/table";
import { InsurancePosition } from "@/hooks/insurance";
import { InsuranceRow } from "./InsuranceRow";
import { InsuranceTableHeader } from "./InsuranceTableHeader";

interface InsuranceTableProps {
  positions: InsurancePosition[];
  onRenew: (id: string) => void;
  onWithdraw: (id: string) => void;
}

export const InsuranceTable = ({ 
  positions,
  onRenew,
  onWithdraw
}: InsuranceTableProps) => {
  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <InsuranceTableHeader />
        <TableBody>
          {positions.map((position) => (
            <InsuranceRow
              key={position.id}
              position={position}
              onRenew={onRenew}
              onWithdraw={onWithdraw}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
