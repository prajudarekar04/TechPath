/** Splits text into lower-case words. Keeps "c++" and "c#" whole and ignores a plural ending. */
const stem = (w: string) =>
  w.length < 4 || w.endsWith('ss') || !w.endsWith('s') ? w
    : w.length > 4 && w.endsWith('ies') ? `${w.slice(0, -3)}y`
      : /(ss|x|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.slice(0, -1)
export const split = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}+#]+/u).filter(Boolean)
export const words = (s: string) => split(s).map(stem)
/** True when a word of a text fits a typed word: the same word, or the start of it. */
export const fits = (word: string, typed: string) => word === stem(typed) || word.startsWith(typed)
/** True when every typed word is the start of a word in the text. */
export const matches = (text: string, query: string) => { const t = words(text); return split(query).every((q) => t.some((w) => fits(w, q))) }
