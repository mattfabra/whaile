import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useAdvancedSecurity } from '@/hooks/useAdvancedSecurity';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import type { BlacklistedAddress } from '@/services/security/addressWhitelistService';

interface BlacklistManagerProps {
  onUpdate?: () => void;
}

export const BlacklistManager: React.FC<BlacklistManagerProps> = ({ onUpdate }) => {
  const { addToBlacklist, removeFromBlacklist, getBlacklist } = useAdvancedSecurity();
  const [addresses, setAddresses] = useState<BlacklistedAddress[]>([]);
  const [newAddress, setNewAddress] = useState('');
  const [newReason, setNewReason] = useState('');

  useEffect(() => {
    loadBlacklist();
  }, []);

  const loadBlacklist = () => {
    const list = getBlacklist();
    setAddresses(list);
  };

  const handleAdd = () => {
    if (!newAddress || !newReason) return;
    
    addToBlacklist(newAddress, newReason);
    setNewAddress('');
    setNewReason('');
    loadBlacklist();
    onUpdate?.();
  };

  const handleRemove = (address: string) => {
    removeFromBlacklist(address);
    loadBlacklist();
    onUpdate?.();
  };

  const getSourceBadge = (source: string) => {
    if (source === 'system') {
      return <Badge variant="destructive">System</Badge>;
    } else if (source === 'community') {
      return <Badge variant="outline">Community</Badge>;
    }
    return <Badge variant="secondary">User</Badge>;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          Blocked Addresses
        </CardTitle>
        <CardDescription>Manage your blacklist of blocked addresses</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add New Address */}
        <div className="space-y-4 p-4 border border-red-200 rounded-lg bg-red-50 dark:bg-red-950/20">
          <h3 className="font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Add Blocked Address
          </h3>
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label>Address</Label>
              <Input
                placeholder="0x..."
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Reason</Label>
              <Input
                placeholder="e.g., Phishing attempt"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
              />
            </div>
            <Button onClick={handleAdd} variant="destructive" className="gap-2">
              <Plus className="h-4 w-4" />
              Add to Blacklist
            </Button>
          </div>
        </div>

        {/* Address List */}
        <div className="space-y-2">
          <h3 className="font-semibold">Blacklisted Addresses ({addresses.length})</h3>
          {addresses.length === 0 ? (
            <p className="text-sm text-muted-foreground">No addresses blacklisted</p>
          ) : (
            <div className="space-y-2">
              {addresses.map((addr) => (
                <div
                  key={addr.address}
                  className="flex items-center justify-between p-3 border border-red-200 rounded-lg bg-red-50 dark:bg-red-950/20"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                      <p className="font-medium text-destructive dark:text-destructive">Blocked</p>
                      {getSourceBadge(addr.source)}
                    </div>
                    <p className="text-sm text-muted-foreground font-mono mt-1">{addr.address}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Reason: {addr.reason}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Added: {new Date(addr.addedAt).toLocaleDateString()}
                    </p>
                  </div>
                  {addr.source !== 'system' && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemove(addr.address)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
