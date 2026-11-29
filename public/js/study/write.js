// Write the characters (#study/write): the learner draws a Chinese character by hand, with a finger or a mouse, and each stroke is checked as
// it's drawn, its order and its shape (HanziWriter, vendored in public/vendor/hanzi-writer, MIT; its stroke data in public/hanzi/strokes, the
// Arphic Public License, public/hanzi/CREDITS.md). Loaded only when the page or the game opens (session.js writeWordStep: the game Write the character).

import * as ui from "../lx/ui.js";
import { el } from "../lx/ui.js";
import { t } from "../lx/i18n.js";
import { learning } from "./learning.js";
import { WRITE_LEVELS, charsOf, findWords, writable } from "./write-rules.js";

const SIZE = 280;

const LEVEL_KEY = "lx.write.level.v1";
function savedLevel() {
  try {
    const n = Number(localStorage.getItem(LEVEL_KEY));
    if (WRITE_LEVELS.includes(n)) return n;
  } catch {}
  return WRITE_LEVELS[0];
}

const inkOf = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

let libraryLoad = null;
export const library = () => (libraryLoad ??= import("../../vendor/hanzi-writer/index.mjs").then((m) => m.default));

async function strokesOf(char) {
  const response = await fetch(`/hanzi/strokes/${encodeURIComponent(char)}.json`);
  if (!response.ok) throw new Error(`no strokes for ${char}`);
  return response.json();
}

/**
 * Draws `word` into `host`, one character after another, each stroke checked as it's drawn. Handlers: onChar(at, total) as a character starts,
 * onMistake(count) after a wrong stroke (count of this word so far), onDone({ mistakes }) once every character is written. Returns { hint(), destroy() }:
 * hint plays the character's strokes, then the character is drawn fresh; destroy stops it all (nothing is called after).
 */
export function writeWord(HanziWriter, host, word, { onChar = () => {}, onMistake = () => {}, onDone = () => {}, size = SIZE } = {}) {
  const chars = charsOf(word);
  let gone = false;
  let writer = null;
  let at = 0;
  let mistakes = 0;
  const board = el("div", { class: "lx-write-board", "aria-label": t("study.write.draw") });
  board.style.width = `${size}px`;
  board.style.height = `${size}px`;
  host.replaceChildren(board);

  function drawChar() {
    if (gone) return;
    board.replaceChildren();
    const ink = inkOf("--ink-1", "#111");
    writer = HanziWriter.create(board, chars[at], {
      width: size,
      height: size,
      padding: 12,
      showCharacter: false,
      showOutline: true,
      strokeColor: ink,
      outlineColor: inkOf("--ink-4", "#bbb"),
      highlightColor: inkOf("--go", "#2a8"),
      drawingColor: ink,
      drawingWidth: 6,
      showHintAfterMisses: 2,
      highlightOnComplete: true,
      charDataLoader: (char, onLoad, onError) => strokesOf(char).then(onLoad, onError),
    });
    onChar(at, chars.length);
    writer.quiz({
      onMistake: () => !gone && onMistake(++mistakes),
      onComplete: () => {
        if (gone) return;
        at++;
        if (at < chars.length) return void setTimeout(drawChar, 450);
        board.dataset.state = "right";
        onDone({ mistakes });
      },
    });
  }
  drawChar();
  return {
    // Show me plays the character's strokes (which ends the quiz in progress), then it's drawn fresh from its first stroke.
    hint: () => writer?.animateCharacter({ onComplete: drawChar }),
    destroy() {
      gone = true;
      writer = null;
    },
  };
}

