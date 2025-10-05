import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Bot } from "lucide-react";

interface AlfredWalletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: 'welcome' | 'switch-to-external' | 'switch-to-whaile' | 'backup-warning';
  onConfirm?: () => void;
  onCancel?: () => void;
}

export const AlfredWalletDialog: React.FC<AlfredWalletDialogProps> = ({
  open,
  onOpenChange,
  type,
  onConfirm,
  onCancel
}) => {
  const getContent = () => {
    switch (type) {
      case 'welcome':
        return {
          title: 'Bem-vindo à WhAiLe! 🐳',
          description: 'Vou criar sua Wallet WhAiLe automaticamente. É uma carteira não-custodial segura que você controla 100%. Você poderá fazer backup da sua seed phrase e começar a operar imediatamente!',
          showCancel: false,
          confirmText: 'Continuar'
        };
      case 'switch-to-external':
        return {
          title: 'Conectar Carteira Externa',
          description: 'Você deseja usar sua carteira externa (MetaMask, TrustWallet, Ledger, etc.) para assinar transações em vez da carteira WhAiLe? Todas as operações (swap, staking, lending, seguros) usarão a carteira externa.',
          showCancel: true,
          confirmText: 'Sim, usar carteira externa',
          cancelText: 'Cancelar'
        };
      case 'switch-to-whaile':
        return {
          title: 'Voltar para Wallet WhAiLe',
          description: 'Você deseja voltar a usar a Wallet WhAiLe para suas transações? Todas as operações voltarão a usar sua carteira WhAiLe.',
          showCancel: true,
          confirmText: 'Sim, usar WhAiLe',
          cancelText: 'Cancelar'
        };
      case 'backup-warning':
        return {
          title: '⚠️ Faça Backup da Sua Seed Phrase!',
          description: 'Sua seed phrase é a ÚNICA forma de recuperar sua carteira. Anote essas 12 palavras em um lugar seguro e NUNCA compartilhe com ninguém. Se você perder essas palavras, perderá acesso aos seus fundos permanentemente.',
          showCancel: false,
          confirmText: 'Entendi, fazer backup agora'
        };
      default:
        return {
          title: '',
          description: '',
          showCancel: false,
          confirmText: 'OK'
        };
    }
  };

  const content = getContent();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Bot className="h-6 w-6 text-primary" />
            <DialogTitle>Alfred AI</DialogTitle>
          </div>
          <DialogTitle className="text-xl">{content.title}</DialogTitle>
          <DialogDescription className="text-base pt-2">
            {content.description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex gap-2 sm:justify-end">
          {content.showCancel && (
            <Button
              variant="outline"
              onClick={() => {
                onCancel?.();
                onOpenChange(false);
              }}
            >
              {content.cancelText}
            </Button>
          )}
          <Button
            onClick={() => {
              onConfirm?.();
              onOpenChange(false);
            }}
          >
            {content.confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
