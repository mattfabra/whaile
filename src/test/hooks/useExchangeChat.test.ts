import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { useExchangeChat } from "@/hooks/useExchangeChat";

const request = vi.hoisted(() => vi.fn());
vi.mock("@/services/exchanges/exchangeAccounts", () => ({ exchangeRequest: request, notifyExchangeChange: vi.fn() }));
describe("isolated exchange approval", () => {
  it("prepares without executing and sends a single explicitly approved review id", async () => {
    const review = { id: "review-id", provider: "coinbase", asset: "BTC", amount: "20", quote: "USDC" };
    request.mockReset(); request.mockResolvedValueOnce({ review }); request.mockResolvedValueOnce({ status: "completed", orderId: "provider-order" });
    const { result } = renderHook(() => useExchangeChat());
    act(() => { expect(result.current.handleMessage("Troque SOL por USDC")).toBe(false); });
    expect(request).not.toHaveBeenCalled();
    act(() => { result.current.handleMessage("compre BTC com 20 USDC na Coinbase"); });
    await waitFor(() => expect(result.current.entries[0]?.status).toBe("review"));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0].action).toBe("prepare");
    const entry = result.current.entries[0];
    await act(async () => { await Promise.all([result.current.approve(entry), result.current.approve(entry)]); });
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1]?.[0]).toEqual({ action: "approve", reviewId: "review-id", approved: true });
  });
  it("does not guess the entire exchange balance", () => {
    request.mockReset();
    const { result } = renderHook(() => useExchangeChat());
    act(() => { result.current.handleMessage("compre BTC com meu saldo da Coinbase"); });
    expect(request).not.toHaveBeenCalled();
    expect(result.current.entries[0]?.status).toBe("completed");
  });
});