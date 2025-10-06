const FAILED_ATTEMPTS_KEY = 'whaile_failed_attempts';
const LOCKOUT_TIMESTAMP_KEY = 'whaile_lockout_timestamp';
const LAST_ACTIVITY_KEY = 'whaile_last_activity';

const MAX_ATTEMPTS = 5;
const HARD_LIMIT_ATTEMPTS = 10;
const LOCKOUT_DURATION = 5 * 60 * 1000; // 5 minutos
const SESSION_TIMEOUT = 15 * 60 * 1000; // 15 minutos

export interface SecurityStatus {
  isLocked: boolean;
  remainingAttempts: number;
  lockoutEndsAt: number | null;
  requiresSeedPhrase: boolean;
}

export class SecurityService {
  /**
   * Verifica o status de segurança atual
   */
  static async getSecurityStatus(): Promise<SecurityStatus> {
    const failedAttempts = await this.getFailedAttempts();
    const lockoutTimestamp = await this.getLockoutTimestamp();
    const now = Date.now();

    // Verifica se está em lockout temporário
    if (lockoutTimestamp && now < lockoutTimestamp) {
      return {
        isLocked: true,
        remainingAttempts: 0,
        lockoutEndsAt: lockoutTimestamp,
        requiresSeedPhrase: false
      };
    }

    // Se passou o lockout, reseta tentativas
    if (lockoutTimestamp && now >= lockoutTimestamp) {
      await this.resetFailedAttempts();
      await this.clearLockout();
    }

    // Verifica se atingiu limite máximo (requer seed phrase)
    if (failedAttempts >= HARD_LIMIT_ATTEMPTS) {
      return {
        isLocked: true,
        remainingAttempts: 0,
        lockoutEndsAt: null,
        requiresSeedPhrase: true
      };
    }

    return {
      isLocked: false,
      remainingAttempts: MAX_ATTEMPTS - failedAttempts,
      lockoutEndsAt: null,
      requiresSeedPhrase: false
    };
  }

  /**
   * Registra tentativa de desbloqueio falhada
   */
  static async recordFailedAttempt(): Promise<void> {
    const failedAttempts = await this.getFailedAttempts();
    const newAttempts = failedAttempts + 1;

    await this.setFailedAttempts(newAttempts);

    // Se atingiu o limite de 5 tentativas, bloqueia por 5 minutos
    if (newAttempts >= MAX_ATTEMPTS && newAttempts < HARD_LIMIT_ATTEMPTS) {
      const lockoutUntil = Date.now() + LOCKOUT_DURATION;
      await this.setLockoutTimestamp(lockoutUntil);
    }
  }

  /**
   * Reseta tentativas após desbloqueio bem-sucedido
   */
  static async resetFailedAttempts(): Promise<void> {
    await this.setFailedAttempts(0);
    await this.clearLockout();
  }

  /**
   * Reseta completamente o sistema de segurança (usado após recuperação por seed phrase)
   */
  static async resetSecurity(): Promise<void> {
    await this.resetFailedAttempts();
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  }

  /**
   * Calcula delay progressivo baseado em tentativas falhas
   */
  static getProgressiveDelay(attempts: number): number {
    if (attempts <= 0) return 0;
    // 1s, 2s, 4s, 8s, 16s...
    return Math.min(Math.pow(2, attempts - 1) * 1000, 30000);
  }

  /**
   * Atualiza timestamp de última atividade
   */
  static updateLastActivity(): void {
    localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
  }

  /**
   * Verifica se a sessão expirou por inatividade
   */
  static hasSessionExpired(): boolean {
    const lastActivity = localStorage.getItem(LAST_ACTIVITY_KEY);
    if (!lastActivity) return false;

    const elapsed = Date.now() - parseInt(lastActivity);
    return elapsed > SESSION_TIMEOUT;
  }

