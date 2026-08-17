/**
 * Resposta JSON compactada (gzip) para edge functions de leitura.
 *
 * - Comprime com gzip quando o cliente aceita e o payload compensa (>1KB).
 * - Permite Cache-Control curto para respostas puramente de leitura.
 * - Não altera o corpo/semântica da resposta: apenas o transporte.
 */

const MIN_COMPRESS_BYTES = 1024;

export async function jsonResponse(
  req: Request,
  body: unknown,
  opts: {
    headers?: Record<string, string>;
    status?: number;
    /** segundos de cache no browser/CDN (0 = no-store) */
    cacheSeconds?: number;
  } = {},
): Promise<Response> {
  const { headers = {}, status = 200, cacheSeconds } = opts;

  const text = JSON.stringify(body ?? null);
  const bytes = new TextEncoder().encode(text);

  const outHeaders: Record<string, string> = {
    ...headers,
    'Content-Type': 'application/json',
  };

  if (typeof cacheSeconds === 'number') {
    outHeaders['Cache-Control'] =
      cacheSeconds > 0
        ? `public, max-age=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 4}`
        : 'no-store';
  }

  const accepts = (req.headers.get('accept-encoding') || '').toLowerCase();
  const canGzip = accepts.includes('gzip') && bytes.byteLength >= MIN_COMPRESS_BYTES;

  if (!canGzip) {
    return new Response(bytes, { status, headers: outHeaders });
  }

  try {
    const stream = new Response(bytes).body!.pipeThrough(new CompressionStream('gzip'));
    const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
    return new Response(compressed, {
      status,
      headers: {
        ...outHeaders,
        'Content-Encoding': 'gzip',
        'Vary': outHeaders['Vary'] ? `${outHeaders['Vary']}, Accept-Encoding` : 'Accept-Encoding',
      },
    });
  } catch {
    return new Response(bytes, { status, headers: outHeaders });
  }
}
