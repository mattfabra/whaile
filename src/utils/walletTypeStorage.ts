type WalletType = 'whaile' | 'external' | null;

interface WalletPreferences {
  wallet_type_preference: WalletType;
  whaile_wallet_created: boolean;
  external_wallet_connected: boolean;
  last_used_wallet: WalletType;
}

const STORAGE_KEY = 'whaile_wallet_preferences';

export const walletTypeStorage = {
  get(): WalletPreferences {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        return {
          wallet_type_preference: 'whaile',
          whaile_wallet_created: false,
          external_wallet_connected: false,
          last_used_wallet: null
        };
      }
      return JSON.parse(stored);
    } catch (error) {
      console.error('Error reading wallet preferences:', error);
      return {
        wallet_type_preference: 'whaile',
        whaile_wallet_created: false,
        external_wallet_connected: false,
        last_used_wallet: null
      };
    }
  },

  set(preferences: Partial<WalletPreferences>) {
    try {
      const current = this.get();
      const updated = { ...current, ...preferences };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Error saving wallet preferences:', error);
    }
  },

  setWalletType(type: WalletType) {
    this.set({ 
      wallet_type_preference: type,
      last_used_wallet: type
    });
  },

  getWalletType(): WalletType {
    return this.get().wallet_type_preference;
  },

  markWhAiLeCreated() {
    this.set({ whaile_wallet_created: true });
  },

  markExternalConnected(connected: boolean) {
    this.set({ external_wallet_connected: connected });
  },

  clear() {
    localStorage.removeItem(STORAGE_KEY);
  }
};
