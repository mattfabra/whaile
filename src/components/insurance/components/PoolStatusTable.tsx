
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { InsurancePool } from "@/hooks/useInsurancePools";

interface PoolStatusTableProps {
  pools: InsurancePool[];
}

export const PoolStatusTable: React.FC<PoolStatusTableProps> = ({ pools }) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pool</TableHead>
          <TableHead>TVL</TableHead>
          <TableHead>APY</TableHead>
          <TableHead>Coverage Ratio</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {pools.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-6">
              Nenhum pool disponível no momento.
            </TableCell>
          </TableRow>
        ) : (
          pools.map((pool) => (
            <TableRow key={pool.id}>
              <TableCell className="font-medium">{pool.name}</TableCell>
              <TableCell>${pool.tvl.toLocaleString()}</TableCell>
              <TableCell className="text-green-600">{pool.apy.toFixed(2)}%</TableCell>
              <TableCell>{(pool.coverageRatio * 100).toFixed(2)}%</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
};
