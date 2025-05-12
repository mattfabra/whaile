
import {
  Table,
  TableBody,
} from "@/components/ui/table";
import { InsuranceTableHeader } from "./InsuranceTableHeader";
import { InsuranceRow } from "./InsuranceRow";
import { InsurancePosition } from "@/hooks/insurance/types/insuranceTypes";

type InsuranceTableProps = {
  positions: InsurancePosition[];
  onRenew: (id: string) => void;
  onWithdraw: (id: string) => void;
};

export const InsuranceTable = ({
  positions,
  onRenew,
  onWithdraw,
}: InsuranceTableProps) => {
  return (
    <div className="overflow-x-auto">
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
