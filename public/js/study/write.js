// Write the characters (#study/write): the learner draws a Chinese character by hand, with a finger or a mouse, and each stroke is checked as
// it's drawn, its order and its shape (HanziWriter, vendored in public/vendor/hanzi-writer, MIT; its stroke data in public/hanzi/strokes, the
// Arphic Public License, public/hanzi/CREDITS.md). Loaded only when the page opens. For now a separate practice: it records no study evidence.

import * as ui from "../lx/ui.js";
import { el } from "../lx/ui.js";
import { t } from "../lx/i18n.js";
import { learning } from "./learning.js";
import { WRITE_LEVELS, charsOf, shuffled } from "./write-rules.js";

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
const library = () => (libraryLoad ??= import("../../vendor/hanzi-writer/index.mjs").then((m) => m.default));

async function strokesOf(char) {
  const response = await fetch(`/hanzi/strokes/${encodeURIComponent(char)}.json`);
  if (!response.ok) throw new Error(`no strokes for ${char}`);
  return response.json();
}

/** Draws the page into `page`; returns { dispose }. */
export function writePage(page, { level = savedLevel() } = {}) {
  let gone = false;
  let writer = null;
  const body = el("div", { class: "lx-stack lx-write" });
  const levels = el(
    "div",
    { class: "lx-write-actions" },
    ...WRITE_LEVELS.map((n) =>
      ui.button(t("study.write.level", { n }), {
        variant: n === level ? "white" : "gray",
        pressed: n === level,
        onclick: () => {
          try {
            localStorage.setItem(LEVEL_KEY, String(n));
          } catch {}
          gone = true;
          writePage(page, { level: n });
        },
      }),
    ),
  );
  page.replaceChildren(levels, body);

  const fail = (text) => !gone && body.replaceChildren(ui.emptyState(text, { pose: "off" }));

  Promise.all([library(), fetch(`/hanzi/hsk${level}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error("list"))))]).then(
    ([HanziWriter, list]) => {
      if (gone) return;
      const words = shuffled(list.words);
      if (!words.length || learning() !== "zh") return fail(t("study.write.none"));
      run(HanziWriter, words);
    },
    () => fail(t("study.write.offline")),
  );

  function run(HanziWriter, words) {
    let index = 0;
    let written = 0;

    function showWord() {
      writer = null;
      const [word, reading, gloss] = words[index];
      const chars = charsOf(word);
      let at = 0;
      const board = el("div", { class: "lx-write-board", "aria-label": t("study.write.draw") });
      const status = el("p", { class: "lx-muted lx-write-status", "aria-live": "polite" });
      // Show me plays the character's strokes (which ends a quiz in progress), then the character is drawn fresh, from its first stroke.
      const hintButton = ui.button(t("study.write.hint"), { variant: "gray", icon: "eye", onclick: () => writer?.animateCharacter({ onComplete: () => !gone && writer && drawChar() }) });
      const skipButton = ui.button(t("study.write.skip"), { variant: "fade", icon: "skip", onclick: advance });
      const nextButton = ui.button(t("study.write.next"), { variant: "white", size: "lg", block: true, onclick: advance });
      nextButton.hidden = true;

      function advance() {
        index = (index + 1) % words.length;
        showWord();
      }

      function drawChar() {
        board.replaceChildren();
        const ink = inkOf("--ink-1", "#111");
        writer = HanziWriter.create(board, chars[at], {
          width: SIZE,
          height: SIZE,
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
        mistakes = 0;
        startQuiz();
      }

      let mistakes = 0;
      function startQuiz() {
        writer.quiz({
          onMistake: () => {
            mistakes++;
            status.textContent = t("study.write.mistakes", { count: mistakes });
          },
          onCorrectStroke: () => {
            if (mistakes) status.textContent = "";
          },
          onComplete: () => {
            at++;
            if (at < chars.length) {
              status.textContent = "";
              setTimeout(() => !gone && drawChar(), 450);
              caption.textContent = chars.length > 1 ? t("study.write.charOf", { n: at + 1, total: chars.length }) : "";
              return;
            }
            written++;
            status.textContent = t("study.write.well");
            hintButton.hidden = true;
            skipButton.hidden = true;
            nextButton.hidden = false;
            progress.textContent = t("study.write.progress", { done: written, total: words.length });
            board.dataset.state = "right";
          },
        });
      }

      const caption = el("p", { class: "lx-muted lx-write-char" }, chars.length > 1 ? t("study.write.charOf", { n: 1, total: chars.length }) : "");
      const progress = el("p", { class: "lx-muted lx-write-progress" }, t("study.write.progress", { done: written, total: words.length }));
      body.replaceChildren(
        el("p", { class: "lx-write-reading", lang: "zh" }, reading),
        el("h2", { class: "lx-write-gloss" }, gloss),
        caption,
        board,
        status,
        el("div", { class: "lx-write-actions" }, hintButton, skipButton),
        nextButton,
        progress,
      );
      drawChar();
    }
    showWord();
  }

  return {
    dispose() {
      gone = true;
      writer = null;
    },
  };
}
