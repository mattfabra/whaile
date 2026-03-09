import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function ExportImport() {
  return (
    <div className="space-y-6">
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Não disponível</AlertTitle>
        <AlertDescription>
           A exportação de seed phrase não está disponível para carteiras externas.
           Gerencie suas chaves diretamente pela sua wallet externa.
        </AlertDescription>
      </Alert>
    </div>
  );
}
