import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { encryptCredentials, decryptCredentials } from "./security.ts";
Deno.test("credential ciphertext is bound to authenticated owner and provider", async () => {
  // Controlled test data only, never production credentials.
  Deno.env.set("EXCHANGE_CREDENTIAL_ENCRYPTION_KEY", "test-only-not-a-production-secret");
  const value = { apiKey: "test-key", secret: "test-secret" };
  const ciphertext = await encryptCredentials(value, "owner-one", "coinbase");
  assertEquals(await decryptCredentials(ciphertext, "owner-one", "coinbase"), value);
  await assertRejects(() => decryptCredentials(ciphertext, "owner-two", "coinbase"));
  await assertRejects(() => decryptCredentials(ciphertext, "owner-one", "binance"));
  Deno.env.delete("EXCHANGE_CREDENTIAL_ENCRYPTION_KEY");
});