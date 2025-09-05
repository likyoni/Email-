import { encrypt, decrypt, isEncrypted } from '../utils/encryption';

class SecureConfigManager {
  private encryptedApiKey: string | null = null;
  
  constructor() {
    this.initializeApiKey();
  }
  
  private initializeApiKey() {
    const rawApiKey = process.env.GEMINI_API_KEY;
    if (rawApiKey) {
      // Encrypt the API key when loading from environment
      if (!isEncrypted(rawApiKey)) {
        this.encryptedApiKey = encrypt(rawApiKey);
        console.log('✓ Gemini API key encrypted and secured');
      } else {
        this.encryptedApiKey = rawApiKey;
      }
    }
  }
  
  getDecryptedApiKey(): string {
    if (!this.encryptedApiKey) {
      throw new Error('Gemini API key not configured');
    }
    
    try {
      return decrypt(this.encryptedApiKey);
    } catch (error) {
      console.error('Failed to decrypt API key:', error);
      throw new Error('API key decryption failed');
    }
  }
  
  updateApiKey(newApiKey: string): void {
    this.encryptedApiKey = encrypt(newApiKey);
    console.log('✓ API key updated and re-encrypted');
  }
  
  isConfigured(): boolean {
    return this.encryptedApiKey !== null;
  }
  
  // Get masked key for logging/debugging (shows only first/last few chars)
  getMaskedKey(): string {
    if (!this.encryptedApiKey) {
      return 'Not configured';
    }
    
    try {
      const decrypted = this.getDecryptedApiKey();
      if (decrypted.length <= 8) {
        return '*'.repeat(decrypted.length);
      }
      return decrypted.substring(0, 4) + '*'.repeat(decrypted.length - 8) + decrypted.substring(decrypted.length - 4);
    } catch {
      return 'Encrypted (invalid)';
    }
  }
}

// Export singleton instance
export const secureConfig = new SecureConfigManager();