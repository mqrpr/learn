// Write the character as a game (plan.js GAMES "write-word", lesson.js writeWordStep, write-rules.js writable), on the real HSK packs in plain Node:
//   - only offered for Mandarin in simplified characters (gameHere); a Study tile in its own Writing group, none for another language;
//   - a step only for a word every character of which has strokes, and the step is that word, its English and its unit;
//   - a lesson of Chinese writes out its first new words; the game on its own plans write-word steps (after a few words met, for someone who has studied nothing), and its answers are evidence of
//     saying the word (progress.js TESTS); Practice takes it in its turn with the other word games (plan.js WORD_GAMES, wordGameStep);
//   - a word the stroke data can't check (Traditional characters, a Latin letter, five characters) is never asked.
// node scripts/test-write-game.mjs   (exit 0 = pass)
import "./fixtures/library-grammar.mjs";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { clearProgress, TESTS } from "../public/js/study/progress.js";
import { GAMES, GAME_MODES, gameHere, planSession, modeOf } from "../public/js/study/plan.js";
import { savePack } from "../public/js/study/packs.js";
import { setLearning } from "../public/js/study/learning.js";
import { writable } from "../public/js/study/write-rules.js";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
let failed = 0;
const ok = (cond, what) => {
  console.log(`${cond ? "ok  " : "FAIL"}  ${what}`);
  if (!cond) failed++;
};

ok(GAMES["write-word"]?.mode === "write" && modeOf("write-word") === "write" && GAME_MODES.some((m) => m.id === "write"), "Write the character is a game in a Writing group");
// game-modes.js draws on the page (voice.js), so its list is read as text.
ok(/QUICK_GAMES = \[[^\]]*"write-word"/.test(readFileSync(join(APP, "public/js/study/game-modes.js"), "utf8")) && TESTS["write-word"]?.skill === "say" && TESTS["write-word"]?.test === "recall", "it is on Study's list and its answers are evidence of saying the word");
ok(gameHere("write-word", "zh") && !gameHere("write-word", "nl") && !gameHere("write-word", "zh-Hant") && gameHere("type-word", "nl"), "offered only for zh; the other games for every language");
ok(GAME_MODES.at(-1).id === "write" && GAME_MODES.at(-1).name === "Writing", "Study's last section is Writing");
ok(writable("你好", "zh") && !writable("你好", "zh-Hant") && !writable("你好", "nl") && !writable("ab", "zh") && !writable("你好你好你", "zh") && !writable("", "zh") && !writable("你好!", "zh"), "writable: simplified words with strokes only");

setLearning("zh", "en");
const saved = await savePack(JSON.parse(readFileSync(join(APP, "packs", "hsk-zh-1.json"), "utf8")));
ok(saved.ok, `hsk-zh-1 saved ${saved.ok ? "" : JSON.stringify(saved.errors?.slice(0, 2))}`);
await clearProgress();

const game = planSession("game", "write-word", Date.now());
const steps = game.steps ?? [];
const written = steps.filter((s) => s.kind === "write-word");
ok(written.length > 0, `the game plans write-word steps for zh: ${steps.map((s) => s.kind).join(",")}`);
ok(written.every((s) => writable(s.text, "zh") && s.unit && s.means && s.skill === "say"), "each is a word the strokes cover, with its unit, English and skill");
console.log(`      e.g. ${written.slice(0, 4).map((s) => `${s.text} (${s.means})`).join(", ")}`);

// A lesson of Chinese writes out its first new words at the end of its words.
const lesson = planSession("lesson", undefined, Date.now());
const lessonSteps = (lesson.steps ?? []).map((s) => s.kind);
ok(lessonSteps.filter((k) => k === "write-word").length >= 1 && lessonSteps.filter((k) => k === "write-word").length <= 2, `a zh lesson has one or two write-word steps: ${lessonSteps.join(",")}`);
ok((lesson.steps ?? []).filter((s) => s.kind === "write-word").every((s) => writable(s.text, "zh")), "each is a word the strokes cover");

setLearning("nl", "en");
const other = planSession("game", "write-word", Date.now());
ok(!(other.steps ?? []).some((s) => s.kind === "write-word"), "another language never plans one");
process.exit(failed ? 1 : 0);
