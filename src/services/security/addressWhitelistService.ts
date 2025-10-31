export interface WhitelistedAddress {
  address: string;
  name: string;
  note?: string;
  addedAt: number;
}

export interface BlacklistedAddress {
  address: string;
  reason: string;
  addedAt: number;
  source: 'user' | 'system' | 'community';
}

class AddressWhitelistService {
  private readonly WHITELIST_KEY = 'whaile_address_whitelist';
  private readonly BLACKLIST_KEY = 'whaile_address_blacklist';
  
  // Known malicious addresses (example list)
  private systemBlacklist: Set<string> = new Set([
    '0x0000000000000000000000000000000000000000',
    // Add known scam addresses
  ]);

  /**
   * Add address to whitelist
   */
  addToWhitelist(address: string, name: string, note?: string): void {
    const whitelist = this.getWhitelist();
    const normalized = address.toLowerCase();
    
    if (!this.isValidAddress(address)) {
      throw new Error('Invalid address format');
    }

    whitelist.set(normalized, {
      address: normalized,
      name,
      note,
      addedAt: Date.now()
    });

    this.saveWhitelist(whitelist);
  }

  /**
   * Remove from whitelist
   */
  removeFromWhitelist(address: string): void {
    const whitelist = this.getWhitelist();
    const normalized = address.toLowerCase();
    whitelist.delete(normalized);
    this.saveWhitelist(whitelist);
  }

  /**
   * Check if address is whitelisted
   */
  isWhitelisted(address: string): boolean {
    const normalized = address.toLowerCase();
    return this.getWhitelist().has(normalized);
  }

  /**
   * Get all whitelisted addresses
   */
  getAllWhitelisted(): WhitelistedAddress[] {
    return Array.from(this.getWhitelist().values());
  }

  /**
   * Add address to blacklist
   */
  addToBlacklist(address: string, reason: string, source: 'user' | 'system' = 'user'): void {
    const blacklist = this.getBlacklist();
    const normalized = address.toLowerCase();

    blacklist.set(normalized, {
      address: normalized,
      reason,
      addedAt: Date.now(),
      source
    });

    this.saveBlacklist(blacklist);
  }

  /**
   * Remove from blacklist (user entries only)
   */
  removeFromBlacklist(address: string): void {
    const blacklist = this.getBlacklist();
    const normalized = address.toLowerCase();
    const entry = blacklist.get(normalized);

    if (entry && entry.source !== 'system') {
      blacklist.delete(normalized);
      this.saveBlacklist(blacklist);
    }
  }

  /**
   * Check if address is blacklisted
   */
  isBlacklisted(address: string): { blacklisted: boolean; reason?: string } {
    const normalized = address.toLowerCase();
    
    // Check system blacklist first
    if (this.systemBlacklist.has(normalized)) {
      return {
        blacklisted: true,
        reason: 'Known malicious address'
      };
    }

    // Check user blacklist
    const blacklist = this.getBlacklist();
    const entry = blacklist.get(normalized);
    
    if (entry) {
      return {
        blacklisted: true,
        reason: entry.reason
      };
    }

    return { blacklisted: false };
  }

  /**
   * Get all blacklisted addresses
   */
  getAllBlacklisted(): BlacklistedAddress[] {
    return Array.from(this.getBlacklist().values());
  }

  /**
   * Validate address before transaction
   */
  validateAddress(address: string): {
    valid: boolean;
    warning?: string;
    blocked: boolean;
  } {
    const normalized = address.toLowerCase();

    // Check blacklist
    const blacklistCheck = this.isBlacklisted(normalized);
    if (blacklistCheck.blacklisted) {
      return {
        valid: false,
        warning: `Blocked: ${blacklistCheck.reason}`,
        blocked: true
      };
    }

    // Check if whitelisted
    if (this.isWhitelisted(normalized)) {
      return {
        valid: true,
        blocked: false
      };
    }

    // Unknown address - warn user
    return {
      valid: true,
      warning: 'Address not in whitelist. Proceed with caution.',
      blocked: false
    };
  }

  /**
   * Import whitelist
   */
  importWhitelist(addresses: WhitelistedAddress[]): void {
    const whitelist = this.getWhitelist();
    addresses.forEach(addr => {
      whitelist.set(addr.address.toLowerCase(), addr);
    });
    this.saveWhitelist(whitelist);
  }

  /**
   * Export whitelist
   */
  exportWhitelist(): WhitelistedAddress[] {
    return this.getAllWhitelisted();
  }

  // Private helpers
  private getWhitelist(): Map<string, WhitelistedAddress> {
    const data = localStorage.getItem(this.WHITELIST_KEY);
    if (!data) return new Map();
    
    try {
      const array = JSON.parse(data);
      return new Map(array.map((item: WhitelistedAddress) => [item.address, item]));
    } catch {
      return new Map();
    }
  }

  private saveWhitelist(whitelist: Map<string, WhitelistedAddress>): void {
    const array = Array.from(whitelist.values());
    localStorage.setItem(this.WHITELIST_KEY, JSON.stringify(array));
  }

  private getBlacklist(): Map<string, BlacklistedAddress> {
    const data = localStorage.getItem(this.BLACKLIST_KEY);
    if (!data) return new Map();
    
    try {
      const array = JSON.parse(data);
      return new Map(array.map((item: BlacklistedAddress) => [item.address, item]));
    } catch {
      return new Map();
    }
  }

  private saveBlacklist(blacklist: Map<string, BlacklistedAddress>): void {
    const array = Array.from(blacklist.values());
    localStorage.setItem(this.BLACKLIST_KEY, JSON.stringify(array));
  }

  private isValidAddress(address: string): boolean {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  }
}

export const addressWhitelistService = new AddressWhitelistService();
