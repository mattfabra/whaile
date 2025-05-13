
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InsurancePool } from "@/hooks/useInsurancePools";
import { formatCurrency } from "@/lib/utils";

interface PoolStatusTableProps {
  pools: InsurancePool[];
}

export const PoolStatusTable = ({ pools }: PoolStatusTableProps) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Pool</TableHead>
            <TableHead className="text-right">Total Value</TableHead>
            <TableHead className="text-right">Contributors</TableHead>
            <TableHead className="text-right">Claims Paid</TableHead>
            <TableHead className="text-right">APY</TableHead>
            <TableHead className="text-right">Risk Score</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pools.map((pool) => (
            <TableRow key={pool.id}>
              <TableCell className="font-medium">{pool.name}</TableCell>
              <TableCell className="text-right">
                {formatCurrency(pool.totalValue)}
              </TableCell>
              <TableCell className="text-right">{pool.activeContributors}</TableCell>
              <TableCell className="text-right">{pool.claimsPaid}</TableCell>
              <TableCell className="text-right">{pool.averageAPY}%</TableCell>
              <TableCell className="text-right">
                <span 
                  className={
                    pool.riskScore <= 3
                      ? "text-green-500"
                      : pool.riskScore <= 6
                      ? "text-amber-500"
                      : "text-red-500"
                  }
                >
                  {pool.riskScore}/10
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
