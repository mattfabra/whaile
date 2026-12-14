import { afterEach, describe, expect, it } from "vitest";
import {
  hydrateFinancialAgentFromProfile,
  readFinancialAgentEnabled,
  setFinancialAgentEnabled,
} from "@/services/banker/financialAgentPref";

const OWNER = "user:financial-agent-pref-test";

afterEach(async () => {
  await setFinancialAgentEnabled(OWNER, true);
  try {
    localStorage.removeItem(`whaile.financialAgent.enabled.v1.${OWNER}`);
  } catch {
    /* ignore */
  }
});

describe("financialAgentPref", () => {
  it("defaults to enabled", () => {
    expect(readFinancialAgentEnabled(OWNER)).toBe(true);
    expect(readFinancialAgentEnabled(null)).toBe(true);
  });

  it("persists pause and resume for the same owner", async () => {
    await setFinancialAgentEnabled(OWNER, false);
    expect(readFinancialAgentEnabled(OWNER)).toBe(false);
    await setFinancialAgentEnabled(OWNER, true);
    expect(readFinancialAgentEnabled(OWNER)).toBe(true);
  });

  it("does not let a stale profile re-enable after the user paused", async () => {
    await setFinancialAgentEnabled(OWNER, false);
    expect(readFinancialAgentEnabled(OWNER)).toBe(false);
    // Simulate remount / profile refresh still saying true (server lag or default).
    hydrateFinancialAgentFromProfile(OWNER, true);
    expect(readFinancialAgentEnabled(OWNER)).toBe(false);
  });
});
