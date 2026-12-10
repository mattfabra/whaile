import React, { useState } from 'react';
import { Button, ButtonProps } from '@/components/ui/button';
import { Coins } from 'lucide-react';
import { AddFundsModal } from './AddFundsModal';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';

interface AddFundsButtonProps extends Omit<ButtonProps, 'onClick'> {
  label?: string;
  showIcon?: boolean;
}

export const AddFundsButton: React.FC<AddFundsButtonProps> = ({
  label,
  showIcon = true,
  className,
  variant = 'default',
  size = 'sm',
  ...rest
}) => {
  const { walletAddress, isAuthenticated } = useUnifiedWallet();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const resolvedLabel = label ?? t("funds.add");

  const handleClick = () => {
    if (!isAuthenticated || !walletAddress) {
      toast.error('Conecte sua carteira primeiro');
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <Button onClick={handleClick} variant={variant} size={size} className={className} {...rest}>
        {showIcon && <Coins className="h-4 w-4" />}
        <span className="text-xs">{resolvedLabel}</span>
      </Button>
      <AddFundsModal open={open} onOpenChange={setOpen} />
    </>
  );
};
