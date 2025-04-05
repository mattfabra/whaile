
import React from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Lock, 
  Fingerprint,
  Key,
  Pin,
  X,
  Check
} from "lucide-react";
import { ProfileOption } from "../profile/ProfileOption";
import { useUserProfile } from "../hooks/useUserProfile";

interface SecurityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SecurityDialog: React.FC<SecurityDialogProps> = ({ open, onOpenChange }) => {
  const { 
    userData,
    newTrustedAddress,
    setNewTrustedAddress,
    handleBiometricsToggle,
    handlePinToggle,
    handleTwoFAToggle,
    handleAddTrustedAddress,
    handleRemoveTrustedAddress
  } = useUserProfile();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <div>
          <ProfileOption 
            icon={<Lock className="h-5 w-5" />}
            label="Security"
          />
        </div>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Security & Authentication</DialogTitle>
          <DialogDescription>
            Configure your security preferences
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex gap-3 items-center">
              <Fingerprint className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium">Biometric Authentication</p>
                <p className="text-sm text-muted-foreground">Use fingerprint or face recognition</p>
              </div>
            </div>
            <Button 
              variant={userData.useBiometrics ? "default" : "outline"}
              size="sm"
              onClick={handleBiometricsToggle}
            >
              {userData.useBiometrics ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
            </Button>
          </div>
          
          <div className="flex justify-between items-center">
            <div className="flex gap-3 items-center">
              <Pin className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium">PIN Protection</p>
                <p className="text-sm text-muted-foreground">Secure access with a PIN code</p>
              </div>
            </div>
            <Button 
              variant={userData.usePin ? "default" : "outline"}
              size="sm"
              onClick={handlePinToggle}
            >
              {userData.usePin ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
            </Button>
          </div>
          
          <div className="flex justify-between items-center">
            <div className="flex gap-3 items-center">
              <Key className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium">Two-Factor Authentication</p>
                <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
              </div>
            </div>
            <Button 
              variant={userData.use2FA ? "default" : "outline"}
              size="sm"
              onClick={handleTwoFAToggle}
            >
              {userData.use2FA ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
            </Button>
          </div>
          
          <div className="pt-2 border-t">
            <p className="font-medium mb-2">Trusted Addresses</p>
            <div className="space-y-2">
              {userData.trustedAddresses.map((address, idx) => (
                <div key={idx} className="flex justify-between items-center p-2 bg-background/50 rounded-md">
                  <p className="text-sm truncate max-w-[200px]">{address}</p>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => handleRemoveTrustedAddress(address)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="flex gap-2">
                <Input 
                  placeholder="Enter wallet address" 
                  value={newTrustedAddress}
                  onChange={(e) => setNewTrustedAddress(e.target.value)}
                />
                <Button onClick={handleAddTrustedAddress}>Add</Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
