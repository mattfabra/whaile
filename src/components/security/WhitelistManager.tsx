import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useAdvancedSecurity } from '@/hooks/useAdvancedSecurity';
import { Plus, Trash2, FileDown, FileUp } from 'lucide-react';
import type { WhitelistedAddress } from '@/services/security/addressWhitelistService';

interface WhitelistManagerProps {
  onUpdate?: () => void;
}

export const WhitelistManager: React.FC<WhitelistManagerProps> = ({ onUpdate }) => {
  const { addToWhitelist, removeFromWhitelist, getWhitelist } = useAdvancedSecurity();
  const [addresses, setAddresses] = useState<WhitelistedAddress[]>([]);
  const [newAddress, setNewAddress] = useState('');
  const [newName, setNewName] = useState('');
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    loadWhitelist();
  }, []);

  const loadWhitelist = () => {
    const list = getWhitelist();
    setAddresses(list);
  };

  const handleAdd = () => {
    if (!newAddress || !newName) return;
    
    const success = addToWhitelist(newAddress, newName, newNote);
    if (success) {
      setNewAddress('');
      setNewName('');
      setNewNote('');
      loadWhitelist();
      onUpdate?.();
    }
  };

  const handleRemove = (address: string) => {
    removeFromWhitelist(address);
    loadWhitelist();
    onUpdate?.();
  };

  const handleExport = () => {
    const data = JSON.stringify(addresses, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'whitelist.json';
    a.click();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Trusted Addresses</CardTitle>
        <CardDescription>Manage your whitelist of trusted addresses</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add New Address */}
        <div className="space-y-4 p-4 border rounded-lg">
          <h3 className="font-semibold">Add New Address</h3>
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
              <Label>Name</Label>
              <Input
                placeholder="e.g., Uniswap Router"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Note (Optional)</Label>
              <Input
                placeholder="Additional notes..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
              />
            </div>
            <Button onClick={handleAdd} className="gap-2">
              <Plus className="h-4 w-4" />
              Add to Whitelist
            </Button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport} className="gap-2">
            <FileDown className="h-4 w-4" />
            Export
          </Button>
        </div>

        {/* Address List */}
        <div className="space-y-2">
          <h3 className="font-semibold">Whitelisted Addresses ({addresses.length})</h3>
          {addresses.length === 0 ? (
            <p className="text-sm text-muted-foreground">No addresses whitelisted yet</p>
          ) : (
            <div className="space-y-2">
              {addresses.map((addr) => (
                <div
                  key={addr.address}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{addr.name}</p>
                      <Badge variant="secondary">Trusted</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground font-mono">{addr.address}</p>
                    {addr.note && (
                      <p className="text-xs text-muted-foreground mt-1">{addr.note}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemove(addr.address)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
