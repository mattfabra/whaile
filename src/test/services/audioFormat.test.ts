import { describe, expect, it } from 'vitest';
import { audioFormat } from '../../../supabase/functions/_shared/audioFormat';

describe('WhatsApp audio containers', () => {
  it.each(['audio/ogg; codecs=opus', 'Audio/Opus', 'application/ogg'])('normalizes %s to Ogg Opus', mime => {
    expect(audioFormat(mime)).toEqual({ mime: 'audio/ogg', extension: 'ogg' });
  });
  it.each(['audio/mp4', 'video/mp4'])('preserves MP4 container for %s as m4a', mime => {
    expect(audioFormat(mime)).toEqual({ mime: 'audio/mp4', extension: 'm4a' });
  });
  it('uses the actual web recording extension for generic MIME', () => {
    expect(audioFormat('application/octet-stream', 'recording.webm')).toEqual({ mime: 'audio/webm', extension: 'webm' });
  });
  it('keeps WAV and M4A container extensions', () => {
    expect(audioFormat('audio/wav')).toEqual({ mime: 'audio/wav', extension: 'wav' });
    expect(audioFormat('audio/x-m4a')).toEqual({ mime: 'audio/mp4', extension: 'm4a' });
  });
});