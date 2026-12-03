// Writes what Write the character (public/js/study/write.js) draws from: the words of each HSK pack with their reading and English
// (public/hanzi/<level>.json) and the stroke data of every character they use (public/hanzi/strokes/<char>.json), copied from the
// hanzi-writer-data package (Arphic Public License: public/hanzi/ARPHICPL.TXT ships beside it).
//   node scripts/hanzi/build-hanzi.mjs --data <unpacked hanzi-writer-data/package dir> [--levels 1,2,3]   (default: 1)
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const arg = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const data = arg("--data");
if (!data) {
  console.error("usage: build-hanzi.mjs --data <hanzi-writer-data dir> [--levels 1,2]");
  process.exit(2);
}
const levels = (arg("--levels") ?? "1").split(",").map(Number);
const HAN = /[㐀-鿿]/g;
const outDir = join(root, "public", "hanzi");
mkdirSync(join(outDir, "strokes"), { recursive: true });

let missing = 0;
for (const level of levels) {
  const pack = JSON.parse(readFileSync(join(root, "packs", `hsk-zh-${level}.json`), "utf8"));
  const lower = new Set();
  for (let l = 1; l < level; l++) for (const word of Object.keys(JSON.parse(readFileSync(join(root, "packs", `hsk-zh-${l}.json`), "utf8")).words)) lower.add(word);
  const words = Object.entries(pack.words)
    .filter(([word]) => !lower.has(word)) // a level lists only its own new words, never the lower levels'
    .filter(([word]) => word.match(HAN)?.length === [...word].length) // only words written entirely in characters
    .map(([word, gloss]) => [word, pack.readings?.[word] ?? "", gloss]);
  for (const [word] of words) {
    for (const char of word) {
      const from = join(data, `${char}.json`);
      const to = join(outDir, "strokes", `${char}.json`);
      if (!existsSync(from)) {
        console.error(`no strokes for ${char} (${word})`);
        missing++;
      } else if (!existsSync(to)) copyFileSync(from, to);
    }
  }
  writeFileSync(join(outDir, `hsk${level}.json`), JSON.stringify({ format: "lexicommons-write", level, words }) + "\n");
  console.log(`HSK ${level}: ${words.length} words`);
}
// The characters that have strokes here, for the plan (study/write-rules.js writable): a game asks only for a word it can check.
const have = readdirSync(join(outDir, "strokes")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
writeFileSync(
  join(root, "public", "js", "study", "write-chars.js"),
  `// The characters with stroke data in public/hanzi/strokes (${have.length}): made by scripts/hanzi/build-hanzi.mjs, never edited by hand.\nexport const WRITE_CHARS = new Set([...${JSON.stringify(have.join(""))}]);\n`,
);
process.exit(missing ? 1 : 0);
