# План: нови функции

Spec for whoever implements these (Gemini or Claude). UI text stays in Macedonian, matching the app.

The approved mockups are in `docs/mockup/`, one file per screen, prefixed with the phase number (e.g. `3-ureduvanje.dc.html` = Phase 3). They are design-tool source, not app code: read them for exact layout, colors, sizes, spacing and copy (inline `style="…"`), and the small script at the bottom for how controls behave. `{{name}}` holes, `<sc-for>` (loop) and `<sc-if>` (condition) are template syntax; don't copy them into the app. Reimplement in the app's own style (`src/style.css` classes and CSS variables, light and dark theme). The numbers in the mockups (card counts, dates) are examples.

## Ground rules

- `Vezbanje.html` is generated: edit `src/app.js`, `src/style.css`, `src/body.html`, `build.mjs`, then run `node build.mjs`. It must finish with no errors.
- One phase per git branch. Only one agent touches `src/app.js` at a time; merge before starting the next phase that touches it.
- Never renumber a question's `n` and never change a subject's `id` (progress is keyed on them: localStorage `<id>-state`, `<id>-test`).
- Keep the existing look: `--blue`, cards `.panel`/`.stile`, segmented control `.seg`, system font, light and dark themes, works at phone width (< 860px uses the drawer).
- After each phase: open `Vezbanje.html`, try the feature on desktop and at phone width, in light and dark.
- Existing code to know: per-subject state `S` (`blank()`: `v,u,cards,intros,…`, settings in `S.set`, exam date `S.set.exam`), `save()`, `inSub(sub,fn)` to run code against another subject's state, `homeData()`/`renderHome()` (home screen), `cmLists()`, `cmPick()`, `startCM()` (the „Учи сè за денес“ mix, block size `CMN=5`), `forecast()`, `learnLists()`, `readiness()`. Account sync via `window.claude` (`connect()`, `syncSubject()`) only works when hosted as a Claude artifact.

## Phase 1: first launch, subject stage, priorities, weighted „Учи сè за денес“ (ГОТОВО, освен „kol“ во subject.json, види „Статус“)

**First launch (only when no subject has been chosen yet):**
1. Step 1 „Кои предмети ги имаш?“: list of all subjects with a round check on each, then a dashed row „+ Додај предмет“ (opens Phase 4; until then hide it), then the button „Почни со N предмети“. Store the chosen ids in `localStorage['study-subjects']`. The subject menu and home screen show only chosen subjects. Поставки gets a „Предмети“ row to change the selection.
2. Step 2 „Каде си со секој предмет?“: one card per chosen subject, collapsible:
   - Segmented: „Колоквиуми“ / „Испитна сесија“.
   - Колоквиуми: 1. колоквиум and 2. колоквиум, each with a date and a result (Претстои / Положен / Паднат). Text under: which sections the current kolokvium covers.
   - Испитна сесија: „Која шанса ти е оваа сесија?“ three buttons „1. шанса“ / „2. шанса“ / „Последна“ (last one turns red when selected), and the exam date.
   - „Колку ти е важен?“ segmented: Ниска / Нормална / Висока.
   - Badge on the card header: „Последна шанса“ (white on red) or „Висок приоритет“ / „Нормален“ / „Низок приоритет“.
   - The same card is available later from the subject's План screen.

**Rules (FEIT):** a subject has 2 kolokviumi; passing both = done, no exam. Failing either one = the WHOLE subject goes to the session (no partial retake). Then up to 3 session chances.

**Data**, in `S.set.stage` of each subject:
```json
{ "mode": "kol", "kols": [ {"date":"2026-11-14","res":"pass"}, {"date":"2027-01-20","res":null} ], "imp": 2 }
{ "mode": "ses", "chance": 3, "date": "2027-01-28", "imp": 2 }
{ "mode": "done" }
```
`imp`: 1 low, 2 normal, 3 high. Keep `S.set.exam` in sync with the next relevant date, so the existing plan, tests and calendar keep working.

