
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export async function executeAlertAction(
  params: Record<string, string>,
  executionContext: ActionExecutionContext
): Promise<ActionExecutionResult> {
  const { symbol, targetPrice, action, amount } = params;

  if (!symbol || !targetPrice || !action) {
    return {
      success: false,
      message: "Parâmetros do alerta incompletos (símbolo, preço alvo e ação são obrigatórios)",
    };
  }

  try {
    console.log("Criando alerta de preço:", { symbol, targetPrice, action, amount });

    // Simulate alert creation
    await new Promise(resolve => setTimeout(resolve, 500));

    // Store alert in localStorage for demo purposes
    const alerts = JSON.parse(localStorage.getItem('price_alerts') || '[]');
    const newAlert = {
      id: `alert_${Date.now()}`,
      symbol: symbol.toUpperCase(),
      targetPrice: parseFloat(targetPrice),
      action,
      amount: amount ? parseFloat(amount) : null,
      createdAt: new Date().toISOString(),
      active: true
    };

    alerts.push(newAlert);
    localStorage.setItem('price_alerts', JSON.stringify(alerts));

    const actionText = action === 'buy' ? 'comprar' : 'vender';
    const amountText = amount ? ` ${amount}` : '';

    return {
      success: true,
      message: `Alerta criado: ${actionText}${amountText} ${symbol.toUpperCase()} quando o preço ${action === 'buy' ? 'cair para' : 'subir para'} R$ ${targetPrice}`,
      data: newAlert
    };

  } catch (error) {
    console.error("Erro ao criar alerta:", error);
    return {
      success: false,
      message: "Erro ao criar alerta de preço. Tente novamente.",
      errorMessage: error instanceof Error ? error.message : "Erro desconhecido"
    };
  }
}
