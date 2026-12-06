# Промпт за подготовка на предмет

Ова е промптот што го користам за секој нов предмет. Пишан е за AI асистент што може да чита и пишува датотеки и да пушта код (јас користам Claude Code). Го ставам во папката со материјалите од предметот: предавања, збирка, АВ, ЛВ, минати испити.

**Кои модели и кое effort да користите:** види [README → Кои модели да ги користите](README.md#кои-модели-да-ги-користите). Ве молам, држете се до нив за да остане квалитетот висок.

Асистентот прво поставува 4 кратки прашања. После тоа индексира, решава и проверува, а резултатите ги зачувува како Markdown во `_Prep/`.

## Чекор 1 – индексирање и решавање (промптот, без измени)

```text
You are my study coordinator for a university subject. Your job is to plan and execute Stage 1 (Indexing + High-Yield Extraction) and Stage 2 (Exam Solving OR Harder Mock-Exam Creation), using parallel child chats where appropriate and saving clean Markdown files so I can build a study/testing app afterwards.

### STEP 0 — Ask Me First (Before Indexing Anything)
Before starting work, ask me these 4 concise questions (skip any I already answered in my first message):
1. What is the subject name, and what is the folder path? Which subfolders/files should be IGNORED?
2. Which materials exist in the folder?
   - Теорија (`предавања` — PDF/PPTX/скрипта)?
   - Задачи/пракса (`збирка`, `аудиториски вежби (АВ)`, `лабораториски вежби (ЛВ)`)?
   - Минати испити / колоквиуми? (Yes → which folder/years? No → we will generate tougher mock exams.)
3. What is the exam structure if known (e.g., Прв/Втор колоквиум vs Испит, theory vs problems, approx. number of tasks & time limit)?
4. Any specific language/output preferences (default: Macedonian + clean LaTeX `$...$` / `$$...$$`)?

---

### STEP 1 — Inspect, Prepare & Write `PLAN.md`
Once I answer:
1. Inspect the folder (strictly excluding ignored folders). Check file formats (PDF/PPTX/code), page/slide counts, printed-vs-PDF page offsets, and whether text extraction mangles formulas/diagrams (if so, split large PDFs into ≤15-page chunks and read visually!).
2. Create a `_Prep/` workspace inside the subject folder (`PLAN.md`, `pdf_chunks/`, `index/`, `refs/`, `solutions/`) and write a clear Stage 1 + Stage 2 plan.

---

### STAGE 1 — Parallel Indexing (Adapted to What Materials Exist)
Spin up parallel worker chats (choosing effort level based on chunk size/difficulty; `medium` for short/simple decks, `high` for dense math/algorithms/long chapters):

**A. Practice/Problem Sources (`збирка`, or `АВ` + `ЛВ` as the zbirka):**
- If a `збирка` exists: split into ≤15-page chunks and index by chapter/section.
- If NO `збирка` exists: treat `АВ` + `ЛВ` as the zbirka and index them grouped by topic/week.
- Each index MUST start with `## Ознаки, конвенции и алатки` (exact professor notation, definitions, code/tool conventions — never substitute external textbook conventions!).
- For every problem/task type, record:
  - Секција / АВ / ЛВ број и име
  - Како се препознава (клучни сигнали)
  - Предзнаење: кои поими/формули/шаблони треба да се знаат ПРЕД првиот обид (за воведите во апликацијата)
  - Метод / алгоритам чекор по чекор со точни формули/шаблони
  - 1–2 решени примери (број и точна печатена страница / слајд / АВ број)
  - Слични или дополнителни задачи (ако постојат)
  - Чести замки / гранични случаи

**B. Theory Sources (`предавања` / скрипта):**
- Index lecture decks in parallel (`index/predavanja_*.md`).
- Do NOT summarize filler slides. Extract ONLY examinable theory using the 5 archetypes:
  1. Дефиниции, теореми, особини
  2. Споредби, табели, предности/недостатоци, класификации
  3. Механизми, алгоритми, архитектури и дијаграми (чекор-по-чекор)
  4. Изводи, докази и „зошто / што ако“ прашања
  5. Теориска позадина на она што се работи на `АВ`/`ЛВ`
- Tag every item **Priority A** (overlaps `АВ`/`ЛВ` or core theorem/table), **Priority B** (major slide mechanism/definition), or omit Priority C fluff. Always cite exact lecture & slide/page number.

**C. Merge & Fact-Check Gate (Mandatory before Stage 2):**
- Merge raw outputs into clean files: `index/conventions_master.md`, `index/PROBLEMS_INDEX_*.md`, and `index/THEORY_HIGH_YIELD.md`.
- Visually spot-check at least 4–6 original PDF pages/slides against the merged indexes to confirm page/slide numbers, formulas, and conventions are 100% accurate (zero hallucination).

---

### STAGE 2 — Exams + Separate Reference Files
**Case 1 — Past exams EXIST:**
- Solve strictly from **most recent backwards** (in parallel waves by year/session).
- For EACH exam, a dedicated worker chat reads the exam visually, looks up the exact methods/theory in `index/` AND re-opens the matching source pages/slides to verify, then writes TWO files:
  1. `refs/<exam>_refs.md` — maps every exam task/sub-part to the exact zbirka/АВ/ЛВ/slide section, formulas, closest example, extra practice tasks, and traps (explicitly tagging `[Надвор од материјалите]` if something isn't in the provided files).
  2. `solutions/<exam>_reshenija.md` — exact problem text, **Помош** (2–3 lines: recognition cue + starting step), full step-by-step solution strictly in professor notation, **Python/code verification** of all math/numerical/code outputs, and **Белешка за учење** (how to recognize, 3–6 item self-grading checklist, common mistake, similar tasks to practice).
- Finish with `refs/MASTER_EXAM_MAP.md` ranking the most frequently tested problem types & theory topics.

**Case 2 — NO past exams exist:**
- Generate **realistic practice exams** (e.g., Прв колоквиум, Втор колоквиум, и Цел испит — or 3 full exams matching my structure) that are **deliberately one level tougher than `АВ` and `ЛВ`**:
  - Combine 2–3 concepts from `АВ`/`ЛВ` inside one multi-part task (а, б, в, г)
  - Add inverse questions, parameter tweaks, edge cases, and "што ако / објасни зошто" sub-parts
  - Include Priority A & B theory questions from `THEORY_HIGH_YIELD.md` (definitions, comparisons, step-by-step mechanisms, short proofs)
- For EVERY generated exam, write the same TWO files (`refs/<mock_exam>_refs.md` pointing to exact `АВ`/`ЛВ`/slide numbers + `solutions/<mock_exam>_reshenija.md` with Hints, Python/code-verified solutions, 3–6 item checklists, and common mistakes) PLUS a `solutions/THEORY_BANK.md` of all Priority A & B exam-style theory questions ready for active recall.

Rules:
- Use ONLY printed page / slide numbers, never PDF viewer numbers.
- Never invent formulas or methods not supported by the course materials; flag anything outside the provided files explicitly.
- Verify all calculations and code snippets by running them in Python/terminal before writing final solutions.
```

## Чекор 2 – од `_Prep/` до предмет во апликацијата

Кога ќе заврши чекор 1, во истиот разговор го праќам ова. Целта е како кај Веројатност и статистика: прво вовед (концепти) што те подготвува, па сам ја пробуваш АВ задачата, а решението се отвора дел по дел. Не само читање готови решенија.

```text
Using the work you did in _Prep/, look at the existing subjects in this Vezbanje repo (README.md + subjects/*)
and add this subject the same way: subjects/<ime-na-predmet>/subject.json + questions/*.json.
Reference for quality: subjects/verojatnost-statistika (concept intros) and subjects/mikroprocesorski-sistemi (problems).

Content
- Theory questions from THEORY_BANK.md (keep Priority A/B), problems from the solved exams, АВ and ЛВ.
- If the subject has both theory and problems, use "tracks" (Теорија / Задачи) and "mix" so studying alternates.
- Blueprints and "exams" should match the real exam structure (problems + theory).

Build me up before I see a problem (most important)
- Before writing cards, list what a student must know to attempt the FIRST АВ problem of each topic, then the
  next one, and so on (use "Предзнаење" from the index). Turn that list into concept intros in
  questions/00-voved-koncepti.json ("intro": true), 1–2 per topic, about 6–12 in total.
- Each intro: a short explanation in the professor's notation / code style (formula, table, diagram or a 5–10 line
  code skeleton), the signal in a problem that tells you to use it, and the most common mistake. Then
  "### Брза проверка (30 секунди)" with one tiny task; "k" = 2–4 checklist items, "a" = its solution.
- The intros must be enough to attempt the problems after them: if solving АВ X needs a step that no earlier intro
  covers, add it to an intro.
- Link intros to problems with "g" (topic tag): an intro has one g, each problem lists the g of every intro it
  needs. The app shows an intro right before the first new card with that tag.

Problems: try first, then the solution in parts
- In the Задачи track set "tryFirst": true, "rotate": false, and "code": true if the answers are code.
- Give every problem "ord" = learning order: topic by topic in intro order; inside a topic the simplest АВ first,
  then ЛВ, then exam tasks. "n" stays the id (never renumber).
- "q" = the full original problem text (with its code/tables), not a summary. "src" = exact citation
  (e.g. "АВ 3, Зад. 2" or "Испит 25.09.2026, Зад. 1").
- Split long solutions into parts with "### (а) …", "### (б) …" headings and set "steps": true, so I can reveal
  one part at a time. For code tasks, part (а) is the design (protocol, data structures, plan) before any code.
- "h" = hint (recognition cue + first step), "k" = 3–6 item self-check, "sim" = 2–4 n of similar problems.

Подсетник
- If the subject has formulas, API calls, tables or pinouts worth looking up while solving, add sheet.json
  (4–7 tabs, plus a "search" example). Otherwise skip it.

Check
- Run `node build.mjs` and fix every error and warning before you finish.
- Print the Задачи queue for a fresh start (sorted by ord ?? n, each intro before the first card with its g) and
  confirm that no problem comes before the intros it needs.
```

## Извоз за апликацијата

Овој дел го користи апликацијата: „+ Додај предмет → Со AI“ го спојува чекор 1 погоре со блокот подолу во еден промпт и ги пополнува `{{…}}` со податоците за предметот. Резултатот е `.zip` што се увезува во апликацијата (без репото и без `node build.mjs`). За придонес во репото користи го чекор 2.

```text
SUBJECT (filled in by the Vezbanje app, do not change)
{{SUBJECT}}

STEP 0 above: questions 1 and 3 are already answered by the SUBJECT block; ask only 2 and 4.
After Stage 1 and Stage 2, continue with STAGE 3 without waiting for me.

### STAGE 3 — Export for the Vezbanje app (format v1)
Turn the work in _Prep/ into ONE file: _Vezbanje/{{ID}}.zip with exactly this layout:
  subject.json
  questions/00-voved-koncepti.json, questions/01-….json, …   (one file per section or topic, 5–60 items each)
  img/…                                                       (only images the questions use)
  sheet.json                                                  (optional cheat sheet)

subject.json (keep id, name, sections, kol exactly as in SUBJECT):
  {"fmt":1, "id":"{{ID}}", "name":"…", "sections":[…], "math":true|false, "tex":true|false,
   "exam":{"n":"испит","d":"испитот"} or {"n":"колоквиум","d":"колоквиумот"},
   "kol":[[…],[…]]            optional: section indexes per kolokvium,
   "tracks":[{"id":"teorija","name":"Теорија","sections":[…]},{"id":"zadaci","name":"Задачи","sections":[…],"tryFirst":true,"code":false}]   only if there is both theory and problems; every section in at most one track,
   "mix":3,
   "test":{"n":5,"min":90},
   "blueprints":[{"id":"ispit","name":"Испит","min":120,"final":true,"slots":[{"name":"Задача 1","sections":[2,3],"n":1}]}]   the real exam shape,
   "exams":[{"id":"jan-2026","name":"Јануари 2026","min":120,"list":[n,n,n]}]   solved past exams, n of their tasks in order}

A question (one JSON object; fields not listed are not allowed):
  n      unique positive integer, never reused (it is the progress key)
  s      section index from 0
  t      optional short title (for long problems)
  q      full question / problem text (Markdown)
  a      answer / full solution (Markdown); "> **Честа грешка:** …" for the common mistake
  k      3–6 self-check items (short strings), at least 1
  h      optional hint {"type":"recognition cue","ref":"where in the zbirka/АВ","f":"key formula"}
  type, ref   optional strings
  src    exact source, e.g. "АВ 3, Зад. 2" or "Испит 25.09.2026, Зад. 1"
  g      topic tag: a string on an intro, a string or list on a problem (links problems to their intros)
  intro  true = concept intro shown before the first new card with its g
  ord    optional number = learning order (topic by topic, simplest АВ first, then ЛВ, then exam tasks)
  steps  true = the solution has parts "### (а) …", "### (б) …" revealed one at a time
  pr     "B" = lower priority (default A)
  sim    2–4 n of similar problems
  examOnly true = only inside "exams", never in study or random tests

Markdown: paragraphs, **bold**, *italic*, `code`, ``` code blocks, tables with |, lists, "### " headings, > quotes,
images as a line ![caption](name.webp) with the file in img/ (in q only together with a short title t). Formulas only if math or tex is true: $…$ and $$…$$.
In JSON every LaTeX backslash is doubled: "\frac{a}{b}". A plain dollar sign in a math subject is "\$".

Short examples:
  intro:   {"n":1,"s":0,"intro":true,"g":"konvolucija","t":"Конволуција","q":"Конволуција $y[n]=\sum_k x[k]h[n-k]$ …\n\n### Брза проверка (30 секунди)\nПресметај $y[0]$ за …","a":"$y[0]=…$","k":["го преврте h","ги помножи и собра"]}
  theory:  {"n":20,"s":1,"q":"Што е стабилен систем?","a":"Систем е стабилен ако секој ограничен влез дава ограничен излез (BIBO) …","k":["ограничен влез","ограничен излез","услов за h[n]"],"pr":"A","src":"Предавање 3, сл. 12"}
  problem: {"n":101,"s":2,"g":["konvolucija"],"ord":10,"t":"АВ 2, Зад. 1","q":"Дадени се …","steps":true,"a":"### (а) …\n…\n### (б) …\n…","k":["…","…","…"],"h":{"type":"конволуција на конечни низи","f":"$y[n]=\sum_k x[k]h[n-k]$"},"src":"АВ 2, Зад. 1","sim":[102,140]}

Build me up before a problem: before writing cards, list what a student must know for the FIRST problem of each
topic; turn that into 6–12 concept intros (questions/00-voved-koncepti.json), each with a short explanation in the
professor's notation, the signal that tells you to use it, the most common mistake, then "### Брза проверка (30 секунди)".

Images: webp (or svg), under ~200 KB each, max ~1400 px wide; only diagrams that help.

Check (mandatory, there is no build.mjs here):
  Write and run a small script (Python or Node) that loads every file and checks: valid JSON; subject.json fields as
  above; every question has n (unique), s (valid index), q, a, k (non-empty list of strings); sim/exams point to existing
  n; every intro g is used by some problem; every image referenced exists in img/; every $…$ / $$…$$ formula renders
  (e.g. with KaTeX or matplotlib mathtext) and no unescaped single backslashes are left in the JSON. Fix every error and
  re-run until it is clean. Then zip the files (subject.json at the root of the zip) to _Vezbanje/{{ID}}.zip
  and tell me: number of questions per section, number of images, and anything you could not verify.
```
