import type { Provider } from "./rules.ts";
export { assertBudget, assertPermissions, sumDecimal, validBudget, type Provider } from "./rules.ts";
export type Credentials = { apiKey: string; secret: string };

async function encryptionKey() {
  const raw = Deno.env.get("EXCHANGE_CREDENTIAL_ENCRYPTION_KEY");
  if (!raw) throw new Error("Conexão segura de corretoras indisponível.");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function encryptCredentials(credentials: Credentials, owner: string, provider: Provider) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(`${owner}:${provider}`) }, await encryptionKey(), new TextEncoder().encode(JSON.stringify(credentials))));
  const joined = new Uint8Array(iv.length + encrypted.length);
  joined.set(iv); joined.set(encrypted, iv.length);
  return btoa(String.fromCharCode(...joined));
}
export async function decryptCredentials(ciphertext: string, owner: string, provider: Provider): Promise<Credentials> {
  const bytes = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: new TextEncoder().encode(`${owner}:${provider}`) }, await encryptionKey(), bytes.slice(12));
  return JSON.parse(new TextDecoder().decode(plaintext));
}