/** Draws the page into `page`: pick what to write (a level, a search, your own characters, or a random word), then write it. Returns { dispose }. */
export function writePage(page, { level = savedLevel() } = {}) {
  let gone = false;
  let current = null;
  const head = ui.pageTitle(t("study.write.title"));
  const levels = el(
    "div",
    { class: "lx-write-levels" },
    ...WRITE_LEVELS.map((n) =>
      ui.button(t("study.write.level", { n }), {
        variant: n === level ? "white" : "gray",
        pressed: n === level,
        onclick: () => {
          try {
            localStorage.setItem(LEVEL_KEY, String(n));
          } catch {}
          current?.destroy();
          gone = true;
          writePage(page, { level: n });
        },
      }),
    ),
  );
  const body = el("div", { class: "lx-stack lx-write" });
  page.replaceChildren(head, levels, body);

  const fail = (text) => !gone && body.replaceChildren(ui.emptyState(text, { pose: "off" }));

  Promise.all([library(), fetch(`/hanzi/hsk${level}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error("list"))))]).then(
    ([HanziWriter, list]) => {
      if (gone) return;
      if (!list.words.length || learning() !== "zh") return fail(t("study.write.none"));
      run(HanziWriter, list.words);
    },
    () => fail(t("study.write.offline")),
  );

  function run(HanziWriter, words) {
    let written = 0;
    const randomWord = () => words[Math.floor(Math.random() * words.length)];

    // Choosing: a search over the level's words (or characters you type yourself), the list under it, and a random word.
    function pick() {
      current?.destroy();
      current = null;
      head.hidden = levels.hidden = false;
      const list = el("ul", { part: "list", class: "lx-write-found" });
      const draw = (query) => {
        const typed = query.trim();
        const own = typed && charsOf(typed).length === [...typed].length && writable(typed, "zh") && !words.some(([word]) => word === typed) ? [[typed, "", ""]] : [];
        const rows = [...own, ...findWords(words, query)];
        list.replaceChildren(
          ...(rows.length
            ? rows.map((entry) =>
                el(
                  "li",
                  { class: "lx-write-cell" },
                  el(
                    "button",
                    { type: "button", class: "lx-write-tile", onclick: () => write(entry) },
                    el("span", { class: "lx-write-tile-hanzi", lang: "zh" }, entry[0]),
                    el("span", { class: "lx-write-tile-reading" }, entry[1] || t("study.write.yours")),
                    ...(entry[2] ? [el("span", { class: "lx-write-tile-gloss" }, entry[2])] : []),
                  ),
                ),
              )
            : [el("li", { class: "lx-muted lx-write-none" }, t("study.write.noMatch"))]),
        );
      };
      const search = ui.searchField({ label: t("study.write.find"), oninput: draw, onsubmit: draw });
      body.replaceChildren(search, ui.button(t("study.write.random"), { variant: "calm", block: true, icon: "moved", onclick: () => write(randomWord()) }), list);
      draw("");
    }

    // Writing one word: its English and reading over the board.
    function write([word, reading, gloss]) {
      current?.destroy();
      head.hidden = levels.hidden = true;
      const host = el("div", { class: "lx-write-host" });
      const status = el("p", { class: "lx-muted lx-write-status", "aria-live": "polite" });
      const caption = el("p", { class: "lx-muted lx-write-char" });
      const progress = el("p", { class: "lx-muted lx-write-progress" }, written ? t("study.write.written", { count: written }) : "");
      const hintButton = ui.button(t("study.write.hint"), { variant: "gray", icon: "eye", onclick: () => current?.hint() });
      const skipButton = ui.button(t("study.write.skip"), { variant: "fade", icon: "skip", onclick: () => write(randomWord()) });
      const chooseButton = ui.button(t("study.write.choose"), { variant: "fade", icon: "search", onclick: pick });
      const nextButton = ui.button(t("study.write.next"), { variant: "white", size: "lg", block: true, onclick: () => write(randomWord()) });
      nextButton.hidden = true;
      body.replaceChildren(
        ...(reading ? [el("p", { class: "lx-write-reading", lang: "zh" }, reading)] : []),
        el("h2", { class: "lx-write-gloss" }, gloss || t("study.write.custom")),
        caption,
        host,
        status,
        el("div", { class: "lx-write-actions" }, hintButton, skipButton, chooseButton),
        nextButton,
        progress,
      );
      current = writeWord(HanziWriter, host, word, {
        onChar: (at, total) => {
          caption.textContent = total > 1 ? t("study.write.charOf", { n: at + 1, total }) : "";
          status.textContent = "";
        },
        onMistake: (count) => (status.textContent = t("study.write.mistakes", { count })),
        onDone: () => {
          written++;
          status.textContent = t("study.write.well");
          hintButton.hidden = true;
          skipButton.hidden = true;
          nextButton.hidden = false;
          progress.textContent = t("study.write.written", { count: written });
        },
      });
    }
    pick();
  }

  return {
    dispose() {
      gone = true;
      current?.destroy();
    },
  };
}