  /**
   * Valida força da senha
   */
  static validatePasswordStrength(password: string): {
    isValid: boolean;
    strength: 'weak' | 'medium' | 'strong';
    issues: string[];
  } {
    const issues: string[] = [];
    let score = 0;

    // Comprimento mínimo
    if (password.length < 12) {
      issues.push('Senha deve ter no mínimo 12 caracteres');
    } else {
      score++;
    }

    // Letras maiúsculas
    if (!/[A-Z]/.test(password)) {
      issues.push('Deve conter pelo menos uma letra maiúscula');
    } else {
      score++;
    }

    // Letras minúsculas
    if (!/[a-z]/.test(password)) {
      issues.push('Deve conter pelo menos uma letra minúscula');
    } else {
      score++;
    }

    // Números
    if (!/[0-9]/.test(password)) {
      issues.push('Deve conter pelo menos um número');
    } else {
      score++;
    }

    // Caracteres especiais
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      issues.push('Deve conter pelo menos um caractere especial');
    } else {
      score++;
    }

    let strength: 'weak' | 'medium' | 'strong';
    if (score <= 2) strength = 'weak';
    else if (score <= 4) strength = 'medium';
    else strength = 'strong';

    return {
      isValid: issues.length === 0,
      strength,
      issues
    };
  }

  // Métodos privados auxiliares
  private static async isMobile(): Promise<boolean> {
    try {
      if (typeof window !== 'undefined' && (window as any).Capacitor) {
        const { Device } = await import('@capacitor/device');
        const info = await Device.getInfo();
        return info.platform !== 'web';
      }
      return false;
    } catch {
      return false;
    }
  }

  private static async getFailedAttempts(): Promise<number> {
    const isMobile = await this.isMobile();
    
    if (isMobile) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        const result = await Preferences.get({ key: FAILED_ATTEMPTS_KEY });
        return parseInt(result.value || '0');
      } catch {
        return parseInt(localStorage.getItem(FAILED_ATTEMPTS_KEY) || '0');
      }
    }
    
    return parseInt(localStorage.getItem(FAILED_ATTEMPTS_KEY) || '0');
  }

  private static async setFailedAttempts(attempts: number): Promise<void> {
    const isMobile = await this.isMobile();
    
    if (isMobile) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.set({
          key: FAILED_ATTEMPTS_KEY,
          value: attempts.toString()
        });
        return;
      } catch {
        localStorage.setItem(FAILED_ATTEMPTS_KEY, attempts.toString());
      }
    }
    
    localStorage.setItem(FAILED_ATTEMPTS_KEY, attempts.toString());
  }

  private static async getLockoutTimestamp(): Promise<number | null> {
    const isMobile = await this.isMobile();
    
    if (isMobile) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        const result = await Preferences.get({ key: LOCKOUT_TIMESTAMP_KEY });
        return result.value ? parseInt(result.value) : null;
      } catch {
        const value = localStorage.getItem(LOCKOUT_TIMESTAMP_KEY);
        return value ? parseInt(value) : null;
      }
    }
    
    const value = localStorage.getItem(LOCKOUT_TIMESTAMP_KEY);
    return value ? parseInt(value) : null;
  }

  private static async setLockoutTimestamp(timestamp: number): Promise<void> {
    const isMobile = await this.isMobile();
    
    if (isMobile) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.set({
          key: LOCKOUT_TIMESTAMP_KEY,
          value: timestamp.toString()
        });
        return;
      } catch {
        localStorage.setItem(LOCKOUT_TIMESTAMP_KEY, timestamp.toString());
      }
    }
    
    localStorage.setItem(LOCKOUT_TIMESTAMP_KEY, timestamp.toString());
  }

  private static async clearLockout(): Promise<void> {
    const isMobile = await this.isMobile();
    
    if (isMobile) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.remove({ key: LOCKOUT_TIMESTAMP_KEY });
        return;
      } catch {
        localStorage.removeItem(LOCKOUT_TIMESTAMP_KEY);
      }
    }
    
    localStorage.removeItem(LOCKOUT_TIMESTAMP_KEY);
  }
}
