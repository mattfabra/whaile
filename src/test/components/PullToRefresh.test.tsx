import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PullToRefresh } from '@/components/home/PullToRefresh';
vi.mock('@/components/whaile/WhaileAvatar', () => ({ WhaileAvatar: () => null }));

describe('Home refresh gesture', () => {
  it('refreshes once when released over threshold and ignores additional pulls while loading', async () => {
    let finish: () => void = () => {};
    const refresh = vi.fn(() => new Promise<void>(r => { finish = r; }));
    const { unmount } = render(<PullToRefresh onRefresh={refresh}><div>Saldo</div></PullToRefresh>);
    const pull = () => {
      fireEvent.touchStart(window, { touches: [{ clientY: 0 }] });
      fireEvent.touchMove(window, { touches: [{ clientY: 200 }] });
      fireEvent.touchEnd(window);
    };
    await act(async () => { pull(); });
    expect(refresh).toHaveBeenCalledTimes(1);
    await act(async () => { pull(); });
    expect(refresh).toHaveBeenCalledTimes(1);
    await act(async () => { finish(); });
    unmount();
  });
  it('does not refresh on a short gesture', () => {
    const refresh = vi.fn(async () => {});
    const { unmount } = render(<PullToRefresh onRefresh={refresh}><div>Saldo</div></PullToRefresh>);
    fireEvent.touchStart(window, { touches: [{ clientY: 0 }] });
    fireEvent.touchMove(window, { touches: [{ clientY: 40 }] });
    fireEvent.touchEnd(window);
    expect(refresh).not.toHaveBeenCalled();
    unmount();
  });
});