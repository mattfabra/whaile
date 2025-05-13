
import { Check, X } from "lucide-react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const CoverageComparisonTable = () => {
  const coverageTypes = [
    { risk: "Smart Contracts", blockchain: true, p2p: false, full: true },
    { risk: "Atrasos de Voo", blockchain: true, p2p: false, full: true },
    { risk: "Insolvência de Exchanges", blockchain: false, p2p: true, full: true },
    { risk: "Perda de Chaves Privadas", blockchain: false, p2p: true, full: true },
    { risk: "Riscos de Trading", blockchain: false, p2p: true, full: true },
  ];

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">Tabela Comparativa de Cobertura</h3>
      <Table>
        <TableCaption>
          Compare os tipos de cobertura disponíveis em cada plano
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[200px]">Tipo de Risco</TableHead>
            <TableHead className="text-center">Blockchain</TableHead>
            <TableHead className="text-center">P2P</TableHead>
            <TableHead className="text-center">Full Coverage</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {coverageTypes.map((type) => (
            <TableRow key={type.risk}>
              <TableCell>{type.risk}</TableCell>
              <TableCell className="text-center">
                {type.blockchain ? (
                  <Check className="h-4 w-4 text-green-500 mx-auto" />
                ) : (
                  <X className="h-4 w-4 text-red-400 mx-auto" />
                )}
              </TableCell>
              <TableCell className="text-center">
                {type.p2p ? (
                  <Check className="h-4 w-4 text-green-500 mx-auto" />
                ) : (
                  <X className="h-4 w-4 text-red-400 mx-auto" />
                )}
              </TableCell>
              <TableCell className="text-center">
                {type.full ? (
                  <Check className="h-4 w-4 text-green-500 mx-auto" />
                ) : (
                  <X className="h-4 w-4 text-red-400 mx-auto" />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
