
import { useState, useEffect } from "react";
import { testOpenAIConnection } from "@/services/ai/openaiService";

export function useOpenAIStatus() {
  const [isOpenAIAvailable, setIsOpenAIAvailable] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const checkOpenAIStatus = async () => {
    setIsChecking(true);
    try {
      const isAvailable = await testOpenAIConnection();
      setIsOpenAIAvailable(isAvailable);
      console.log(`🤖 OpenAI Status: ${isAvailable ? 'Disponível' : 'Indisponível'}`);
    } catch (error) {
      console.error("Erro ao verificar status da OpenAI:", error);
      setIsOpenAIAvailable(false);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    // Verificar status na inicialização
    checkOpenAIStatus();
    
    // Verificar periodicamente (a cada 5 minutos)
    const interval = setInterval(checkOpenAIStatus, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  return {
    isOpenAIAvailable,
    isChecking,
    checkOpenAIStatus
  };
}
