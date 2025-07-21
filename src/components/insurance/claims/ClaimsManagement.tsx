
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  AlertCircle, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Plus,
  FileText,
  HelpCircle
} from "lucide-react";
import { CreateClaimDialog } from "./CreateClaimDialog";
import { useInsurance } from "@/hooks/useInsurance";

export const ClaimsManagement = () => {
  const { claims, policies } = useInsurance();
  const [showCreateClaim, setShowCreateClaim] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Em análise';
      case 'approved':
        return 'Aprovado';
      case 'rejected':
        return 'Rejeitado';
      default:
        return status;
    }
  };

  const canCreateClaim = policies.some(p => p.active);

  return (
    <div className="space-y-4">
      {!canCreateClaim && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-amber-800">
              <HelpCircle className="h-4 w-4" />
              <p className="text-sm">
                Você precisa ter uma apólice ativa para criar sinistros. 
                Participe de um pool primeiro.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Sinistros</h3>
          <p className="text-sm text-muted-foreground">
            Solicite indenização por perdas cobertas
          </p>
        </div>
        <Button 
          onClick={() => setShowCreateClaim(true)}
          disabled={!canCreateClaim}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Novo Sinistro
        </Button>
      </div>

      <div className="space-y-4">
        {claims.length > 0 ? (
          claims.map((claim) => (
            <Card key={claim.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium">Sinistro #{claim.id.slice(-8)}</h4>
                      <Badge className={getStatusColor(claim.status)}>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(claim.status)}
                          {getStatusText(claim.status)}
                        </div>
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{claim.reason}</p>
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-lg">${claim.amount.toLocaleString()}</span>
                      <span className="text-sm text-muted-foreground">
                        {new Date(claim.createdAt).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                </div>
                
                {claim.status === 'pending' && (
                  <div className="bg-blue-50 p-3 rounded text-sm text-blue-800">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span>Em análise pela comunidade • Resultado em 3-7 dias</span>
                    </div>
                  </div>
                )}
                
                {claim.status === 'approved' && (
                  <div className="bg-green-50 p-3 rounded text-sm text-green-800">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      <span>Aprovado! O pagamento será processado em breve.</span>
                    </div>
                  </div>
                )}
                
                {claim.status === 'rejected' && (
                  <div className="bg-red-50 p-3 rounded text-sm text-red-800">
                    <div className="flex items-center gap-2">
                      <XCircle className="h-4 w-4" />
                      <span>Rejeitado pela comunidade. Revise as evidências.</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <h3 className="font-medium mb-2">Nenhum sinistro ainda</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Quando algo der errado, você pode solicitar indenização aqui
              </p>
              {canCreateClaim && (
                <Button onClick={() => setShowCreateClaim(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Primeiro Sinistro
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <CreateClaimDialog
        open={showCreateClaim}
        onOpenChange={setShowCreateClaim}
      />
    </div>
  );
};
