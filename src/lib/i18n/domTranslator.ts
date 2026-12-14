/**
 * Presentation-only English layer: when locale is "en", swaps displayed
 * Portuguese text nodes and UI attributes for dictionary entries. Never touches
 * input values, data, identifiers or operation payloads; restoring PT puts the
 * original text back.
 */
type Dict = Record<string, string>;

const ATTRS = ["placeholder", "title", "aria-label", "alt"] as const;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "NOSCRIPT"]);

let exact: Map<string, string> | null = null;
let patterns: Array<{ re: RegExp; out: string }> = [];
let observer: MutationObserver | null = null;
const originalText = new WeakMap<Text, { pt: string; en: string }>();
const originalAttr = new WeakMap<Element, Record<string, { pt: string; en: string }>>();
const touchedText = new Set<WeakRef<Text>>();
const touchedEls = new Set<WeakRef<Element>>();

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function build(dict: Dict) {
  exact = new Map();
  patterns = [];
  for (const [pt, en] of Object.entries(dict)) {
    if (!en || pt === en) continue;
    if (/\{\d+\}/.test(pt)) {
      const parts = pt.split(/\{(\d+)\}/);
      let src = "^";
      const order: number[] = [];
      parts.forEach((p, i) => {
        if (i % 2) { src += "(.+?)"; order.push(Number(p)); } else src += esc(p);
      });
      src += "$";
      try {
        const out = en.replace(/\{(\d+)\}/g, (_m, n) => `$${order.indexOf(Number(n)) + 1}`);
        patterns.push({ re: new RegExp(src, "s"), out });
      } catch { /* skip */ }
    }
    exact.set(pt, en);
  }
}

export function translateString(s: string): string | null {
  if (!exact) return null;
  const key = norm(s);
  if (!key || !/[A-Za-zÀ-ú]/.test(key)) return null;
  const hit = exact.get(key);
  if (hit != null) return hit;
  for (const p of patterns) {
    if (p.re.test(key)) return key.replace(p.re, p.out);
  }
  return null;
}

function skipped(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP_TAGS.has(e.tagName)) return true;
    if (e.getAttribute("translate") === "no" || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
}

function doText(node: Text) {
  const prev = originalText.get(node);
  const current = node.data;
  if (prev && current === prev.en) return;
  const tr = translateString(current);
  if (tr == null) return;
  const lead = current.match(/^\s*/)?.[0] ?? "";
  const trail = current.match(/\s*$/)?.[0] ?? "";
  const en = lead + tr + trail;
  originalText.set(node, { pt: current, en });
  touchedText.add(new WeakRef(node));
  node.data = en;
}

function doAttrs(el: Element) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const rec = originalAttr.get(el) ?? {};
    if (rec[a] && rec[a].en === v) continue;
    const tr = translateString(v);
    if (tr == null) continue;
    rec[a] = { pt: v, en: tr };
    originalAttr.set(el, rec);
    touchedEls.add(new WeakRef(el));
    el.setAttribute(a, tr);
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (!skipped(root.parentElement)) doText(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (skipped(el)) return;
  doAttrs(el);
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n: Node | null = tw.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) { if (!skipped(n.parentElement)) doText(n as Text); }
    else if (!skipped(n as Element)) doAttrs(n as Element);
    n = tw.nextNode();
  }
}

export async function enableEnglish(): Promise<void> {
  if (!exact) {
    const mod = await import("./enDictionary.json");
    build((mod.default ?? mod) as Dict);
  }
  if (observer) return;
  walk(document.body);
  document.title = translateString(document.title) ?? document.title;
  observer = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "characterData") walk(m.target);
      else if (m.type === "attributes") { if (m.target.nodeType === 1 && !skipped(m.target as Element)) doAttrs(m.target as Element); }
      else m.addedNodes.forEach(walk);
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
}

export function disableEnglish(): void {
  observer?.disconnect();
  observer = null;
  touchedText.forEach((r) => {
    const n = r.deref();
    const o = n && originalText.get(n);
    if (n && o && n.data === o.en) n.data = o.pt;
  });
  touchedEls.forEach((r) => {
    const el = r.deref();
    const rec = el && originalAttr.get(el);
    if (el && rec) for (const [a, o] of Object.entries(rec)) if (el.getAttribute(a) === o.en) el.setAttribute(a, o.pt);
  });
  touchedText.clear();
  touchedEls.clear();
}
