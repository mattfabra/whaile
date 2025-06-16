
/**
 * NOVO: Sistema centralizado de gestão de erros
 */

export interface ErrorReport {
  id: string;
  type: 'TRADING' | 'STAKING' | 'WALLET' | 'AI' | 'SYSTEM';
  level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
  context?: Record<string, any>;
  timestamp: Date;
  resolved: boolean;
}

class ErrorManager {
  private errors: Map<string, ErrorReport> = new Map();
  private listeners: Set<(error: ErrorReport) => void> = new Set();

  /**
   * Reporta um novo erro
   */
  report(
    type: ErrorReport['type'],
    level: ErrorReport['level'],
    message: string,
    context?: Record<string, any>
  ): string {
    const id = `${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const error: ErrorReport = {
      id,
      type,
      level,
      message,
      context,
      timestamp: new Date(),
      resolved: false
    };
    
    this.errors.set(id, error);
    
    // Log no console com nivel apropriado
    const logMessage = `[${type}:${level}] ${message}`;
    const logContext = context ? JSON.stringify(context) : '';
    
    switch (level) {
      case 'CRITICAL':
        console.error(`🚨 ${logMessage}`, logContext);
        break;
      case 'HIGH':
        console.error(`❌ ${logMessage}`, logContext);
        break;
      case 'MEDIUM':
        console.warn(`⚠️ ${logMessage}`, logContext);
        break;
      case 'LOW':
        console.info(`ℹ️ ${logMessage}`, logContext);
        break;
    }
    
    // Notificar listeners
    this.listeners.forEach(listener => listener(error));
    
    return id;
  }

  /**
   * Marca erro como resolvido
   */
  resolve(id: string): void {
    const error = this.errors.get(id);
    if (error) {
      error.resolved = true;
      console.log(`✅ Error resolved: ${error.type} - ${error.message}`);
    }
  }

  /**
   * Obtem erros por tipo
   */
  getErrorsByType(type: ErrorReport['type']): ErrorReport[] {
    return Array.from(this.errors.values()).filter(error => error.type === type);
  }

  /**
   * Obtem erros não resolvidos
   */
  getUnresolvedErrors(): ErrorReport[] {
    return Array.from(this.errors.values()).filter(error => !error.resolved);
  }

  /**
   * Adiciona listener para novos erros
   */
  addListener(listener: (error: ErrorReport) => void): void {
    this.listeners.add(listener);
  }

  /**
   * Remove listener
   */
  removeListener(listener: (error: ErrorReport) => void): void {
    this.listeners.delete(listener);
  }

  /**
   * Limpa erros antigos (mais de 1 hora)
   */
  cleanup(): void {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    for (const [id, error] of this.errors.entries()) {
      if (error.timestamp < oneHourAgo && error.resolved) {
        this.errors.delete(id);
      }
    }
  }
}

// Instancia singleton
export const errorManager = new ErrorManager();

// Configurar cleanup automático a cada 10 minutos
setInterval(() => {
  errorManager.cleanup();
}, 10 * 60 * 1000);
