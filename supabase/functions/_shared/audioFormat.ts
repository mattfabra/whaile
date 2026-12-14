/** Normalize container metadata only; never transcode or relabel audio bytes. */
export function audioFormat(mime: string, filename = ''): { mime: string; extension: string } {
  const base = mime.toLowerCase().split(';')[0].trim();
  const formats: Record<string, { mime: string; extension: string }> = {
    'audio/ogg': { mime: 'audio/ogg', extension: 'ogg' },
    'application/ogg': { mime: 'audio/ogg', extension: 'ogg' },
    'audio/opus': { mime: 'audio/ogg', extension: 'ogg' },
    'audio/mp4': { mime: 'audio/mp4', extension: 'm4a' },
    'video/mp4': { mime: 'audio/mp4', extension: 'm4a' },
    'audio/x-m4a': { mime: 'audio/mp4', extension: 'm4a' },
    'audio/mpeg': { mime: 'audio/mpeg', extension: 'mp3' },
    'audio/mp3': { mime: 'audio/mpeg', extension: 'mp3' },
    'audio/wav': { mime: 'audio/wav', extension: 'wav' },
    'audio/x-wav': { mime: 'audio/wav', extension: 'wav' },
    'audio/webm': { mime: 'audio/webm', extension: 'webm' },
    'video/webm': { mime: 'audio/webm', extension: 'webm' },
    'audio/aac': { mime: 'audio/aac', extension: 'aac' },
  };
  if (formats[base]) return formats[base];
  const ext = filename.split('.').pop()?.toLowerCase();
  const byExt: Record<string, string> = { ogg: 'audio/ogg', opus: 'audio/opus', mp4: 'audio/mp4', m4a: 'audio/x-m4a', mp3: 'audio/mpeg', wav: 'audio/wav', webm: 'audio/webm', aac: 'audio/aac' };
  if ((!base || base === 'application/octet-stream') && ext && byExt[ext]) return formats[byExt[ext]];
  return { mime: base || 'audio/ogg', extension: 'ogg' };
}