**Kolokvium scope:** `subject.json` gets optional `"kol": [[0,1,2],[3,4,5]]` (section indexes per kolokvium). In `kol` mode the plan and „Учи сè“ use only the current kolokvium's sections (new cards only; reviews of already-seen cards from other sections still come). No `kol` in subject.json = all sections. Add `kol` to the 4 existing subjects (ask the owner which sections belong to which kolokvium if unclear).

**Transitions:** when a kolokvium/exam date has passed and its result is unknown, the home screen asks „Како помина …?“ with Положен / Паднат.
- kol 1 passed: move on to kol 2. Both passed: `done` (hidden from „Учи сè“, shown as „Положен“).
- any kol failed: `ses`, chance 1, ask for the session date.
- session failed: chance + 1 (max 3), ask the next date. Session passed: `done`.

**Weight** of a subject: `weight = importance × chance × closeness`
- importance: low 0.6, normal 1, high 1.5
- chance: kol or 1st chance 1, 2nd 1.5, last 3
- closeness (days to its next date): ≤ 7 → ×2, ≤ 21 → ×1.4, else ×1

**„Учи сè за денес“** (home card):
- „Колку време имаш?“ segmented: 30 мин / 1 ч / 2 ч / Сè по план (remember the last choice).
- Time estimate: 0.75 min per review, 2 min per new card (or reuse the app's existing estimate `estMin` if it exists).
- Each subject gets `budget × weight / Σweight` minutes. Inside its share: due reviews first, then new cards (up to the plan's daily new count). Leftover minutes go to the next subject by weight (reviews, then new). „Сè по план“ = everything due + the plan's new cards, ordered by weight.
- Block order in `startCM()`: subjects sorted by weight, block length scaled by weight (e.g. `max(2, round(9 × w / maxW))` instead of the fixed `CMN`).
- Show: a stacked bar of minutes per subject in subject colors; a table „Предмет и зошто / Тежина % / Повторувања X од Y / Нови X од Y / Време“; the „Зошто“ line (e.g. „Последна шанса · јануарска сесија · за 54 дена“, red and bold for last chance); a line „Редослед: МПС 9 → ДС 3 → ВиС 2 …“; if something was cut: „Одложени за утре: … картички.“

## Phase 2: Pomodoro (ГОТОВО, види „Статус“ најдолу)

- Top bar, next to the theme button: a chip with a small progress ring and the time left (orange during focus, green during a break). Hidden when the timer is off. Clicking opens a popover:
  - Big time, play/pause, skip.
  - Steppers: Фокус (5–120, step 5, default 25), Кратка пауза (1–30, default 5), Долга пауза (5–60, default 15), Круга до долга пауза (2–8, default 4).
  - Presets: 25/5, 50/10, 90/15, Свое.
  - Checkboxes: „Звук и известување на крај“, „Пауза = скриј ги картичките“.
  - Line: „Денес: 3 круга · 75 мин фокус.“
- Phone (< 860px): opening it shows a full-screen sheet with a big ring (280px), the presets as 4 buttons, „Почни/Пауза“ in the middle, reset and skip on the sides, and „Продолжи со учење“ at the bottom.
- Store the end timestamp, not a ticking counter: survives reloads and sleeping tabs. Settings and the daily focus minutes in localStorage (`study-pomo`). Focus minutes appear in Статистика.
- Notification API only if the user allows it; a short sound via WebAudio. Do not promise alerts on a locked phone.

## Phase 3: Editing mode

- A new tab „Уредување“ in the top segmented control (after Статистика). No separate admin screen.
- Left column (~270px): search, questions grouped by section (small grey uppercase headers), each row: number, title (ellipsis), small dot: orange = changed, grey + strikethrough = deleted, green = new. Selected row: blue background, white text. „+ Ново прашање“ at the bottom.
- Center: the question card exactly as in Учење, but editable in place: click the title or a paragraph to edit (light blue hover, blue ring on focus). Only the paragraph being edited shows its Markdown source, with a small toolbar: B, I, код, ∑ (formula), слика. Below the answer „+ пасус, код, формула или слика“. Section „ЗА САМООЦЕНУВАЊЕ“: the `k` items as editable checklist rows with ×, and „+ точка“.
- Right column (~260px) „ДЕТАЛИ“: Дел (select), Извор (`src`/`ref`), Приоритет A/B segmented, „Сменето: …“, „Спореди со оригиналот“, red text button „Избриши го прашањето“.
- Floating dark pill at the bottom center, only when there are changes: „3 изменети · 1 избришано · 1 ново“, „Врати сè“, „Испрати поправки“ (Phase 6). Autosave, „Се чува автоматски“ in the top bar.
- Storage: an overlay per subject `localStorage['<id>-edits']` = `{ "<n>": {…changed fields} | {"del":true}, "new": [ …questions with n starting at max(n)+1000 ] }`. Applied on top of the built-in questions at load. Deleting only hides (progress kept). If the built-in question changed since the edit, show „Оригиналот е сменет“ on it.

## Phase 4: Own subjects (manual and with AI) (ГОТОВО, види „Статус“)

- „+ Додај предмет“ opens a wizard. Stepper chips at the top: 1 Основно → 2 Прашања → 3 Провери → 4 Испрати (по желба).
- Step 1: name, exam type (Испит/Колоквиум), color: 16 swatches in a wrapping row (`#378ADD #1E5BB8 #4FB3E8 #5E5CE6 #7F77DD #A65BC8 #8E3FA8 #B07BAC #D4537E #E066B0 #17A2B8 #0E8A8A #8B6F5A #A0826D #6B7A8F #4A4E69`) plus „+ Своја боја“ (`<input type="color">`). No red/orange/yellow/green (those mean knowledge levels in the ring): if a custom color's hue is in that range, say „Оваа боја личи на нивоата, избери друга“. Suggest a swatch no other chosen subject uses. The color can also be changed later in Поставки for any subject (stored per subject, overrides subject.json), sections (chips + „+ дел“), which sections belong to kol 1 / kol 2, „Има формули“ checkbox. Then two choice cards: „Рачно“ and „Со AI (препорачано)“.
- Рачно: opens the Phase 3 editor on the empty subject.
- Со AI, four cards:
  1. „Сите материјали во една папка“ with an example folder tree (predavanja/, zbirka.pdf, AV/, LV/, ispiti/).
  2. „Отвори AI што чита датотеки“ (Claude Code, Gemini CLI…), model table from README (math → Gemini Neon high, programming/other → Claude Opus 5.5 high), link to README's student discount section.
  3. „Копирај промпт“: chips showing what is pre-filled (id, sections, kolokvium split, format v1, self-check), a dark preview of the prompt, and the note that this is not PROMPT.md from the repo but one complete prompt that ends with a .zip.
  4. „Увези го резултатот“: drop zone for a .zip or a folder (`webkitdirectory`). Then a result box: „X.zip е во ред · 84 прашања во 3 дела · 12 слики“, the warnings, „Поправи ги во уредувачот“ and „Копирај ги грешките за AI“.
- In-app prompt: built by `build.mjs` from PROMPT.md stage 1–2 plus a NEW section in PROMPT.md, „Извоз за апликацијата“, that contains: the subject block filled by the app (id, name, exam, math, sections, kol split), the question format v1 (fields `n,s,t,q,a,k,h,type,ref,src,g,intro,ord,steps,pr,sim,examOnly`, `subject.json` fields incl. `tracks`, `blueprints`, `exams`, `kol`, `"fmt":1`) with one short example each of an intro, a theory question and a problem, the instruction to write and run a small check script and fix every error, images as webp/svg under ~200 KB, output `_Vezbanje/<id>.zip` with `subject.json`, `questions/`, `img/`. Keep PROMPT.md's existing step 2 for repo contributors.
- Validation: move the checks from `build.mjs` into `src/validate.js`, used by both `build.mjs` and the import.
- Storage: own subjects (JSON + images) in IndexedDB (localStorage is too small). They appear in the subject list like built-in ones. Unzip with a small vendored library (e.g. fflate) in `vendor/`.

## Phase 5: Phone app (ГОТОВО, види „Статус“)

- `manifest.webmanifest` + icons + a service worker that caches `Vezbanje.html` and `vendor/` for offline use. Works on GitHub Pages. The downloaded single file keeps working without it.
- The layout already works on phones; just check the new screens at 375px.

## Phase 6: Sync and „Испрати на GitHub“ (Cloudflare Worker) (ГОТОВО, види „Статус“)

One Worker in `worker/`, deployed by the owner on their own free Cloudflare account (the owner creates the account and the GitHub token, not the AI).

**Sync („Поставки › Уреди“):**
- No accounts. A sync code like `ТИГАР-ЛАМБА-7Q2K` (two random words + 4 chars, ≥ 60 bits). Show: status „Синхронизирано пред 2 мин“, the code + „Копирај“, a warning „Кој го има кодот, го гледа и менува твојот напредок“, a list of devices, „Нов код“, „Исклучи синхронизација“, a QR code that opens the app with the code (`#sync=…`), steps for adding to the phone home screen, and an input „Имаш код од друг уред?“ + „Поврзи“.
- Syncs: progress per subject, chosen subjects, stages/priorities, own subjects and edits, pomodoro settings and focus minutes.
- Merge per card (keep the card with the later last-review time) and per setting, NOT whole-subject last-write-wins as `syncSubject()` does today; otherwise studying offline on two devices loses progress. Works offline, merges on reconnect.
- Worker storage: KV or D1, key = hash of the code. Size limit per user.

**„Испрати на GitHub“** (after adding a subject, and „Испрати поправки“ from the editor):
- Screen: success header („Сигнали и системи е додаден · 84 прашања · 3 дела · веќе можеш да учиш“), „Сподели го со сите студенти“, fields „Твое име или прекар (по желба)“, „Кој модел го користеше?“ (select), „Белешка (по желба)“, a box with what is sent and what is not („Не се испраќа твојот напредок, ниту изворните PDF-ови“), a required checkbox „Ги проверив повеќето одговори со материјалите и имам право да ги споделам“, a black button with the GitHub logo „Испрати на GitHub“, then a green confirmation with a link to the PR. Footer: no GitHub account needed.
- The Worker holds a fine-grained GitHub token limited to this repo (contents + pull requests). It creates a branch, commits `subjects/<id>/` (or the edited question files) and opens a PR with name, model and note in the description. Limits: max size (~10 MB), rate limit per IP, re-run the validation on the server. The owner reviews every PR before merging.
- Fallback without the Worker: download the .zip and open a prefilled GitHub issue.

## Статус

| Фаза | Статус |
|---|---|
| 1. Избор на предмети, приоритети, „Учи сè за денес“ | **готово** (branch `faza-1`, Claude). Останува: `"kol"` во subject.json на 4-те предмети |
| 2. Помодоро | **готово** (branch `pomodoro`, Claude) |
| Поправки по 1 и 2, нов „Каде си“ | **готово** (на `main`, Claude) |
| 3. Уредување | **готово** (branch `faza-3`, Claude) |
| 4. Свои предмети (рачно и со AI) | **готово** (branch `faza-4`, Claude) |
| 5. Апликација за телефон | **готово** (branch `faza-5`, Claude) |
| 6. Синхронизација и „Испрати на GitHub“ | **готово** (branch `faza-6`, Claude). Останува: сопственикот да го постави Worker-от (`worker/README.md`) |

## Што останува (по ред)

Фазите 1 и 2 и сите поправки по нив се готови и се на `main`. Останува:

1. **`"kol"` за 4-те постоечки предмети** (мало, му треба на сопственикот). Во `subjects/<id>/subject.json` за ДВ, ВиС, ДС и МПС: кои делови (`sections`) се за 1-ви, а кои за 2-ри колоквиум, на пр. `"kol": [[0,1,2],[3,4]]`. Сопственикот треба да ја каже поделбата. Додека ја нема, колоквиумот ги опфаќа сите делови и „Сега учиш само: …“ не се прикажува.
2. **Фаза 3: Уредување.** Нов таб „Уредување“, прашањето се уредува на место, преклоп `<id>-edits` во localStorage, пилула „Врати сè / Испрати поправки“. Целиот опис е горе. Мокап: `docs/mockup/` (Editor).
3. **Фаза 4: Свои предмети (рачно и со AI).** „+ Додај предмет“ на првото отворање и во „Предмети и приоритети“ (уште го нема), волшебник во 4 чекори, 16 бои + „Своја боја“ (бојата да може да се смени и за постоечките предмети во Поставки), промпт во апликацијата, увоз на .zip во IndexedDB, `src/validate.js` заеднички за `build.mjs` и увозот. Мокапи: AddSubject, AiGuide.
4. **Фаза 5: Апликација за телефон.** `manifest.webmanifest`, икони (веќе ја има `src/icon.png`) и service worker за работа без интернет. Да се проверат новите екрани на 375px.
5. **Фаза 6: Синхронизација и „Испрати на GitHub“.** Cloudflare Worker во `worker/`: код за синхронизација (спојување по картичка, не цел предмет) и PR преку GitHub токен. **Сопственикот** го прави Cloudflare профилот и fine-grained токенот, не AI. Треба да се синхронизираат и: `study-subjects`, `study-budget`, `study-budh`, `S.set.stage`, `study-pomo` (`set` и `days`).

Phase 6 is done (branch `faza-6`). What was built:
- `worker/` (Cloudflare Worker + D1): `src/index.js`, `wrangler.toml`, `schema.sql`, `README.md` with the owner's steps (Cloudflare account, D1, fine-grained token, deploy, `worker/url.txt`). `build.mjs` reads the address from `worker/url.txt` (or `VEZBANJE_WORKER`) into `app-config`; empty = sync hidden, „Испрати“ falls back to download + prefilled issue.
- Storage is D1, not KV: KV's free plan allows only 1,000 writes a day for everyone. One row per part (`it:<item>`, `sj:<subject>`, `pd`, `dv`), written only when it changed. The device sends only parts whose hash differs from what the server had and gets back only parts that differ from what it has.
- `src/merge.js` (UMD, in the app and the Worker): commutative/associative/idempotent merge (tested on 3,000 random documents). Cards: the later last review (`c.t`) wins. Settings, chosen subjects, order, hidden, colors, Pomodoro settings, edits (per question and per picture) and own subjects (record + each picture) are items with a time stamp: an item that differs from its value at the last sync changed „now“; the later stamp wins; removed edits/own subjects are sent as `null`. Logs per day: max per field; tests and `tdone`: union; Pomodoro days: max, last 120 days. „Избриши го целиот напредок“ sets `S.rs`, which drops older cards/logs on every device.
- `src/sync.js`: code `ЗБОР-ЗБОР-XXXX-XXXX` (2 words from `src/sync-words.json` + 8 chars = 56 random bits) → PBKDF2-SHA256 200k rounds → key; the code never leaves the device. Typing in Latin works (`gradina srebro …`). Sync after each save (8 s), every 3 min, on focus/online and when the tab hides. A wrong code keeps the old one. If the server lost data it is sent again. `#sync=<code>` (QR, vendored `vendor/qrcode`, MIT) connects a new device right away.
- Поставки → „Уреди“ → „Синхронизација меѓу уреди“ opens the dialog from the mockup (status, code + Копирај, warning, devices, Нов код, Исклучи, QR + steps, „Имаш код од друг уред?“). The header shows the sync status.
- `src/share.js`: `window.GH.shareSubject(rec)` (wizard step 4 and Поставки → „Сподели го со сите студенти“ for own subjects, editor changes included) and `GH.sendEdits(pack)` (editor pill; for an own subject it shares the whole subject). Dialog per mockup: name, model, note, what is sent, required checkbox, black „Испрати на GitHub“, link to the PR. The Worker re-runs `validateSubject` (fixes: on the whole subject from the repo), keeps each question file's formatting, and opens the PR with name/model/note.
- Not synced: theme and panel layout (per device). Resetting a single card on one device does not reset it on the others (the other device's copy comes back).

Phase 5 is done (branch `faza-5`). What was built:
- `manifest.webmanifest`, `icons/` (192, 512, maskable 512, apple-touch 180; redrawn from `src/icon.png` at full size) and `sw.js` at the repo root, so GitHub Pages serves them next to `Vezbanje.html`.
- `sw.js`: `Vezbanje.html` is network first (a new build shows on the next open, the cache is used only offline); icons and Google Fonts cache first. `vendor/` is not cached: everything in it is already inlined in `Vezbanje.html`. Bump `CACHE` only if the list of files changes.
- `src/pwa.js` (after `select.js` in the build) adds the manifest link and registers the worker only on http(s). The downloaded file (`file://`) skips both and keeps working as before.
- Поставки → „Апликација“: „Инсталирај“ when the browser offers it, Safari instructions on iPhone, and a note in the downloaded file that the online version has separate progress.
- Theme-color metas (light/dark) and the iOS home-screen meta tags are in the `<head>` from `build.mjs`.

Phase 4 is done (branch `faza-4`). What was built:
- `src/validate.js` (UMD) has every subject check; `build.mjs` and the in-app .zip import both call `validateSubject()`, so they give the same errors. New checks: `fmt` (only 1), image > 400 KB (warning), image in `q` without a title `t` (warning: it would show as raw text).
- `vendor/fflate/` (0.8.2, MIT) unzips in the browser. KaTeX is now always bundled, because an own subject may have formulas.
- `src/own.js`: wizard in 4 steps (Основно → Прашања: рачно или со AI → Провери → Испрати). AI path: the prompt from `PROMPT.md` („## Извоз за апликацијата“, built into `app-prompt`) with `{{SUBJECT}}`/`{{ID}}` filled in, copy or .txt; then drop a .zip or a folder. Errors can be copied for the AI, or fixed in the editor if only warnings.
- Own subjects live in IndexedDB `vezbanje` / store `subjects` (`{id, meta, qs, full, imgs}`), loaded before the app starts (`loadOwn()`), and `jsonOf()` falls back to them. Delete (Поставки, double press) also removes `<id>-state` and `<id>-edits`.
- Colors: 16 swatches + „Своја боја“, for every subject in Поставки → „Боја на …“, stored in `localStorage['study-colors']` (Phase 6 should sync it). Red/orange/yellow/green hues are blocked (ring levels).
- „Испрати“ (share to the repo) calls `window.GH.shareSubject(rec)` when Phase 6 exists; until then the button is hidden.

Phase 3 is done (branch `faza-3`). What was built:
- Code in `src/edit.js`, inserted by `build.mjs` after `stage.js` (same block scope). Styles: „Уредување“ block in `src/style.css`. Tab `data-v="edit"`, section `#v-edit`.
- `qAllOf(id)` = built-in questions + overlay (deleted ones kept with `_del`, new ones `_new`); `qOf(id)` drops deleted. `Q` keeps deleted questions so old tests and progress still resolve; `D` (learning, tests, plan) does not.
- Overlay `localStorage['<id>-edits']` = `{ "<n>": {changed fields, _o: hash of the original, del?}, new: [...], img: {name: dataURL} }`. A field set back to the original is removed; `null` = field removed (e.g. no title). `_o` ≠ hash of the current built-in question → „Оригиналот е сменет“ + compare dialog („Поправката уште важи“ updates `_o`).
- New questions get `n` = max(built-in n) + 1000, then +1. Pictures are shrunk to webp (max 1400px) and stored in `img`.
- Text is edited per paragraph (blank line = new paragraph, ``` fences stay whole). Inline markdown now also has `*italic*` (it was showing raw stars in ~350 places in МПС/ДС).
- „Испрати поправки“ calls `edSend()` → `edPack(id)` (changed questions in full, new ones, deleted numbers, used pictures). Until Phase 6 it downloads `<id>-popravki.json`; Phase 6 hooks in through `window.GH.sendEdits(pack)`.

Правила што важат за сè ново (научено од поправките):
- Без природни контроли на прелистувачот: без `<input type="date">` (се користи календарот на апликацијата), без изглед на `<select>` (`src/select.js` го заменува), без бело/црно „избрано“ (избраното е полно сино `var(--blue)` или подигнато сиво како табовите).
- Копчињата во ист ред се со иста висина (44px). Секое копче има мала анимација на притисок (`:active` scale .96).
- Лизгачите во заоблени панели не стигаат до аглите: горна и долна рамка во бојата на панелот (`border-top/bottom:18px solid var(--card)`) ја стеснува површината што се лизга. `::-webkit-scrollbar-track{margin}` сам не беше доволен. Додека е отворен дијалог, страницата зад него не се лизга (`html:has(dialog[open]){overflow:hidden}`), за да има само еден лизгач.
- Кругови се со фиксна ширина и висина (на пр. ден во календарот 36×36px), не со ширина на колоната, инаку стануваат елипси.
- −/+ копчињата се квадратни (заоблени агли), не кружни.
- Совети за полиња се балонче над полето, не placeholder што се сече.
- Без црвено во јазлите на патот; положен чекор е полн зелен со ✓.

Phase 2 is done: don't redo it. What was built, so other phases can fit around it:
- All code is in `src/pomodoro.js` (own IIFE, added by `build.mjs` after `app.js`) and a „Помодоро“ block at the end of `src/style.css`.
- Hooks: the button `#pomob` and the panel `#pomo` in `src/body.html`; one tile in `renderStats()` via `window.POMO.statHTML()`.
- State: `localStorage['study-pomo']` = `{ set:{work,brk,lng,rounds,sound,hide}, phase:'work'|'brk'|'lng', round, run, end, left, days:{'YYYY-MM-DD':{min,rounds}} }`. Phase 6 should sync `set` and `days`.
- Behavior: a break starts by itself when focus ends, focus waits for you after a break. During a break (if „скриј ги картичките“ is on) an overlay hides the page. The tab title shows the time while running.

Phase 1 is done: don't redo it. What was built:
- Code in `src/stage.js`. `build.mjs` inserts it at the top of `app.js`'s `{ … }` block (app.js keeps its variables block-scoped, so a separate script could not see them).
- Hooks in app.js: `inPlan` also checks `inScope(n)` (kolokvium sections); `homeData`, `cmLists` and the subject menu use `mySubs()`; the home card is `outcomesHTML()+cmCardHTML()`; `cmPick` = `cmAlloc(…, budget())`; `startCM` block length = `blockOf()`; `planGo` calls `stageDate()`; `start()` opens the first-launch dialog; Поставки has „Предмети и приоритети“.
- Extra rule beyond the spec: a heavier subject finishes its new cards sooner. `newQuota()` and `forecast()` divide the remaining new cards by `(days-1)/front()`, `front()` = weight clamped to 1–3. Without it, priority only changed the order and a last-chance subject could get fewer new cards per day than a normal one.
- Time per card uses the app's existing `estMin` (4 min new, 1.5 min review), not the 2 / 0.75 in the mockup.
- subject.json got `"short"` (ДВ, ВиС, ДС, МПС) for the order line.
- localStorage: `study-subjects` (chosen ids), `study-budget` (minutes, 0 = everything); the stage is `S.set.stage` per subject. Phase 6 must sync these (plus `study-order`, `study-hidden`).
- Still open: `"kol"` (sections per kolokvium) for the 4 existing subjects. Until then a kolokvium covers all sections.

Fixes after Phase 1 (branch `faza-1-popravki`):
- „Учи сè“: details fold away („Што има денес по предмети“), time is a −/+ stepper in 15 min steps; tap the time to type it („2:30“, „90 мин“, „1.5 ч“; a number ≤ 12 is hours) with a hint bubble above; „Сè по план“ next to it (`study-budget` 0 = everything, `study-budh` = last chosen time), a warning when a subject needs ≥ 60 new cards a day. Calendar shows hours from 60 min up.
- „Предмети и приоритети“ is a button on the right of the „Сите предмети“ title row (not in the subject menu).
- `src/select.js` (after app.js in the build) replaces every native `<select>` with an app-styled list; the hidden `<select>` keeps the value and fires `change`, so app code is unchanged. Don't add native-looking controls: no `<select>` styling of its own, no `<input type="date">`.
- Done: „Каде си“ redesign per mockup `docs/mockup/1-kade-si-nov.dc.html`: subject list with progress line and share %, „патот на предметот“ (6 tappable nodes), the app's own month calendar with dots for other subjects' dates, importance with signal bars, „Денес добива X%“. Full screen on phones.
- „Каде си“ after feedback: path nodes are 1-ви колоквиум, 2-ри колоквиум, 1-ви испит, 2-ри испит, 3-ти испит (= последна шанса), Положен. Nothing is marked at the start; a passed step is solid green with ✓, a failed or missed one is hollow with a grey ✕; steps that were never needed are hidden after passing and the rest spread out. Tapping a later node fills in the earlier ones. „Положен“ is locked until the 1-ви колоквиум is passed or you are at an exam; tapping it asks „Го положи …?“ and „Да, положив!“ plays a chime and confetti (`celebrate()` in stage.js, also used by the „Дали положи?“ prompt on home).
- Pomodoro: the selected length is solid blue. Scrollbars in the Pomodoro panel and dialogs stay inside the rounded corners (top/bottom border in the panel color); the page behind an open dialog doesn't scroll.
- Time row: −/+ stepper (square buttons), the time, „Сè по план“ and „Започни“ are all 44px tall. Tapping the time opens a field with the current time selected and a hint bubble above it („Напиши време: 2:30 · 90 мин · 1.5 ч“).
- Confetti: one burst from the point that was tapped (the last `pointerdown`, else the middle of the screen), 280 pieces with gravity, ~3 s; only the chime with reduced motion.
- „Твој план“ no longer asks the exam type and date: it shows one line from „Каде си“ (stage · date · days left) with „Смени“ (opens „Каде си“ for that subject, `data-act="kade"`), and keeps only how much material to cover, the list and the daily pace. „Постави датум“ on a home card without a date and the „Нема датум“ banner open „Каде си“ too. The Денес / Утре / За 3 дена / За недела buttons were dropped: the calendar is enough. So: where you are and when = „Каде си“, how much = „Твој план“.
- „Каде си“ dialog: the wide dialog never scrolls as a whole (flex column, max 90vh, full screen on phones): the title and „Назад“ / „Готово“ stay put, and the subject list and the subject panel each scroll inside (no sticky footer: it cut through the content). Subjects can be reordered by dragging (mouse: the whole row; touch: the ⋮⋮ grip), saved in `study-order` and used app-wide by `mySubs()`. Passed subjects go to the bottom automatically and get „Скриј“; hidden ones (`study-hidden`) collapse into „Положени (N)“, which shows them again.
- „Каде си“ list: the 5-segment line drops steps that were never needed, so after passing it ends with the green segment. Calendar days are 36×36px circles with the number centered and the other-subject dot under it.
