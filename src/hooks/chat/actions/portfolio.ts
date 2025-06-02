
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export async function executePortfolioAction(
  params: Record<string, string>,
  executionContext: ActionExecutionContext,
  walletAssets: any[]
): Promise<ActionExecutionResult> {
  const { period = 'current' } = params;

  try {
    console.log("Gerando relatório do portfólio:", { period });

    // Simulate portfolio analysis
    await new Promise(resolve => setTimeout(resolve, 1200));

    // Calculate portfolio summary
    const totalValue = walletAssets.reduce((sum, asset) => sum + (asset.amount * asset.price), 0);
    const totalAssets = walletAssets.length;

    let periodText = '';
    switch (period) {
      case 'daily':
        periodText = 'diário';
        break;
      case 'weekly':
        periodText = 'semanal';
        break;
      case 'monthly':
        periodText = 'mensal';
        break;
      default:
        periodText = 'atual';
    }

    const topAssets = walletAssets
      .sort((a, b) => (b.amount * b.price) - (a.amount * a.price))
      .slice(0, 3)
      .map(asset => `${asset.symbol}: R$ ${(asset.amount * asset.price).toFixed(2)}`)
      .join(', ');

    const reportMessage = `
📊 Relatório ${periodText} do seu portfólio:

💰 Valor total: R$ ${totalValue.toFixed(2)}
📈 Total de ativos: ${totalAssets}
🥇 Principais ativos: ${topAssets || 'Nenhum ativo encontrado'}

${period !== 'current' ? `📅 Período: ${periodText}` : ''}
    `.trim();

    return {
      success: true,
      message: reportMessage,
      data: {
        period,
        totalValue,
        totalAssets,
        topAssets: walletAssets.slice(0, 3),
        generatedAt: new Date().toISOString()
      }
    };

  } catch (error) {
    console.error("Erro ao gerar relatório:", error);
    return {
      success: false,
      message: "Erro ao gerar relatório do portfólio. Tente novamente.",
      errorMessage: error instanceof Error ? error.message : "Erro desconhecido"
    };
  }
}
