/**
 * Hides an operation payload that is still arriving in the stream.
 * Complete JSON blocks are removed elsewhere; this only cuts the trailing,
 * not-yet-closed technical part so no raw JSON flashes in the chat bubble.
 */
export function hidePartialOperationPayload(text: string): { visible: string; preparing: boolean } {
  let cut = -1;

  // Unclosed code fence (```json or ``` followed by an object)
  const fences = [...text.matchAll(/```/g)].map((m) => m.index ?? 0);
  if (fences.length % 2 === 1) {
    const last = fences[fences.length - 1];
    const after = text.slice(last + 3).trimStart();
    if (after === "" || /^json/i.test(after) || after.startsWith("{")) cut = last;
  }

  // Unclosed object that looks like a payload: `{` then optional spaces then `"` or end
  const objRe = /\{\s*(?="|$)/g;
  let m: RegExpExecArray | null;
  while ((m = objRe.exec(text))) {
    const rest = text.slice(m.index);
    let depth = 0;
    let inStr = false;
    let esc = false;
    let closed = false;
    for (const ch of rest) {
      if (esc) { esc = false; continue; }
      if (ch === "\\") { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === "{") depth++;
      else if (ch === "}" && --depth === 0) { closed = true; break; }
    }
    if (!closed) {
      if (cut < 0 || m.index < cut) cut = m.index;
      break;
    }
  }

  if (cut < 0) return { visible: text, preparing: false };
  return { visible: text.slice(0, cut).replace(/\s+$/, ""), preparing: true };
}
