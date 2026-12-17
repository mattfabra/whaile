import { describe, it, expect } from "vitest";
import { pickClaudeModel, pickClaudeEffort, pickMaxTokens } from "../../../supabase/functions/alfred-chat/modelRouter";

describe("alfred model routing", () => {
  it("long-term analysis goes to Sonnet on web", () => {
    expect(pickClaudeModel("Bitcoin vale a pena no longo prazo?")).toBe("claude-sonnet-5-5");
    expect(pickClaudeModel("SOL vs ETH, qual melhor para o ciclo?")).toBe("claude-sonnet-5-5");
    expect(pickClaudeModel("Devo comprar agora ou esperar?")).toBe("claude-sonnet-5-5");
  });
  it("operations stay on Haiku", () => {
    expect(pickClaudeModel("Swap 10 reais de bitcoin para usdt")).toBe("claude-haiku-5-5");
    expect(pickClaudeModel("vale a pena fazer staking de 2 SOL?")).toBe("claude-haiku-5-5");
  });
  it("simple questions and voice stay on Haiku", () => {
    expect(pickClaudeModel("oi")).toBe("claude-haiku-5-5");
    expect(pickClaudeModel("qual o preço do SOL?")).toBe("claude-haiku-5-5");
    expect(pickClaudeModel("futuro do bitcoin", true)).toBe("claude-haiku-5-5");
  });
  it("WhatsApp and Telegram always use Haiku", () => {
    expect(pickClaudeModel("Bitcoin vale a pena no longo prazo?", false, "whatsapp")).toBe("claude-haiku-5-5");
    expect(pickClaudeModel("SOL vs ETH, qual melhor para o ciclo?", false, "telegram")).toBe("claude-haiku-5-5");
    expect(pickClaudeModel("estou de olho em algumas moedas", false, "whatsapp")).toBe("claude-haiku-5-5");
  });
  it("effort is low for routines, voice and messaging, medium otherwise on Haiku, high on Sonnet", () => {
    expect(pickClaudeEffort("claude-haiku-5-5", { voiceMode: true })).toBe("low");
    expect(pickClaudeEffort("claude-haiku-5-5", { channel: "whatsapp" })).toBe("low");
    expect(pickClaudeEffort("claude-haiku-5-5", { routine: true })).toBe("low");
    expect(pickClaudeEffort("claude-haiku-5-5", {})).toBe("medium");
    expect(pickClaudeEffort("claude-sonnet-5-5", {})).toBe("high");
  });
  it("output limits leave room for reasoning and stay short on messaging", () => {
    expect(pickMaxTokens("claude-haiku-5-5", "whatsapp")).toBe(1600);
    expect(pickMaxTokens("claude-haiku-5-5", "web")).toBe(8000);
    expect(pickMaxTokens("claude-sonnet-5-5")).toBe(16000);
  });
});
