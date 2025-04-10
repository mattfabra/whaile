
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export function executeTransferAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  assets: Array<{ symbol: string; amount: number }>
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.symbol && params.amount && params.toAddress && params.network) {
      // Check if asset exists and has sufficient balance
      const asset = assets.find(a => a.symbol.toUpperCase() === params.symbol.toUpperCase());
      if (!asset) {
        throw new Error(`Você não possui ${params.symbol}`);
      }
      
      if (asset.amount < Number(params.amount)) {
        throw new Error(`Saldo insuficiente de ${params.symbol}`);
      }
      
      // Simulate transfer - in a real app, this would connect to a blockchain
      // and perform the actual transfer
      const newAmount = asset.amount - Number(params.amount);
      asset.amount = newAmount;
      
      // In a real application, you would use a blockchain library like ethers.js
      // to perform the actual transfer
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const transferConfirmation = success
    ? `✅ Ação concluída: Transferência\n- Enviado: ${params.amount} ${params.symbol}\n- Para: ${params.toAddress}\n- Rede: ${params.network}\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: transferConfirmation }]);
  
  return {
    success,
    message: transferConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}
