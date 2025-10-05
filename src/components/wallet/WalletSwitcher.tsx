import React, { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Check, ChevronDown } from "lucide-react";
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useLocalWallet } from '@/contexts/LocalWalletContext';
import { AlfredWalletDialog } from './AlfredWalletDialog';
import { toast } from 'sonner';

export const WalletSwitcher: React.FC = () => {
  const { walletType, switchWalletType, isExternalConnected } = useUnifiedWallet();
  const { hasWallet, isLocked } = useLocalWallet();
  const [showDialog, setShowDialog] = useState(false);
  const [dialogType, setDialogType] = useState<'switch-to-external' | 'switch-to-whaile'>('switch-to-external');

  const handleSwitchToExternal = () => {
    if (!isExternalConnected) {
      toast.error('Nenhuma carteira externa conectada');
      return;
    }
    setDialogType('switch-to-external');
    setShowDialog(true);
  };

  const handleSwitchToWhAiLe = () => {
    if (!hasWallet) {
      toast.error('Carteira WhAiLe não criada');
      return;
    }
    if (isLocked) {
      toast.error('Desbloqueie sua carteira WhAiLe primeiro');
      return;
    }
    setDialogType('switch-to-whaile');
    setShowDialog(true);
  };

  const handleConfirmSwitch = async () => {
    try {
      const newType = dialogType === 'switch-to-external' ? 'external' : 'whaile';
      await switchWalletType(newType);
      toast.success(`Usando ${newType === 'whaile' ? 'Wallet WhAiLe' : 'carteira externa'}`);
    } catch (error) {
      toast.error('Erro ao trocar carteira');
    }
  };

  const getWalletLabel = () => {
    if (walletType === 'whaile') return '🐳 Wallet WhAiLe';
    if (walletType === 'external') return '🦊 Carteira Externa';
    return 'Selecionar Carteira';
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <span className="text-xs">{getWalletLabel()}</span>
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Tipo de Carteira</DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            onClick={handleSwitchToWhAiLe}
            disabled={!hasWallet || isLocked}
            className="cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span>🐳 Wallet WhAiLe</span>
              {walletType === 'whaile' && <Check className="h-4 w-4" />}
            </div>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={handleSwitchToExternal}
            disabled={!isExternalConnected}
            className="cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span>🦊 Carteira Externa</span>
              {walletType === 'external' && <Check className="h-4 w-4" />}
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlfredWalletDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        type={dialogType}
        onConfirm={handleConfirmSwitch}
      />
    </>
  );
};
