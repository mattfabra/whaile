import { describe, expect, it } from "vitest";
import { normalizeWhatsAppDigits } from "@/lib/whatsapp/claimWhatsAppNumber";

describe("normalizeWhatsAppDigits", () => {
  it("normaliza DDD BR e rejeita curto demais", () => {
    expect(normalizeWhatsAppDigits("(11) 94576-0000")).toBe("5511945760000");
    expect(normalizeWhatsAppDigits("5511945760000")).toBe("5511945760000");
    expect(normalizeWhatsAppDigits("119")).toBeNull();
  });
});
