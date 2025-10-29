import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Users, Loader2, CheckCircle2 } from 'lucide-react';
import { ethers } from 'ethers';

interface DelegationPanelProps {
  address: string | null;
  currentDelegate: string;
  votingPower: string;
  onDelegate: (delegatee: string) => Promise<void>;
  isLoading: boolean;
}

export const DelegationPanel = ({
  address,
  currentDelegate,
  votingPower,
  onDelegate,
  isLoading
}: DelegationPanelProps) => {
  const [delegatee, setDelegatee] = useState('');

  const isDelegated = currentDelegate !== ethers.ZeroAddress;
  const isDelegatedToSelf = address && currentDelegate.toLowerCase() === address.toLowerCase();

  const handleDelegate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!delegatee || !ethers.isAddress(delegatee)) {
      return;
    }

    await onDelegate(delegatee);
    setDelegatee('');
  };

  const handleDelegateToSelf = async () => {
    if (!address) return;
    await onDelegate(address);
  };

  return (
    <Card className="p-6 space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Users className="h-5 w-5" />
          <h3 className="text-lg font-semibold">Delegação de Votos</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Delegue seus votos para participar do processo de governance
        </p>
      </div>

      {/* Current Delegation Status */}
      <div className="space-y-3">
        <div className="p-4 bg-muted rounded-lg space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Status de Delegação</span>
            <Badge variant={isDelegated ? 'default' : 'secondary'}>
              {isDelegated ? 'Delegado' : 'Não Delegado'}
            </Badge>
          </div>

          {isDelegated && (
            <>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Delegado para</span>
                <span className="text-sm font-mono">
                  {isDelegatedToSelf ? (
                    <Badge variant="outline">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Você mesmo
                    </Badge>
                  ) : (
                    `${currentDelegate.slice(0, 6)}...${currentDelegate.slice(-4)}`
                  )}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Voting Power</span>
                <span className="text-sm font-semibold">
                  {parseFloat(votingPower).toFixed(2)} WHAI
                </span>
              </div>
            </>
          )}
        </div>

        {!isDelegated && (
          <div className="p-4 border-2 border-dashed border-yellow-600/50 rounded-lg bg-yellow-600/5">
            <p className="text-sm text-yellow-600 dark:text-yellow-500">
              <strong>Atenção:</strong> Você precisa delegar seus votos (mesmo para si mesmo) antes de poder votar ou criar propostas.
            </p>
          </div>
        )}
      </div>

      {/* Delegate to Self Button */}
      {!isDelegatedToSelf && (
        <Button
          variant="outline"
          onClick={handleDelegateToSelf}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Delegando...
            </>
          ) : (
            <>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Delegar para Mim Mesmo
            </>
          )}
        </Button>
      )}

      {/* Delegate to Another Address */}
      <form onSubmit={handleDelegate} className="space-y-4">
        <div>
          <Label htmlFor="delegatee">Delegar para Outro Endereço</Label>
          <Input
            id="delegatee"
            value={delegatee}
            onChange={(e) => setDelegatee(e.target.value)}
            placeholder="0x..."
            disabled={isLoading}
          />
          <p className="text-xs text-muted-foreground mt-1">
            Digite o endereço para quem deseja delegar seu voting power
          </p>
        </div>

        <Button
          type="submit"
          variant="default"
          disabled={isLoading || !delegatee || !ethers.isAddress(delegatee)}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Delegando...
            </>
          ) : (
            'Delegar Votos'
          )}
        </Button>
      </form>

      {/* Info Box */}
      <div className="text-xs text-muted-foreground space-y-1 p-3 bg-muted/50 rounded-lg">
        <p><strong>Como funciona:</strong></p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>Delegue seus votos para você mesmo ou outro endereço</li>
          <li>O voting power é baseado no saldo de WHAI tokens</li>
          <li>Você pode mudar a delegação a qualquer momento</li>
          <li>A delegação não transfere seus tokens</li>
        </ul>
      </div>
    </Card>
  );
};
