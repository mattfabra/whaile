import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Fingerprint, Shield, Eye, Scan } from 'lucide-react';
import { useMobile } from '@/contexts/MobileContext';
import { useToast } from '@/components/ui/use-toast';

interface BiometricAuthProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  onCancel: () => void;
}

export const BiometricAuth: React.FC<BiometricAuthProps> = ({
  open,
  onOpenChange,
  onSuccess,
  onCancel
}) => {
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [biometricType, setBiometricType] = useState<'fingerprint' | 'face' | 'none'>('none');
  const { isNative, hapticFeedback } = useMobile();
  const { toast } = useToast();

  useEffect(() => {
    if (open && isNative) {
      // Simulate biometric detection
      const types = ['fingerprint', 'face'];
      setBiometricType(types[Math.floor(Math.random() * types.length)] as 'fingerprint' | 'face');
    }
  }, [open, isNative]);

  const handleBiometricAuth = async () => {
    setIsAuthenticating(true);
    await hapticFeedback();
    
    try {
      // Simulate biometric authentication
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // 90% success rate for demo
      if (Math.random() > 0.1) {
        await hapticFeedback();
        toast({
          title: "Authentication Successful",
          description: "Biometric authentication completed",
        });
        onSuccess();
      } else {
        throw new Error('Authentication failed');
      }
    } catch (error) {
      toast({
        title: "Authentication Failed",
        description: "Please try again or use alternative method",
        variant: "destructive"
      });
    } finally {
      setIsAuthenticating(false);
    }
  };

  const getBiometricIcon = () => {
    switch (biometricType) {
      case 'fingerprint':
        return <Fingerprint className="h-16 w-16 text-primary animate-pulse" />;
      case 'face':
        return <Scan className="h-16 w-16 text-primary animate-pulse" />;
      default:
        return <Shield className="h-16 w-16 text-primary" />;
    }
  };

  const getBiometricText = () => {
    switch (biometricType) {
      case 'fingerprint':
        return 'Touch the fingerprint sensor';
      case 'face':
        return 'Look at the camera for Face ID';
      default:
        return 'Biometric authentication required';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center">Secure Authentication</DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col items-center space-y-6 py-6">
          {getBiometricIcon()}
          
          <div className="text-center space-y-2">
            <h3 className="text-lg font-medium">
              {isAuthenticating ? 'Authenticating...' : 'Authentication Required'}
            </h3>
            <p className="text-sm text-muted-foreground">
              {isAuthenticating ? 'Please wait...' : getBiometricText()}
            </p>
          </div>

          <div className="flex space-x-3 w-full">
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={isAuthenticating}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBiometricAuth}
              disabled={isAuthenticating}
              className="flex-1"
            >
              {isAuthenticating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Authenticating
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4 mr-2" />
                  Authenticate
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};