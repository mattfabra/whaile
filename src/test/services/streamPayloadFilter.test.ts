import { describe, it, expect } from "vitest";
import { hidePartialOperationPayload } from "@/services/alfred/streamPayloadFilter";

describe("hidePartialOperationPayload", () => {
  it("hides an unfinished operation object", () => {
    const r = hidePartialOperationPayload('Preparei o swap para você:\n{"type": "confirmation_required", "amou');
    expect(r).toEqual({ visible: "Preparei o swap para você:", preparing: true });
  });
  it("hides an unfinished json fence", () => {
    const r = hidePartialOperationPayload("Preparei:\n```json\n{\"ty");
    expect(r.visible).toBe("Preparei:");
    expect(r.preparing).toBe(true);
  });
  it("keeps plain text untouched", () => {
    expect(hidePartialOperationPayload("Seu saldo é R$ 10,00.")).toEqual({ visible: "Seu saldo é R$ 10,00.", preparing: false });
  });
});
