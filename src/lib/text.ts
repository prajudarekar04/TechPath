/** Splits text into lower-case words. Keeps "c++" and "c#" whole and ignores a plural "s". */
const stem = (w: string) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)
export const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}+#]+/u).filter(Boolean).map(stem)
/** True when every typed word is the start of a word in the text. */
export const matches = (text: string, query: string) => { const t = words(text); return words(query).every((q) => t.some((w) => w.startsWith(q))) }
