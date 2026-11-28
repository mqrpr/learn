// What Write the characters (write.js) decides without a page: which characters of a word are drawn, and a round's order. Pure.

/** The HSK levels with a list of words to write (public/hanzi/hsk<level>.json, made by scripts/hanzi/build-hanzi.mjs). */
export const WRITE_LEVELS = [1, 2, 3, 4, 5, 6];

const HAN = /[㐀-鿿]/;

/** The characters of a word to draw, in order. */
export const charsOf = (word) => [...word].filter((c) => HAN.test(c));

/** A round's words in a random order: a copy, never the list itself. */
export function shuffled(words, random = Math.random) {
  const out = words.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
