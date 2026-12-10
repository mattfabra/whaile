import { afterEach, describe, expect, it } from "vitest";
import {
  readFinancialAgentEnabled,
  setFinancialAgentEnabled,
} from "@/services/banker/financialAgentPref";

const OWNER = "user:financial-agent-pref-test";

afterEach(() => {
  setFinancialAgentEnabled(OWNER, true);
});

describe("financialAgentPref", () => {
  it("defaults to enabled", () => {
    expect(readFinancialAgentEnabled(OWNER)).toBe(true);
    expect(readFinancialAgentEnabled(null)).toBe(true);
  });

  it("persists pause and resume for the same owner", () => {
    setFinancialAgentEnabled(OWNER, false);
    expect(readFinancialAgentEnabled(OWNER)).toBe(false);
    setFinancialAgentEnabled(OWNER, true);
    expect(readFinancialAgentEnabled(OWNER)).toBe(true);
  });
});
