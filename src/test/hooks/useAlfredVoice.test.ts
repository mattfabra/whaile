import { renderHook, act } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { useAlfredVoice } from '@/hooks/useAlfredVoice';
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getSession: async () => ({ data: { session: null } }) } } }));
afterEach(() => vi.unstubAllGlobals());
function setup() {
  const audios: Array<{ onended: (() => void) | null; onerror: (() => void) | null; pause: ReturnType<typeof vi.fn>; load: ReturnType<typeof vi.fn>; removeAttribute: ReturnType<typeof vi.fn>; play: ReturnType<typeof vi.fn> }> = [];
  vi.stubGlobal('Audio', class { onended = null; onerror = null; pause = vi.fn(); load = vi.fn(); removeAttribute = vi.fn(); play = vi.fn(async () => {}); constructor() { audios.push(this); } });
  const revoke = vi.fn();
  vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: revoke });
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => new Blob(['audio']) })));
  return { audios, revoke };
}
describe('TTS lifetime', () => {
  it('revokes the blob immediately when playback ends', async () => {
    const { audios, revoke } = setup();
    const { result } = renderHook(useAlfredVoice);
    await act(() => result.current.speak('1', 'Resposta'));
    act(() => audios[0].onended?.());
    expect(revoke).toHaveBeenCalledWith('blob:test');
    expect(audios[0].removeAttribute).toHaveBeenCalledWith('src');
    expect(result.current.speakingId).toBeNull();
  });
  it('releases both interrupted and unmounted audio with no cached URL', async () => {
    const { revoke } = setup();
    const { result, unmount } = renderHook(useAlfredVoice);
    await act(() => result.current.speak('1', 'Resposta'));
    act(() => result.current.stop());
    await act(() => result.current.speak('1', 'Resposta'));
    unmount();
    expect(revoke).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('does not allocate a URL when a pending response completes after unmount', async () => {
    const { revoke } = setup();
    let resolveBlob: ((blob: Blob) => void) | undefined;
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: () => new Promise<Blob>(resolve => { resolveBlob = resolve; }) })));
    const { result, unmount } = renderHook(useAlfredVoice);
    let pending: Promise<void> | undefined;
    await act(async () => { pending = result.current.speak('1', 'Resposta'); await Promise.resolve(); await Promise.resolve(); });
    unmount();
    await act(async () => { resolveBlob?.(new Blob(['audio'])); await pending; });
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
  });
});