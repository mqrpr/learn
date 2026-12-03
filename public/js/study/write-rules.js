// What Write the characters (write.js) decides without a page: which characters of a word are drawn, and a round's order. Pure.

import { WRITE_CHARS } from "./write-chars.js";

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

/** Whether a word can be written here: Mandarin in simplified characters (zh), every character with strokes, at most 4 characters. */
export function writable(word, lang) {
  const chars = charsOf(word ?? "");
  return lang === "zh" && chars.length > 0 && chars.length <= 4 && chars.length === [...word].length && chars.every((c) => WRITE_CHARS.has(c));
}

const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s·'’-]/g, "");
const FOUND = 120;

/** The words of a level that a typed query finds (its characters, its pinyin without tones, or its English), the list's order, at most `limit`; all of them with nothing typed. */
export function findWords(words, query, limit = FOUND) {
  const q = plain(query.trim());
  if (!q) return words.slice(0, limit);
  return words.filter(([word, reading, gloss]) => word.includes(query.trim()) || plain(reading).includes(q) || plain(gloss).includes(q)).slice(0, limit);
}

