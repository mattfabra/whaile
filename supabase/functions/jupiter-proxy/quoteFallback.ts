/** Read-only quote fallback. Never changes transaction construction or sending. */
export async function quoteWithFallback(
  primary: () => Promise<Response>,
  fallback: () => Promise<Response>,
): Promise<Response> {
  let response: Response;
  try {
    response = await primary();
  } catch {
    return fallback();
  }
  if (response.ok) return response;
  // A failed alternate must not hide the primary error (e.g. a retired host).
  try {
    const alternate = await fallback();
    if (alternate.ok) {
      await response.body?.cancel();
      return alternate;
    }
    await alternate.body?.cancel();
  } catch {
    // Preserve the upstream status for the existing recoverable error handler.
  }
  return response;
}