const STORAGE_KEY = 'whaile_encrypted_wallet';
const WALLET_EXISTS_KEY = 'whaile_wallet_exists';

export interface EncryptedWalletData {
  ciphertext: string;
  iv: string;
  salt: string;
}

export class SecureStorage {
  /**
   * Deriva uma chave de criptografia a partir de uma senha
   */
  private static async deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);
    
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    return await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt.buffer as ArrayBuffer,
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Criptografa dados sensíveis
   */
  private static async encrypt(data: string, password: string): Promise<EncryptedWalletData> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    const key = await this.deriveKey(password, salt);
    
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);
    
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      dataBuffer
    );

    return {
      ciphertext: this.bufferToHex(ciphertext),
      iv: this.bufferToHex(iv.buffer as ArrayBuffer),
      salt: this.bufferToHex(salt.buffer as ArrayBuffer)
    };
  }

  /**
   * Descriptografa dados
   */
  private static async decrypt(
    encryptedData: EncryptedWalletData,
    password: string
  ): Promise<string> {
    const salt = this.hexToBuffer(encryptedData.salt);
    const iv = this.hexToBuffer(encryptedData.iv);
    const ciphertext = this.hexToBuffer(encryptedData.ciphertext);
    
    const key = await this.deriveKey(password, salt);
    
    try {
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
        key,
        ciphertext.buffer as ArrayBuffer
      );
      
      const decoder = new TextDecoder();
      return decoder.decode(decrypted);
    } catch (error) {
      throw new Error('Senha incorreta');
    }
  }

  /**
   * Converte buffer para hex
   */
  private static bufferToHex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /**
   * Converte hex para buffer
   */
  private static hexToBuffer(hex: string): Uint8Array {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
    }
    return bytes;
  }

  /**
   * Verifica se é ambiente mobile
   */
  private static async isMobile(): Promise<boolean> {
    try {
      // Check if Capacitor is available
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

  /**
   * Salva wallet criptografada
   */
  static async saveWallet(privateKey: string, password: string): Promise<void> {
    const encrypted = await this.encrypt(privateKey, password);
    
    const isMobile = await this.isMobile();
    
    if (isMobile) {
      try {
        // Em mobile, usar Capacitor Preferences (mais seguro)
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.set({
          key: STORAGE_KEY,
          value: JSON.stringify(encrypted)
        });
        await Preferences.set({
          key: WALLET_EXISTS_KEY,
          value: 'true'
        });
      } catch (error) {
        console.error('Error using Capacitor Preferences:', error);
        // Fallback to localStorage if Capacitor fails
        localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
        localStorage.setItem(WALLET_EXISTS_KEY, 'true');
      }
    } else {
      // Em web, usar localStorage (com dados criptografados)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
      localStorage.setItem(WALLET_EXISTS_KEY, 'true');
    }
  }

  /**
   * Carrega wallet descriptografada
   */
  static async loadWallet(password: string): Promise<string> {
    const isMobile = await this.isMobile();
    let encryptedData: string | null = null;
    
    if (isMobile) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        const result = await Preferences.get({ key: STORAGE_KEY });
        encryptedData = result.value;
      } catch (error) {
        console.error('Error using Capacitor Preferences:', error);
        encryptedData = localStorage.getItem(STORAGE_KEY);
      }
    } else {
      encryptedData = localStorage.getItem(STORAGE_KEY);
    }

    if (!encryptedData) {
      throw new Error('Nenhuma wallet encontrada');
    }

    const encrypted: EncryptedWalletData = JSON.parse(encryptedData);
    return await this.decrypt(encrypted, password);
  }

  /**
   * Verifica se existe wallet armazenada
   */
  static async hasWallet(): Promise<boolean> {
    const isMobile = await this.isMobile();
    
    if (isMobile) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        const result = await Preferences.get({ key: WALLET_EXISTS_KEY });
        return result.value === 'true';
      } catch (error) {
        console.error('Error using Capacitor Preferences:', error);
        return localStorage.getItem(WALLET_EXISTS_KEY) === 'true';
      }
    } else {
      return localStorage.getItem(WALLET_EXISTS_KEY) === 'true';
    }
  }

  /**
   * Remove wallet armazenada
   */
  static async removeWallet(): Promise<void> {
    const isMobile = await this.isMobile();
    
    if (isMobile) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.remove({ key: STORAGE_KEY });
        await Preferences.remove({ key: WALLET_EXISTS_KEY });
      } catch (error) {
        console.error('Error using Capacitor Preferences:', error);
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(WALLET_EXISTS_KEY);
      }
    } else {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(WALLET_EXISTS_KEY);
    }
  }
}
