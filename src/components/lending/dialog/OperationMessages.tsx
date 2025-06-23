
import React from "react";

interface OperationMessagesProps {
  error: string | null;
  operationDetails: string;
}

export function OperationMessages({ error, operationDetails }: OperationMessagesProps) {
  if (error) {
    return (
      <div className="p-3 bg-destructive/10 rounded-md text-destructive text-sm mb-4">
        {error}
      </div>
    );
  }

  if (operationDetails && !error) {
    return (
      <div className="p-3 bg-primary/10 rounded-md text-primary text-sm mb-4">
        {operationDetails}
      </div>
    );
  }

  return null;
}
