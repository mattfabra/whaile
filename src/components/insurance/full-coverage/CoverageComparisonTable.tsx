
import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CheckCircle, XCircle } from "lucide-react";

export const CoverageComparisonTable: React.FC = () => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tipo de Risco</TableHead>
          <TableHead className="w-[100px] text-center">Blockchain</TableHead>
          <TableHead className="w-[100px] text-center">P2P</TableHead>
          <TableHead className="w-[100px] text-center">Full Coverage</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Smart Contracts</TableCell>
          <TableCell className="text-center">
            <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
          </TableCell>
          <TableCell className="text-center">
            <XCircle className="h-4 w-4 text-red-500 mx-auto" />
          </TableCell>
          <TableCell className="text-center">
            <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Atrasos de Voo</TableCell>
          <TableCell className="text-center">
            <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
          </TableCell>
          <TableCell className="text-center">
            <XCircle className="h-4 w-4 text-red-500 mx-auto" />
          </TableCell>
          <TableCell className="text-center">
            <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Insolvência de Exchanges</TableCell>
          <TableCell className="text-center">
            <XCircle className="h-4 w-4 text-red-500 mx-auto" />
          </TableCell>
          <TableCell className="text-center">
            <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
          </TableCell>
          <TableCell className="text-center">
            <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Perda de Chaves Privadas</TableCell>
          <TableCell className="text-center">
            <XCircle className="h-4 w-4 text-red-500 mx-auto" />
          </TableCell>
          <TableCell className="text-center">
            <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
          </TableCell>
          <TableCell className="text-center">
            <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
};
