import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

const mock = vi.hoisted(() => ({
  auth: { user: null as null | { id: string }, profile: null as null | Record<string, unknown>, refreshProfile: vi.fn(async () => {}) },
  update: vi.fn(),
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => mock.auth }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ update: (row: unknown) => { mock.update(row); return { eq: () => Promise.resolve({ error: null }) }; } }) },
}));

import { LanguageProvider, useLanguage } from "@/contexts/LanguageContext";
import { markPendingLocaleChoice, readStoredLocale, writeStoredLocale } from "@/lib/i18n/locale";

const Probe = () => <span data-testid="locale">{useLanguage().locale}</span>;

describe("language chosen before sign-in", () => {
  beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); mock.auth.user = null; mock.auth.profile = null; });

  it("stays English on Home after login even though the new account defaults to Portuguese, and is saved to the account", async () => {
    writeStoredLocale("en");
    markPendingLocaleChoice("en");
    const view = render(<LanguageProvider><Probe /></LanguageProvider>);
    expect(screen.getByTestId("locale").textContent).toBe("en");
    // Login completes: the profile arrives with the database default.
    mock.auth.user = { id: "u1" };
    mock.auth.profile = { preferred_language: "pt", preferences: {} };
    view.rerender(<LanguageProvider><Probe /></LanguageProvider>);
    expect(screen.getByTestId("locale").textContent).toBe("en");
    await waitFor(() => expect(mock.update).toHaveBeenCalledWith(expect.objectContaining({ preferred_language: "en" })));
    expect(readStoredLocale()).toBe("en");
  });

  it("follows the account language when nothing was chosen on this device", () => {
    mock.auth.user = { id: "u1" };
    mock.auth.profile = { preferred_language: "en", preferences: {} };
    render(<LanguageProvider><Probe /></LanguageProvider>);
    expect(screen.getByTestId("locale").textContent).toBe("en");
    expect(mock.update).not.toHaveBeenCalled();
  });
});
