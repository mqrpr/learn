// Write the characters (public/js/study/write.js; scripts/hanzi/build-hanzi.mjs): every word of each listed level's file has a reading, an English
// line and a stroke file for each of its characters (so nothing asks for a character it can't check), the stroke files are real
// HanziWriter data, the Arphic license and credits ship with them, the word list matches its pack, and charsOf and shuffled behave.
// Exit 0 = pass.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { charsOf, findWords, shuffled, WRITE_LEVELS } from "../public/js/study/write-rules.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failed = 0;
const check = (ok, what) => {
  if (!ok) {
    failed++;
    console.error("FAIL", what);
  }
};
const read = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));

check(JSON.stringify(charsOf("你好, 1!")) === JSON.stringify(["你", "好"]), "charsOf keeps only characters, in order");
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const a = [1, 2, 3, 4, 5, 6];
const b = shuffled(a, rnd);
check(a.join() === "1,2,3,4,5,6" && b.slice().sort().join() === a.join() && b.join() !== a.join(), "shuffled is a copy with the same words, moved");

const sample = [["吗", "ma", "(question particle)"], ["妈妈", "mā ma", "mama, mommy"], ["好", "hǎo", "good"], ["你好", "nǐ hǎo", "hello"]];
check(findWords(sample, "ma").map((w) => w[0]).join() === "吗,妈妈", "findWords: pinyin without tones, in the list's order");
check(findWords(sample, "hao").map((w) => w[0]).join() === "好,你好", "findWords: tones and spaces ignored (hao, nihao)");
check(findWords(sample, "nihao").map((w) => w[0]).join() === "你好", "findWords: pinyin across a space");
check(findWords(sample, "MOMMY").map((w) => w[0]).join() === "妈妈", "findWords: English, any case");
check(findWords(sample, "好").map((w) => w[0]).join() === "好,你好", "findWords: characters");
check(findWords(sample, "").length === 4 && findWords(sample, "", 2).length === 2 && findWords(sample, "zzz").length === 0, "findWords: nothing typed is all, a limit, no match is none");

for (const level of WRITE_LEVELS) {
  const list = read(`public/hanzi/hsk${level}.json`);
  const pack = read(`packs/hsk-zh-${level}.json`);
  check(list.format === "lexicommons-write" && list.level === level, `HSK ${level}: the list's format`);
  check(list.words.length > 0, `HSK ${level}: has words`);
  for (const [word, reading, gloss] of list.words) {
    check(pack.words[word] === gloss, `HSK ${level}: ${word}'s English is the pack's`);
    check(typeof reading === "string" && reading.length > 0, `HSK ${level}: ${word} has a reading`);
    check(charsOf(word).length === [...word].length, `HSK ${level}: ${word} is all characters`);
    for (const char of charsOf(word)) {
      const file = join(root, "public/hanzi/strokes", `${char}.json`);
      if (!existsSync(file)) {
        check(false, `HSK ${level}: strokes for ${char}`);
        continue;
      }
      const data = JSON.parse(readFileSync(file, "utf8"));
      const n = data.strokes?.length;
      check(n > 0 && data.medians?.length === n && data.radStrokes !== undefined || (n > 0 && data.medians?.length === n), `${char}: strokes and medians match`);
    }
  }
}
// What the pack lists in each level is what a level's list holds: no pack word that is all characters left out.
for (const level of WRITE_LEVELS) {
  const pack = read(`packs/hsk-zh-${level}.json`);
  const list = new Set(read(`public/hanzi/hsk${level}.json`).words.map((w) => w[0]));
  const lower = new Set();
  for (let l = 1; l < level; l++) for (const word of Object.keys(read(`packs/hsk-zh-${l}.json`).words)) lower.add(word);
  for (const word of Object.keys(pack.words)) {
    const whole = charsOf(word).length === [...word].length;
    if (whole && !lower.has(word) && !list.has(word)) check(false, `HSK ${level}: ${word} missing from the list`);
    if (lower.has(word) && list.has(word)) check(false, `HSK ${level}: ${word} is a lower level's word, listed again`);
  }
}
check(existsSync(join(root, "public/hanzi/ARPHICPL.TXT")) && /ARPHIC PUBLIC LICENSE/.test(readFileSync(join(root, "public/hanzi/ARPHICPL.TXT"), "utf8")), "the Arphic license ships with the strokes");
check(/Make Me a Hanzi/.test(readFileSync(join(root, "public/hanzi/CREDITS.md"), "utf8")), "the credits name the data's source");
check(existsSync(join(root, "public/vendor/hanzi-writer/LICENSE.hanzi-writer")), "HanziWriter's license ships with it");
// No stroke file that no listed word needs.
const needed = new Set(WRITE_LEVELS.flatMap((l) => read(`public/hanzi/hsk${l}.json`).words.flatMap(([w]) => charsOf(w))));
const extra = readdirSync(join(root, "public/hanzi/strokes")).filter((f) => !needed.has(f.replace(".json", "")));
check(extra.length === 0, `no stroke file unused (${extra.slice(0, 5)})`);

if (failed) process.exit(1);
console.log("ok: write the characters");
