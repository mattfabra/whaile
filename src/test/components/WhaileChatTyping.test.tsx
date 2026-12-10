import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { AlfredChatPanel, ChatMessageRow } from "@/components/alfred/AlfredChatPanel";
import { ChatVisualCard } from "@/components/alfred/ChatVisualCards";

const mocks = vi.hoisted(() => ({
  draw: vi.fn(), lookAt: vi.fn(), initializeWelcome: vi.fn(), sendMessage: vi.fn(),
  cardDraw: vi.fn(),
}));
vi.mock("@blobatar/react", () => ({
  Blobatar: React.forwardRef((props: { expression: unknown }, _ref) => {
    mocks.draw(props.expression);
    return <svg><g className="mo-eyes"><g className="mo-eye"><path /></g><g className="mo-eye"><path /></g></g></svg>;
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
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/hooks/useAlfredModalExecution", () => ({ useAlfredModalExecution: () => vi.fn() }));
vi.mock("@/hooks/useAlfredVoice", () => ({ useAlfredVoice: () => ({ speak: vi.fn() }) }));
vi.mock("@/components/alfred/AlfredConfirmationModal", () => ({ AlfredConfirmationModal: () => null }));
vi.mock("@/components/alfred/AlfredLiquidityDialog", () => ({ AlfredLiquidityDialog: () => null }));
vi.mock("@/components/ai-elements/message", () => ({ MessageResponse: () => null }));
vi.mock("@/components/ui/response-stream", () => ({ ResponseStream: () => null }));
vi.mock("@/components/ui/border-beam", () => ({
  BorderBeam: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('@/components/alfred/ChatVisualCards', () => ({ ChatVisualCard: ({ visual }: { visual: unknown }) => { mocks.cardDraw(visual); return null; } }));
vi.mock('@/components/alfred/BankerBriefing', () => ({ BankerBriefing: () => null }));
vi.mock('@/components/alfred/FinancialAgentToggle', () => ({ FinancialAgentToggle: () => null }));
vi.mock('@/hooks/useExchangeChat', () => ({ useExchangeChat: () => ({ entries: [], handleMessage: () => false, approve: vi.fn(), cancel: vi.fn() }) }));

describe("chat typing stays independent of the mascot", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(SVGElement.prototype, 'getBBox', { configurable: true, value: () => ({ x: 40, y: 40, width: 4, height: 10 }) });
  });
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
    fireEvent.click(screen.getByText("Pergunte qualquer coisa..."));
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
      fireEvent.click(screen.getByText("Pergunte qualquer coisa..."));
      expect(mocks.initializeWelcome).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(350));
      expect(mocks.initializeWelcome).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole("button", { name: "Fechar chat" }));
      fireEvent.click(screen.getByText("Pergunte qualquer coisa..."));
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

  it('coalesces pointer tracking into one frame and cancels it on unmount', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { frames.push(callback); return frames.length; });
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const { unmount } = render(<WhaileAvatar />);
    for (let i = 0; i < 100; i++) fireEvent.pointerMove(window, { clientX: i, clientY: i });
    expect(frames).toHaveLength(1);
    expect(mocks.lookAt).not.toHaveBeenCalled();
    act(() => frames[0](16));
    expect(mocks.lookAt).not.toHaveBeenCalled();
    expect(document.querySelector(".mo-eye > path")?.getAttribute("style")).toContain("scale(");
    fireEvent.pointerMove(window, { clientX: 200, clientY: 200 });
    unmount();
    expect(cancel).toHaveBeenCalledWith(2);
  });

  it('ignores tracking while the tab is hidden', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    render(<WhaileAvatar />);
    hidden.mockReturnValue(true);
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    const frames = vi.spyOn(window, 'requestAnimationFrame');
    fireEvent.pointerMove(window, { clientX: 5, clientY: 5 });
    expect(frames).not.toHaveBeenCalled();
    expect(mocks.lookAt).not.toHaveBeenCalled();
  });

  it('performs no mascot layout reads for a burst of scroll events', () => {
    vi.useFakeTimers();
    try {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { frames.push(callback); return frames.length; });
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    render(<WhaileAvatar />);
    const measure = vi.spyOn(Element.prototype, 'getBoundingClientRect');
    for (let i = 0; i < 100; i++) fireEvent.scroll(window);
    expect(cancel).toHaveBeenCalledWith(1);
    act(() => frames[0](200));
    expect(measure).not.toHaveBeenCalled();
    fireEvent.pointerDown(window, { clientX: 50, clientY: 60 });
    expect(measure).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(179));
    expect(frames).toHaveLength(1);
    fireEvent.touchMove(window);
    act(() => vi.advanceTimersByTime(179));
    expect(frames).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(frames).toHaveLength(2);
    expect(measure).not.toHaveBeenCalled();
    fireEvent.pointerDown(window, { clientX: 50, clientY: 60 });
    act(() => frames[1](216));
    expect(measure).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });

  it('does not run gaze frames when eye tracking is switched off', () => {
    const frames = vi.spyOn(window, 'requestAnimationFrame');
    render(<WhaileAvatar interactive={false} />);
    fireEvent.pointerMove(window, { clientX: 100, clientY: 100 });
    expect(frames).not.toHaveBeenCalled();
  });

  it('skips equivalent cards but updates changed symbols and keys without serialization', () => {
    const msg = { id: 'row', role: 'assistant' as const, content: 'Resumo', timestamp: new Date() };
    const speak = vi.fn();
    const row = (symbols: [string, string], key = 'compare') => <ChatMessageRow msg={msg} speak={speak} loading={false} speaking={false}><ChatVisualCard key={key} visual={{ kind: 'compare', symbols }} /></ChatMessageRow>;
    const { rerender } = render(row(['SOL', 'BTC']));
    const serialize = vi.spyOn(JSON, 'stringify');
    const initial = mocks.cardDraw.mock.calls.length;
    rerender(row(['SOL', 'BTC']));
    expect(mocks.cardDraw).toHaveBeenCalledTimes(initial);
    expect(serialize).not.toHaveBeenCalled();
    rerender(row(['SOL', 'ETH']));
    expect(mocks.cardDraw).toHaveBeenCalledTimes(initial + 1);
    rerender(row(['SOL', 'ETH'], 'replacement'));
    expect(mocks.cardDraw).toHaveBeenCalledTimes(initial + 2);
  });
});