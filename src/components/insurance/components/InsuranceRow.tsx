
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
  
  const handleRenew = () => {
    onRenew(position.id);
  };
  
  const handleCancel = () => {
    onWithdraw(position.id);
  };
  
  // Verifica se o NFT está disponível
  const hasNft = position.nftId && position.nftId.length > 0;
  
  // Verifica se o usuário pode visualizar o NFT (se existir)
  const handleViewNft = () => {
    if (hasNft) {
      toast({
        title: "NFT do Seguro",
        description: `Visualizando NFT #${position.nftId}`,
      });
      // Aqui você abriria um modal com o NFT ou navegaria para uma página de detalhes
    }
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
      <TableCell>{formatCurrency(position.coverageAmount)}</TableCell>
      <TableCell>
        <div>
          {formatCurrency(position.premium)}
          {position.type === "p2p" && position.apy && (
            <div className="text-xs text-green-500 mt-1">
              APY: {position.apy}% 
              <span className="ml-1">
                (+{formatCurrency(position.yield || 0)})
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
          {hasNft && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs ml-1 h-6"
              onClick={handleViewNft}
            >
              NFT
            </Button>
          )}
        </div>
      </TableCell>
      <TableCell className="space-x-1 text-right">
        <Button 
          variant="outline" 
          size="sm" 
          className="text-xs"
          onClick={handleRenew}
        >
          Renovar
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          className="text-xs"
          onClick={handleCancel}
        >
          {position.type === "p2p" ? "Resgatar" : "Cancelar"}
        </Button>
      </TableCell>
    </TableRow>
  );
};
