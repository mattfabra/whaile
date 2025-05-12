
import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/components/trading/utils/formatters";

interface PoolStatus {
  asset: string;
  totalValue: number;
  activeUsers: number;
  currentApy: number;
  utilization: number;
  availableLiquidity: number;
}

interface PoolStatusTableProps {
  pools: PoolStatus[];
}

export const PoolStatusTable: React.FC<PoolStatusTableProps> = ({ pools }) => {
  return (
    <Card className="p-4">
      <h3 className="text-lg font-semibold mb-4">Pool Status</h3>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ativo</TableHead>
              <TableHead>Total no Pool</TableHead>
              <TableHead>Usuários Ativos</TableHead>
              <TableHead>APY Atual</TableHead>
              <TableHead>Utilização (%)</TableHead>
              <TableHead>Liquidez Disponível</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pools.map((pool) => (
              <TableRow key={pool.asset}>
                <TableCell className="font-medium">{pool.asset}</TableCell>
                <TableCell>{formatCurrency(pool.totalValue, 0, "USD")}</TableCell>
                <TableCell>{pool.activeUsers}</TableCell>
                <TableCell className="text-green-500 font-medium">
                  {pool.currentApy.toFixed(1)}%
                </TableCell>
                <TableCell>
                  <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                    <div 
                      className="bg-primary h-2.5 rounded-full" 
                      style={{ width: `${pool.utilization}%` }}
                    ></div>
                  </div>
                  <span className="text-xs mt-1 block">{pool.utilization}%</span>
                </TableCell>
                <TableCell>{formatCurrency(pool.availableLiquidity, 0, "USD")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
