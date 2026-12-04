import { describe, it, expect } from "vitest";
import { pickClaudeModel } from "../../../supabase/functions/alfred-chat/modelRouter";

describe("alfred model routing", () => {
  it("long-term analysis goes to Sonnet on web", () => {
    expect(pickClaudeModel("Bitcoin vale a pena no longo prazo?")).toBe("claude-sonnet-4-5");
    expect(pickClaudeModel("SOL vs ETH, qual melhor para o ciclo?")).toBe("claude-sonnet-4-5");
    expect(pickClaudeModel("Devo comprar agora ou esperar?")).toBe("claude-sonnet-4-5");
  });
  it("operations stay on Haiku", () => {
    expect(pickClaudeModel("Swap 10 reais de bitcoin para usdt")).toBe("claude-haiku-4-5");
    expect(pickClaudeModel("vale a pena fazer staking de 2 SOL?")).toBe("claude-haiku-4-5");
  });
  it("simple questions and voice stay on Haiku", () => {
    expect(pickClaudeModel("oi")).toBe("claude-haiku-4-5");
    expect(pickClaudeModel("qual o preço do SOL?")).toBe("claude-haiku-4-5");
    expect(pickClaudeModel("futuro do bitcoin", true)).toBe("claude-haiku-4-5");
  });
  it("WhatsApp and Telegram always use Haiku", () => {
    expect(pickClaudeModel("Bitcoin vale a pena no longo prazo?", false, "whatsapp")).toBe("claude-haiku-4-5");
    expect(pickClaudeModel("SOL vs ETH, qual melhor para o ciclo?", false, "telegram")).toBe("claude-haiku-4-5");
    expect(pickClaudeModel("estou de olho em algumas moedas", false, "whatsapp")).toBe("claude-haiku-4-5");
  });
});
