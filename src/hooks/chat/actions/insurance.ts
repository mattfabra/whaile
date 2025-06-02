
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export async function executeInsuranceAction(
  params: Record<string, string>,
  executionContext: ActionExecutionContext
): Promise<ActionExecutionResult> {
  const { type } = params;

  if (!type) {
    return {
      success: false,
      message: "Tipo de seguro não especificado",
    };
  }

  try {
    console.log("Executando ação de seguro:", { type });

    // Simulate insurance activation
    await new Promise(resolve => setTimeout(resolve, 1000));

    const insuranceTypes: Record<string, string> = {
      flight: "Seguro Voo",
      travel: "Seguro Viagem", 
      health: "Seguro Saúde",
      crypto: "Seguro Cripto"
    };

    const insuranceName = insuranceTypes[type] || "Seguro";

    return {
      success: true,
      message: `${insuranceName} ativado com sucesso!`,
      data: {
        type,
        activatedAt: new Date().toISOString(),
        coverage: "Cobertura básica ativada"
      }
    };

  } catch (error) {
    console.error("Erro ao ativar seguro:", error);
    return {
      success: false,
      message: "Erro ao ativar o seguro. Tente novamente.",
      errorMessage: error instanceof Error ? error.message : "Erro desconhecido"
    };
  }
}
