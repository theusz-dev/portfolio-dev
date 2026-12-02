/**
 * Reads an "r g b" (or "r, g, b") custom property from an element's computed
 * style, as "r, g, b" for use inside `rgba(...)`. Cached per element and
 * refreshed at most twice a second (or immediately on theme changes), so
 * canvases follow palette changes without calling getComputedStyle on every frame.
 */
const cache = new WeakMap<Element, { at: number; theme: string; values: Map<string, string> }>();
let darkQuery: MediaQueryList | null = null;

function currentThemeKey(): string {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "light" || chosen === "dark") return chosen;
  darkQuery ??= window.matchMedia("(prefers-color-scheme: dark)");
  return darkQuery.matches ? "sys-dark" : "sys-light";
}

export function cssRgb(el: Element, name: string, fallback: string): string {
  const now = performance.now();
  const theme = currentThemeKey();
  let entry = cache.get(el);
  if (!entry || entry.theme !== theme || now - entry.at > 500) {
    entry = { at: now, theme, values: new Map() };
    cache.set(el, entry);
  }
  let value = entry.values.get(name);
  if (value === undefined) {
    const raw = getComputedStyle(el).getPropertyValue(name).trim();
    value = raw ? raw.split(/[\s,]+/).join(", ") : fallback;
    entry.values.set(name, value);
  }
  return value;
}
