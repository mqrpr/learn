// Write the characters on a phone (study/write.js, HanziWriter): the page draws a word's English and reading over an empty square; a stroke drawn
// wrongly (against the order) is a mistake, said and not kept; then every character of the word drawn by its own strokes' medians, in order,
// by real pointer input, completes it ("Well written", Next word). Also: a hint plays without error, nothing is asked of any other site (CSP),
// the page's own files only, and no console error. The app's files are served by the check itself (no server needed).
// node scripts/write-check.mjs <outDir> [--words 3]   (exit 0 = pass)
// Through gpu.py's parallel lane, from the channel repo root:
//   python3 pipelines/lyric-video/tools/gpu.py run --who <you> --label "write check" --kind parallel -- \
//     node 08-lexicommons/app/scripts/write-check.mjs <outDir>

import { createServer } from "node:http";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "./quiet-browser.mjs";

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const outArg = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!outArg) {
  console.error("usage: write-check.mjs <outDir> [--words 3]");
  process.exit(64);
}
const OUT = resolve(outArg);
mkdirSync(OUT, { recursive: true });
const PUBLIC = join(fileURLToPath(import.meta.url), "../..", "public");
const WORDS = Number(flag("--words", 3));

const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const PAGE = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>write check</title>
<link rel=stylesheet href=/css/lx/tokens.css><link rel=stylesheet href=/css/lx/base.css><link rel=stylesheet href=/css/lx/components.css><link rel=stylesheet href=/css/lx/study-screens.css>
<body><div id=page></div><script type=module src=/check.js></script></body>`;
const SCRIPT = `import { writePage } from "/js/study/write.js"; window.__done = writePage(document.getElementById("page")); window.__ready = true;`;
const requests = [];
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  requests.push(path);
  if (path === "/check.html") return res.writeHead(200, { "content-type": "text/html" }).end(PAGE);
  if (path === "/check.js") return res.writeHead(200, { "content-type": "text/javascript" }).end(SCRIPT);
  const file = normalize(join(PUBLIC, path));
  if (!file.startsWith(PUBLIC)) return res.writeHead(403).end();
  try {
    if (!statSync(file).isFile()) throw new Error();
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;

let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${what}`);
  if (!ok) failed++;
};

const SIZE = 280;
const PAD = 12;
const SCALE = (SIZE - 2 * PAD) / 1024;
// HanziWriter's own mapping (its Positioner): the character's points are drawn flipped, 124 units below the baseline.
const toScreen = ([x, y]) => [PAD + x * SCALE, SIZE - (PAD + 124 * SCALE) - y * SCALE];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: false, deviceScaleFactor: 1 });
await context.addInitScript(() => localStorage.setItem("lx.learning.v1", JSON.stringify({ lang: "zh", from: "en" })));
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const list = JSON.parse(readFileSync(join(PUBLIC, "hanzi/hsk1.json"), "utf8")).words;

async function draw(points) {
  const box = await page.locator(".lx-write-board").boundingBox();
  const [first, ...rest] = points.map(toScreen);
  await page.mouse.move(box.x + first[0], box.y + first[1]);
  await page.mouse.down();
  for (const p of rest) await page.mouse.move(box.x + p[0], box.y + p[1], { steps: 4 });
  await page.mouse.up();
}

await page.goto(`${base}/check.html`);
await page.waitForFunction(() => window.__ready && document.querySelector(".lx-write-found li"), null, { timeout: 15000 });
check(true, "the page opens on its choice of what to write");

