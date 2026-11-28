# Chinese lessons: where we stopped (28 Nov 2026)

Everything below is committed on branch `hsk3-chinese-lessons`; commits after `dfdf71f` are local only (nothing pushed).

## Done
- HSK 1–6 packs (`packs/hsk-zh-1..6.json`), starter-zh gap options, placement ("Find your level") for zh.
- Shared grammar revision 2: 86 patterns with long explanations (`library/grammar/zh/`).
- Every sentence tagged against those patterns (4 patterns, budan-erqie, wulun-dou, lian-dou and meiyou-compare, have no tagged sentences yet).
- Per-sentence word notes (`library/notes/hsk-zh-N/`, rebuild with the assembler script described below): HSK 1–5 complete, HSK 6 chunks 1–40 of 46, 1,870 of 2,514 sentences (chunks 41–46 not written). First pass, thin.

## Not started
1. Word-form notes (measure words, separable verbs, character breakdown) and a frequency list (check the license first; else order by HSK level).
2. Word-series packs (one sentence per common word).
3. More word pictures for concrete HSK 1–3 nouns (zh has 40).
4. Independent review by agents that did not write the chunk; short list of doubts for the learner.
5. `SITE_FACTS.lessons.zh` in `public/js/site-facts.js`; a zh test in `test-placement.mjs`; placement UI never tried in a real browser.

## Wrong-meaning cleanup (do this first)
The `words` dictionaries in the packs carry wrong dictionary senses. Seen so far: 故事 "old practice", 鸟 "penis", 累 "to accumulate", 告诉 "to press charges", 读 "comma", 只 "only" (as a measure word) and its pinyin zhī for zhǐ, 汤 "rushing current", 老板 "Robam", 成功 "town", 才 "ability", 满 "Manchu", 台 "Taiwan", 当 "dong", 骑 "saddle horse", 元 "Yuan dynasty", 妻子 "wife and children", 盖 "lid", 花 "flower" for "spend", 帅 "commander-in-chief", 米 "meter" for rice, 云 "to say", 和平 "district", 木头 "blockhead", 脏 "viscera", 过/回/信/住/道 senses, and 地/得/到/为了 split or mis-glossed. Also wrong measure words in sentences (一个桌子/椅子/自行车/桥/文章) and odd English in some `means`. The agents' full list, by sentence id, is in `docs/zh-review-flags.md`.

## Resume
Authoring tools and agent inputs/outputs live in `/mnt/project-files/hsk-zh/` (tools/, notes/in*.json, notes/out*.json). Use at most 3 agents at a time (usage limits).
