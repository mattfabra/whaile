import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { AlfredChatPanel } from "@/components/alfred/AlfredChatPanel";

const mocks = vi.hoisted(() => ({
  draw: vi.fn(), lookAt: vi.fn(), initializeWelcome: vi.fn(), sendMessage: vi.fn(),
}));
vi.mock("@blobatar/react", () => ({
  Blobatar: React.forwardRef((props: { expression: unknown }, _ref) => {
    mocks.draw(props.expression);
    return <svg><g className="mo-eyes" /></svg>;
  }),
}));
vi.mock("@blobatar/react/gaze", () => ({
  useGaze: () => ({ ref: null, lookAt: mocks.lookAt }),
}));
vi.mock("@/hooks/useAlfredChat", () => ({ useAlfredChat: () => ({
  messages: [], isLoading: false, sendMessage: mocks.sendMessage,
  initializeWelcome: mocks.initializeWelcome, confirmationData: null,
}) }));
vi.mock("@/hooks/useAlfredOperationExecutor", () => ({
  useAlfredOperationExecutor: () => ({ execute: vi.fn(), isExecuting: false }),
}));
vi.mock("@/contexts/UnifiedWalletContext", () => ({ useUnifiedWallet: () => ({ isLoading: false }) }));
vi.mock("@/hooks/useAlfredModalExecution", () => ({ useAlfredModalExecution: () => vi.fn() }));
vi.mock("@/hooks/useAlfredVoice", () => ({ useAlfredVoice: () => ({ speak: vi.fn() }) }));
vi.mock("@/components/alfred/AlfredConfirmationModal", () => ({ AlfredConfirmationModal: () => null }));
vi.mock("@/components/alfred/AlfredLiquidityDialog", () => ({ AlfredLiquidityDialog: () => null }));
vi.mock("@/components/ai-elements/message", () => ({ MessageResponse: () => null }));
vi.mock("@/components/ui/response-stream", () => ({ ResponseStream: () => null }));
vi.mock("@/components/ui/border-beam", () => ({
  BorderBeam: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("chat typing stays independent of the mascot", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it("does not redraw or measure the avatar when its parent draft changes", () => {
    const Parent = ({ draft }: { draft: string }) => <><input value={draft} readOnly /><WhaileAvatar /></>;
    const { rerender } = render(<Parent draft="" />);
    const initialDraws = mocks.draw.mock.calls.length;
    expect(initialDraws).toBeGreaterThan(0);
    const measure = vi.spyOn(Element.prototype, "getBoundingClientRect");
    for (let i = 1; i <= 80; i++) rerender(<Parent draft={"a".repeat(i)} />);
    expect(mocks.draw).toHaveBeenCalledTimes(initialDraws);
    expect(measure).not.toHaveBeenCalled();
    expect(mocks.lookAt).not.toHaveBeenCalled();
  });

  it("typing in the real panel emits no mascot event and triggers no mascot work", () => {
    render(<AlfredChatPanel />);
    fireEvent.click(screen.getByText("Fale com o Whaile..."));
    const input = screen.getByRole("textbox");
    const initialDraws = mocks.draw.mock.calls.length;
    expect(initialDraws).toBeGreaterThan(0);
    const onTyping = vi.fn();
    window.addEventListener("whaile:typing", onTyping);
    const measure = vi.spyOn(Element.prototype, "getBoundingClientRect");
    // Other UI animations can measure their own elements; only mascot reads matter.
    let mascotReads = 0;
    const original = measure.getMockImplementation();
    measure.mockImplementation(function (this: Element) {
      if (this.matches("span") && this.querySelector(".mo-eyes")) mascotReads++;
      return original?.call(this) ?? new DOMRect();
    });
    try {
      for (let i = 1; i <= 80; i++) fireEvent.change(input, { target: { value: "a".repeat(i) } });
      expect(input instanceof HTMLTextAreaElement && input.value).toBe("a".repeat(80));
      expect(onTyping).not.toHaveBeenCalled();
      expect(mocks.draw).toHaveBeenCalledTimes(initialDraws);
      expect(mascotReads).toBe(0);
      expect(mocks.lookAt).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("whaile:typing", onTyping);
    }
  });

  it("still updates its thinking expression when busy changes", () => {
    const { rerender } = render(<WhaileAvatar busy={false} />);
    const idleExpression = mocks.draw.mock.calls.at(-1)?.[0];
    rerender(<WhaileAvatar busy />);
    expect(mocks.draw.mock.calls.at(-1)?.[0]).not.toEqual(idleExpression);
  });

  it("defers welcome initialization until opening settles and cancels it on close", () => {
    vi.useFakeTimers();
    try {
      render(<AlfredChatPanel />);
      fireEvent.click(screen.getByText("Fale com o Whaile..."));
      expect(mocks.initializeWelcome).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(350));
      expect(mocks.initializeWelcome).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole("button", { name: "Fechar chat" }));
      fireEvent.click(screen.getByText("Fale com o Whaile..."));
      fireEvent.click(screen.getByRole("button", { name: "Fechar chat" }));
      act(() => vi.advanceTimersByTime(350));
      expect(mocks.initializeWelcome).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("ignores legacy typing events without measuring or reacting", () => {
    render(<WhaileAvatar />);
    const initialDraws = mocks.draw.mock.calls.length;
    const measure = vi.spyOn(Element.prototype, "getBoundingClientRect");
    act(() => window.dispatchEvent(new CustomEvent("whaile:typing")));
    expect(measure).not.toHaveBeenCalled();
    expect(mocks.draw).toHaveBeenCalledTimes(initialDraws);
    expect(mocks.lookAt).not.toHaveBeenCalled();
  });
});