// Choosing: the level's words listed; a search by pinyin, English or characters; characters typed that aren't on the list offered as your own.
const found = async () => page.locator(".lx-write-found li").allTextContents();
const all = (await found()).length;
check(all > 5, `the list starts with words (${all})`);
// The words are square tiles: hanzi, reading, English; a row of them side by side, each at least 44 px, none wider than the screen.
const tiles = await page.locator(".lx-write-tile").evaluateAll((els) => els.slice(0, 12).map((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, x: r.x, y: r.y, hanzi: !!e.querySelector(".lx-write-tile-hanzi")?.textContent, reading: !!e.querySelector(".lx-write-tile-reading")?.textContent, gloss: !!e.querySelector(".lx-write-tile-gloss")?.textContent }; }));
check(tiles.length === 12 && tiles.every((x) => Math.abs(x.w - x.h) < 2 && x.w >= 44 && x.x + x.w <= 390 && x.hanzi && x.reading && x.gloss), "each word is a square tile with hanzi, reading and English");
check(tiles.filter((x) => x.y === tiles[0].y).length >= 3, "tiles sit side by side");
await page.screenshot({ path: join(OUT, "tiles.png") });
await page.locator('[data-part="search-field"] input').fill("ma");
await page.waitForTimeout(150);
check((await found()).some((row) => row.includes("吗")), "a search by pinyin finds 吗");
await page.locator('[data-part="search-field"] input').fill("mommy");
await page.waitForTimeout(150);
check((await found()).some((row) => row.includes("妈妈")), "a search by English finds 妈妈");
await page.locator('[data-part="search-field"] input').fill("zzzz");
await page.waitForTimeout(150);
check((await found()).length === 1 && /Nothing matches/.test((await found())[0]), "a search with no match says so");
await page.locator('[data-part="search-field"] input').fill("你好");
await page.waitForTimeout(150);
const first = (await found())[0];
check(first.includes("你好") && first.includes("Write what you typed"), `typed characters are offered as your own: ${first}`);
await page.locator(".lx-write-found button").first().click();
await page.waitForFunction(() => document.querySelector(".lx-write-board svg"), null, { timeout: 8000 });
check((await page.locator(".lx-write-gloss").textContent()) === "Your own word", "your own word is written under that name");
await page.locator("button", { hasText: "Choose a word" }).click();
await page.waitForFunction(() => document.querySelector(".lx-write-found li"), null, { timeout: 5000 });
check(true, "Choose a word goes back to the list");
await page.locator("button", { hasText: "Surprise me" }).click();
await page.waitForFunction(() => document.querySelector(".lx-write-board svg"), null, { timeout: 8000 });
check(true, "Surprise me starts a word");

for (let round = 0; round < WORDS; round++) {
  const reading = await page.locator(".lx-write-reading").textContent();
  const gloss = await page.locator(".lx-write-gloss").textContent();
  const entry = list.find((w) => w[1] === reading && w[2] === gloss);
  check(Boolean(entry), `round ${round + 1}: the word shown (${reading}, ${gloss}) is on the list`);
  if (!entry) break;
  const chars = [...entry[0]];
  for (let c = 0; c < chars.length; c++) {
    // The next character of a word comes in after a beat, its caption first.
    if (chars.length > 1) await page.waitForFunction((n) => document.querySelector(".lx-write-char")?.textContent.startsWith(`Character ${n} `), c + 1, { timeout: 5000 });
    await page.waitForFunction(() => document.querySelector(".lx-write-board svg"), null, { timeout: 5000 });
    await page.waitForTimeout(900);
    const data = JSON.parse(readFileSync(join(PUBLIC, "hanzi/strokes", `${chars[c]}.json`), "utf8"));
    if (round === 0 && c === 0) {
      // A first stroke in the wrong place (a short line in the square's corner) is a mistake and the character goes on.
      await draw([[40, 40], [90, 60], [150, 30]]);
      await page.waitForTimeout(300);
      const said = (await page.locator(".lx-write-status").textContent()).trim();
      check(/stroke to fix/.test(said), `a wrong stroke is told: "${said}"`);
      await page.locator("button", { hasText: "Show me" }).click();
      await page.waitForTimeout(Math.max(4000, 1800 * data.medians.length)); // its strokes play (a long character takes seconds), then the character is drawn fresh
      check(errors.length === 0, "Show me plays with no error");
      await page.screenshot({ path: join(OUT, "mistake.png") });
    }
    for (const median of data.medians) {
      await draw(median);
      await page.waitForTimeout(150);
    }
  }
  await page.waitForFunction(() => /Well written/.test(document.querySelector(".lx-write-status")?.textContent ?? ""), null, { timeout: 8000 }).then(
    () => check(true, `round ${round + 1}: ${entry[0]} written, "Well written"`),
    () => check(false, `round ${round + 1}: ${entry[0]} never completed`),
  );
  if (round === 0) await page.screenshot({ path: join(OUT, "written.png") });
  const next = page.locator("button", { hasText: "Next word" });
  check(await next.isVisible(), `round ${round + 1}: Next word is offered`);
  await next.click();
}

const foreign = requests.filter((p) => !/^\/(check\.|js\/|css\/|vendor\/|hanzi\/|fonts\/|icons\/|favicon)/.test(p));
check(foreign.length === 0, `only the app's own files were asked for ${foreign.slice(0, 3)}`);
check(errors.length === 0, `no console error ${errors.slice(0, 2)}`);
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
