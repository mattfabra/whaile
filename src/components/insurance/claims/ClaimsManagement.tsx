
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  AlertCircle, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Plus,
  FileText,
  Users,
  TrendingUp
} from "lucide-react";
import { CreateClaimDialog } from "./CreateClaimDialog";
import { ClaimVotingDialog } from "./ClaimVotingDialog";
import { useInsurance } from "@/hooks/useInsurance";

export const ClaimsManagement = () => {
  const { claims, policies } = useInsurance();
  const [showCreateClaim, setShowCreateClaim] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState(null);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'approved':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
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

  const canCreateClaim = policies.some(p => p.active);

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Gerenciamento de Sinistros
          </CardTitle>
          <Button 
            onClick={() => setShowCreateClaim(true)}
            disabled={!canCreateClaim}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Criar Sinistro
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="my-claims">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="my-claims">Meus Sinistros</TabsTrigger>
            <TabsTrigger value="voting">Votação</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>
          
          <TabsContent value="my-claims">
            <div className="space-y-4">
              {claims.length > 0 ? (
                claims.map((claim) => (
                  <div key={claim.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-medium">Sinistro #{claim.id.slice(-8)}</h3>
                        <p className="text-sm text-muted-foreground">{claim.reason}</p>
                      </div>
                      <Badge className={getStatusColor(claim.status)}>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(claim.status)}
                          {claim.status}
                        </div>
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">${claim.amount.toLocaleString()}</span>
                      <span className="text-sm text-muted-foreground">
                        {new Date(claim.createdAt).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Você ainda não possui sinistros</p>
                </div>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="voting">
            <div className="space-y-4">
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Sistema de votação em desenvolvimento</p>
                <p className="text-sm">Em breve você poderá votar em sinistros da comunidade</p>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="analytics">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Taxa de Aprovação</p>
                      <p className="text-2xl font-bold">85%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Tempo Médio</p>
                      <p className="text-2xl font-bold">3.2d</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-purple-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Total Pago</p>
                      <p className="text-2xl font-bold">$2.4M</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        <CreateClaimDialog
          open={showCreateClaim}
          onOpenChange={setShowCreateClaim}
        />

        <ClaimVotingDialog
          open={!!selectedClaim}
          onOpenChange={() => setSelectedClaim(null)}
          claim={selectedClaim}
        />
      </CardContent>
    </Card>
  );
};
