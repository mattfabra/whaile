import React from 'react';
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

export const WalletSwitcher: React.FC = () => {
  const { walletType, isExternalConnected } = useUnifiedWallet();

  const getWalletLabel = () => {
    if (walletType === 'external') return '🔗 Carteira Externa';
    return 'Selecionar Carteira';
  };

  // Only show switcher if connected
  if (!isExternalConnected) return null;

  return (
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
        
        <DropdownMenuItem className="cursor-pointer">
          <div className="flex items-center justify-between w-full">
            <span>🔗 Carteira Externa</span>
            {walletType === 'external' && <Check className="h-4 w-4" />}
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
