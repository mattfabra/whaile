import React, { useState } from 'react';
import { Button, ButtonProps } from '@/components/ui/button';
import { Banknote } from 'lucide-react';
import { WithdrawFundsModal } from './WithdrawFundsModal';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';

interface WithdrawFundsButtonProps extends Omit<ButtonProps, 'onClick'> {
  label?: string;
  showIcon?: boolean;
}

export const WithdrawFundsButton: React.FC<WithdrawFundsButtonProps> = ({
  label,
  showIcon = true,
  className,
  variant = 'outline',
  size = 'sm',
  ...rest
}) => {
  const { walletAddress, isAuthenticated } = useUnifiedWallet();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const resolvedLabel = label ?? t("funds.withdrawBrl");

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
        {showIcon && <Banknote className="h-4 w-4" />}
        <span className="text-xs">{resolvedLabel}</span>
      </Button>
      <WithdrawFundsModal open={open} onOpenChange={setOpen} />
    </>
  );
};
