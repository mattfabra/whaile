import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, X, Loader2 } from 'lucide-react';
import { governanceContractService } from '@/services/contracts/governanceContractService';
import { ethers } from 'ethers';

interface ProposalAction {
  target: string;
  value: string;
  functionSignature: string;
  args: string[];
}

interface ProposalCreationFormProps {
  onSubmit: (targets: string[], values: bigint[], calldatas: string[], description: string) => Promise<void>;
  isLoading: boolean;
  votingPower: string;
  threshold: string;
}

const ACTION_TEMPLATES = {
  treasury: {
    label: 'Transferência da Treasury',
    signature: 'function transfer(address to, uint256 amount)',
    fields: ['Endereço Destino', 'Quantidade (em ETH)']
  },
  parameter: {
    label: 'Alterar Parâmetro',
    signature: 'function setParameter(bytes32 key, uint256 value)',
    fields: ['Nome do Parâmetro', 'Novo Valor']
  },
  pool: {
    label: 'Adicionar/Modificar Pool',
    signature: 'function setPool(uint256 pid, uint256 allocPoint, bool withUpdate)',
    fields: ['Pool ID', 'Allocation Points', 'With Update (true/false)']
  },
  custom: {
    label: 'Ação Customizada',
    signature: '',
    fields: []
  }
};

export const ProposalCreationForm = ({ onSubmit, isLoading, votingPower, threshold }: ProposalCreationFormProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [actions, setActions] = useState<ProposalAction[]>([
    { target: '', value: '0', functionSignature: '', args: [] }
  ]);

  const canCreateProposal = parseFloat(votingPower) >= parseFloat(threshold);

  const addAction = () => {
    setActions([...actions, { target: '', value: '0', functionSignature: '', args: [] }]);
  };

  const removeAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const updateAction = (index: number, field: keyof ProposalAction, value: any) => {
    const newActions = [...actions];
    newActions[index] = { ...newActions[index], [field]: value };
    setActions(newActions);
  };

  const handleTemplateSelect = (index: number, templateKey: string) => {
    if (templateKey === 'custom') {
      updateAction(index, 'functionSignature', '');
      updateAction(index, 'args', []);
      return;
    }

    const template = ACTION_TEMPLATES[templateKey as keyof typeof ACTION_TEMPLATES];
    updateAction(index, 'functionSignature', template.signature);
    updateAction(index, 'args', Array(template.fields.length).fill(''));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canCreateProposal) {
      return;
    }

    try {
      // Validate inputs
      if (!title.trim() || !description.trim()) {
        throw new Error('Título e descrição são obrigatórios');
      }

      if (actions.length === 0) {
        throw new Error('Adicione pelo menos uma ação');
      }

      // Build proposal data
      const targets: string[] = [];
      const values: bigint[] = [];
      const calldatas: string[] = [];

      for (const action of actions) {
        if (!action.target || !action.functionSignature) {
          throw new Error('Todas as ações devem ter endereço e função');
        }

        targets.push(action.target);
        values.push(ethers.parseEther(action.value || '0'));

        // Encode calldata
        const calldata = governanceContractService.encodeCalldata(
          action.functionSignature,
          action.args
        );
        calldatas.push(calldata);
      }

      const fullDescription = `# ${title}\n\n${description}`;

      await onSubmit(targets, values, calldatas, fullDescription);

      // Reset form
      setTitle('');
      setDescription('');
      setActions([{ target: '', value: '0', functionSignature: '', args: [] }]);
    } catch (error: any) {
      console.error('Submit error:', error);
      throw error;
    }
  };

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold mb-2">Criar Nova Proposta</h2>
          <p className="text-sm text-muted-foreground">
            {canCreateProposal ? (
              <>Você possui {parseFloat(votingPower).toFixed(2)} WHAI de voting power (threshold: {threshold})</>
            ) : (
              <span className="text-destructive">
                Você precisa de {threshold} WHAI delegados para criar propostas (você tem {parseFloat(votingPower).toFixed(2)})
              </span>
            )}
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor="title">Título da Proposta</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Aumentar recompensas do Pool WHAI/ETH"
              disabled={isLoading || !canCreateProposal}
              required
            />
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva os detalhes da proposta, motivação e impacto esperado..."
              rows={4}
              disabled={isLoading || !canCreateProposal}
              required
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Ações</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addAction}
                disabled={isLoading || !canCreateProposal}
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Ação
              </Button>
            </div>

            {actions.map((action, index) => (
              <Card key={index} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Ação {index + 1}</span>
                  {actions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAction(index)}
                      disabled={isLoading || !canCreateProposal}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div>
                  <Label>Template</Label>
                  <Select onValueChange={(value) => handleTemplateSelect(index, value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um template..." />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(ACTION_TEMPLATES).map(([key, template]) => (
                        <SelectItem key={key} value={key}>
                          {template.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Endereço do Contrato</Label>
                  <Input
                    value={action.target}
                    onChange={(e) => updateAction(index, 'target', e.target.value)}
                    placeholder="0x..."
                    disabled={isLoading || !canCreateProposal}
                    required
                  />
                </div>

                <div>
                  <Label>Valor (ETH)</Label>
                  <Input
                    type="number"
                    step="0.000001"
                    value={action.value}
                    onChange={(e) => updateAction(index, 'value', e.target.value)}
                    placeholder="0.0"
                    disabled={isLoading || !canCreateProposal}
                  />
                </div>

                <div>
                  <Label>Assinatura da Função</Label>
                  <Input
                    value={action.functionSignature}
                    onChange={(e) => updateAction(index, 'functionSignature', e.target.value)}
                    placeholder="function transfer(address to, uint256 amount)"
                    disabled={isLoading || !canCreateProposal}
                    required
                  />
                </div>

                {action.functionSignature && (
                  <div className="space-y-2">
                    <Label>Argumentos</Label>
                    {action.args.map((arg, argIndex) => (
                      <Input
                        key={argIndex}
                        value={arg}
                        onChange={(e) => {
                          const newArgs = [...action.args];
                          newArgs[argIndex] = e.target.value;
                          updateAction(index, 'args', newArgs);
                        }}
                        placeholder={`Argumento ${argIndex + 1}`}
                        disabled={isLoading || !canCreateProposal}
                      />
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>

        <Button
          type="submit"
          disabled={isLoading || !canCreateProposal}
          className="w-full"
          size="lg"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Criando Proposta...
            </>
          ) : (
            'Criar Proposta'
          )}
        </Button>
      </form>
    </Card>
  );
};
