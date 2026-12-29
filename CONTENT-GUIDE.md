# Content guide

All content is YAML in `content/`. No component has to change when you add or edit content.
This guide covers lessons first, then references, goals and case studies.

# Lessons

One lesson = one YAML file: `content/topics/<subject>/<topic-id>.yaml`.
The topic must also be listed in `content/subjects.yaml`. If you add a whole subject, see point 22 in `docs/ARCHITECTURE.md`.
Run `npm run validate` after every change; the build fails if a lesson is broken.

## Who we write for

Students, developers and technology enthusiasts. Assume basic programming knowledge, but no knowledge of the topic
itself. Readers prefer simple English, short sentences, diagrams and examples, and many read English as a second language.

## Rules

- Simple, direct English. Short sentences. Expand every acronym at first use in each lesson.
- Say **why** a technology is used, not only what it is. Teach something specific; no filler, no hype.
- Be technically correct. If something depends on version or vendor, say so. Never quote model
  prices, model names or context sizes as if permanent; use "for example" numbers and label them.
- Never suggest that every project needs every technology. Mention the simpler alternative.
- Use generic examples: web, enterprise, e-commerce, banking or cloud. Name a special product or industry only when it
  really helps the explanation.
- Never invent API classes or methods of real products. Use the mock world below for application code.
- All data is fictional. No real companies, people or secrets. Use `${LLM_API_KEY}` style placeholders.
- LLM calls are shown vendor-neutral: our own interface `LlmClient` (e.g. `llm.complete(system, user)`),
  or a generic JSON body, unless the lesson is explicitly about HTTP details.
- The model never executes anything or checks permissions. The backend does. Keep this consistent.
- Depth is proportional to the concept. A lesson is typically 700-1100 words including code. Keep code under ~25 lines.

## The shared mock world (project "SmartDesk")

Lessons that need one continuous application use SmartDesk, a support-ticket application with an AI assistant.

- Spring Boot backend, package `com.example.smartdesk`, MySQL table `ticket`
  (`id` BIGINT, `number` e.g. 'TCK-102', `title`, `state`, `priority`, `owner`, `created_at`, `updated_at`).
  Java classes `Ticket`, `TicketController`, `TicketService`, `TicketRepository`.
  REST: `GET/POST /api/tickets`, `GET /api/tickets/{number}`.
- States: `OPEN`, `UNDER_REVIEW`, `APPROVED`, `IMPLEMENTATION`, `RESOLVED`, `CANCELLED`.
- TCK-101 "Replace expired certificate" (RESOLVED, owner asha). TCK-102 "Update checkout page layout"
  (UNDER_REVIEW, owner ravi, stuck: the review task waits for a user whose account is disabled).
  TCK-103 "Correct tax rounding on invoices" (OPEN, owner meera). TCK-104 "Confidential payroll access" (owner neha).
- Workflow tool: `getWorkflowStatus("TCK-102")` → step "Technical Review", waiting 9 days.
- Logs contain `WF-2041: Task assignee is disabled`. (Fictional error code.)
- Documents: "TG-07 Workflow Troubleshooting Guide" section 4.2 "Disabled assignee", "TG-03 Login and Access Guide",
  "Ticket Process Handbook".
- Shop examples use products such as SKU-015 "Basic T-shirt" and SKU-040 "Laptop 14".

## Text formatting

Strings support `code` in backticks and **bold**. Nothing else (no links, headings or lists).
In YAML, quote any string that contains `: ` or ` #` or starts with a special character such as
a backtick, `*`, `{`, `[`, `@`, `%`, `>` or `|`. Prefer `>-` blocks for long text and `|` blocks for code.

## Fields

See `content/topics/databases/indexing.yaml` for a complete example.

| Field | Lesson section | Rule |
|---|---|---|
| `id` | – | same as file name |
| `intro` | A Simple introduction | 3–5 simple sentences |
| `why` | B Why does it exist? | the problem before this existed, 2–5 sentences |
| `analogy` | C Analogy | Optional. `title`, `text` (one or two short sentences, at most 25 words), `match` (2–5 pairs: `[everyday thing, technical thing]`), optional `note` (one warning or limit). No story. Leave it out if the topic is clear without it or another lesson already uses the same picture |
| `how` | D Technical explanation | `steps` (3–7 of `title`,`text`) and optional `deeper` (list of `title`,`text`) for advanced detail |
| `figure` | Drawing in “How it works” (optional) | see [Figures](#figures) |
| `change` | Before and after (optional) | see [Before-and-after views](#before-and-after-views) |
| `diagram` | E Visual | `caption`, `nodes` (4–9), `edges`. Node: `id`, `label` (≤ 28 chars), `note` (what it does; shown on click), optional `topic` (link to another topic id), `focus: true` on the node(s) this lesson is about. Edge: `[from, to]` or `[from, to, label]` (label ≤ 22 chars). Mostly a forward flow; avoid cycles except one clear return edge |
| `example` | F Practical example | `title`, `text`, optional `code` (`lang`, `source`), `explain` (list of 2–4 takeaways) |
| `database` | extra, only for database technologies | `problem`, `data`, `why`, `vsSql`, `when`, `unnecessary`, `aiRole` |
| `related` | G Related technologies | 3–5 of `topic` (id), `why` (how they connect) |
| `pros`, `cons`, `useWhen`, `avoidWhen` | H Advantages and limitations | pros/cons: 2–4 items each; useWhen/avoidWhen: one or two sentences each |
| `revision` | I Quick revision | exactly 5 points |
| `basics` | J Knowledge check, level *Basics* | 2–5 questions in the same format as `quiz`. Definitions and simple facts that a college student can answer after reading the introduction. Use short words and one idea for each question |
| `quiz` | J Knowledge check, level *Real-world* | 3–5 of `q`, `options` (4), `answer` (index from 0), `why`. Test understanding, not wording. Wrong options must be plausible, of similar length to the right one; vary `answer`. The UI shuffles options, so never write "all of the above" or refer to option order |
| `task` | K Practical task | `title`, `goal`, `steps` (3–6), `hint`, `done` (how to know it works) |
| `card` | concept and flip cards | `meaning` (one sentence), `purpose`, `example` (short) |

Section L (related topics, prerequisites, next) is generated from `content/subjects.yaml`.

# Quick references

Categories are in `content/reference/_categories.yaml`; the entries are in one file per category, such as
`content/reference/git.yaml`. To add an entry, append it to the file:

```yaml
- id: git-tag                      # unique, used in the address /reference/git-tag
  title: Git tags
  summary: A tag gives a fixed name to one commit, usually a release.
  keywords: [release, version]     # other words people may search for
  syntax:                          # optional
    lang: bash
    source: git tag -a NAME -m "MESSAGE"
  example:                         # optional; "output" makes it a tested example
    lang: bash
    source: |
      git init -q demo && cd demo
      git commit -q --allow-empty -m "First"
      git tag -a v1.0 -m "First release"
      git tag
    output: |
      v1.0
  uses: [Mark a release, Go back to an exact version]
  tip: "`git push` does not send tags. Use `git push --tags`."   # optional
  related: [git-daily]             # ids of other references
  lessons: [git-github]                   # ids of topics in subjects.yaml
```

- `table` (`head`, `rows`) can be used with or instead of `syntax` when a list of commands or values is clearer.
- Keep it short. The summary answers the question; the linked lesson explains it. Do not copy lesson text.
- Give an `output` wherever the example can run by itself. `npm run test:examples` runs it and compares the result. VB.NET lessons can also have an `output` in `example.code`.
- An example that cannot run alone is checked with `npm run test:lessons <lesson-id>`. Put the missing parts and a check of the claims into `tests/lessons/java/<lesson-id>.java`, or add the lesson to `tests/lessons/others.mjs`. The lesson then shows *Tested with …*, or *Compiled with …* if there is no check. Never write into `content/_checked.json` by hand.
- After you change such an example, run its check again. `npm run validate` reports an old result. If you cannot run it, delete the entry of the lesson.
- To add a category, add it to `_categories.yaml` and create the file with the same name.

# Before-and-after views

Lessons and references can have a `change`: the state before one action, and the state after it. Use it only when
something really changes. The site compares both states and marks what is new, changed or removed, so you do not mark it.

```yaml
change:
  title: Merging a feature branch
  before:
    commits: [[C1, 0], [C2, 0, C1], [F1, 1, C1]]   # id, lane (0 or 1), parents
    refs: { main: C2, feature: F1 }
    head: main                                     # the branch that is checked out
  action: "`git merge feature`"                    # finishes the heading "After: …"
  after:
    commits: [[C1, 0], [C2, 0, C1], [F1, 1, C1], [M, 0, C2, F1]]
    refs: { main: M, feature: F1 }
    head: main
  why: "Both branches have commits that the other one does not have, so Git creates `M` with two parents."
```

Both states use the same kind:

| Kind | Format |
|---|---|
| `commits` | as above; ids up to 4 characters |
| `tables` | list of `name`, `head`, `rows`. A row with the same first cell but other values counts as changed. Quote numbers |
| `code` | one block of text or code; compared line by line |
| `boxes` | `[id, label, column, row]` with a column from 0 to 1, and `links` as `[from, to, label]` |

Keep both states small: up to 6 rows, boxes or commits, and about 10 lines of code.

# Figures

A lesson can have one drawing. Add it only when a picture explains more than a sentence; no photos and no decoration.

```yaml
figure:
  file: index-tree                 # content/figures/index-tree.svg
  caption: An index is a sorted tree. Each step rules out most of the values.
  alt: "What the drawing shows, for people who cannot see it."
```

- Draw an SVG with `viewBox="0 0 380 …"` and text of 12 to 15 units, so that it is readable on a phone.
- Use the colour names from `src/index.css`, such as `fill="var(--color-ink)"`, or `class="s-rag"` with `var(--soft)`,
  `var(--mid)` and `var(--strong)`. Fixed colours do not work in the dark theme.
- Make your own drawing. Do not copy images from other websites.
- Label invented numbers as an example.

# Versions & Evolution

Each technology has one file, `content/evolution/<technology>.yaml`. Its tab appears on the Quick Reference category named in `category`.
A new file is enough for a new technology. Copy `python.yaml`, which is a simple one.

- `versions`: from the oldest to the newest, and the last one is marked *Newest*. List important versions, not every release. `released` and `end` are months, such as `"2026-09"`.
  `step: true` marks a version that is only there because a feature arrived in it. It is not in the chart.
- `end` is the end of support, and `support` at the top says whose support that is. Leave `end` out when there is no official date. "Ended" and today's line are calculated.
- `issues` are limits and common problems of that version. `upgrade` is what to check when you move **to** that version.
- `features`: `since` is the first version with it, and `until` the first version without it. `code.old` is the way before the change, `code.new` the way after it.
- Take dates and facts from the official documentation, name it in `sources`, and set `checked`.

Test the samples of a file after a change: `npm run test:versions java`. It needs Docker, runs old and new code in the version before and in the version of the change,
and writes the results to `_checks.json`. The page shows them. A sample that does not behave as described is reported and gets no "Tested" line.
Flags for a sample: `member` (class member), `file` (whole file), `setup` (hidden lines before it), `expect: error`, and `testBefore` and `preview` on the feature.

**When a new version is released:** add it at the end of `versions`, add its features, add the image name to `scripts/check-versions.mjs` if it does not follow the pattern, and run the test.

# Search

`content/search.yaml` holds the names of technologies, words with the same meaning, and words to ignore. Titles count most, then `keywords`, `summary` and the text.
If a search shows the wrong page, first add the missing word to `keywords` of the right page. Then add the search to `tests/search.yaml`, so that it stays correct, and run `npm run test:search`.

A lesson result opens the step, technical detail or section that explains the words. Titles of steps and `code` in them count most, so name the thing there: *Isolation levels*, not *More about this*. Under `place` in `tests/search.yaml` you can fix which part must open.

# Index A–Z

The index is built from the `keywords` of references, code in the first two columns of their tables, version changes and lesson titles. Places in lessons are found automatically. Add other terms under `add` in `content/index.yaml`. Put a keyword that helps only the search under `drop`. The build fails if nothing explains a term in `add`.

# Versions in VB.NET content

`content/versions.yaml` holds every version that the VB.NET lessons and references name. Write `{{dotnet}}`, not `10`:

```yaml
text: "Install the .NET {{dotnet}} SDK."
```

To move the content to another version:

1. Change the value in `content/versions.yaml`, and the date in `checked`.
2. Run `npm run validate`, then `npm run test:examples` with that .NET SDK installed. The examples run on that version.
3. Read *VB.NET and .NET today*, *.NET Framework and older VB.NET applications* and *Moving VB.NET to modern .NET* once.
   Statements such as "long-term support release" or "deprecated" may need new words.

The line "Written for: …" comes from `versions` of the subject in `subjects.yaml`. A lesson can have its own `versions`.
Do not use the names for facts of the past, such as "Versions 4.5.2, 4.6 and 4.6.1 have been out of support since April 2022".

# Goals and case studies

- `content/paths.yaml`, the goals on the page Learn: `id`, `title`, `for` (who it helps), `outcome`, `subject` (colour), `topics` (ids in order).
- `content/case-studies.yaml`: `id`, `title`, `area`, `subject`, `situation`, `decisions` (`question`, `answer`), `result`,
  `topics`, `references`. Invent the company and the numbers.

# Diagrams, practice and project

| File | Content |
|---|---|
| `architecture.yaml` | Boxes and connections of the Architecture Explorer |
| `mindmaps.yaml`, `connections.yaml` | Mind maps, and the links in How concepts connect |
| `walkthroughs.yaml` | Step-by-step walkthroughs |
| `problems.yaml` | VB.NET problem finder: `match` (patterns for the error text, small letters), `words` (how people describe it), `means`, `check`, `fix`, `change` (optional), `trap` (the repair that makes it worse), `prove`, and `reproduced`: `true` only if you caused the problem in a test |
| `labs.yaml` | Match, arrange and scenario exercises |
| `databases-compare.yaml` | The database comparison |
| `project.yaml` | The ten versions of SmartDesk. Hidden in search until `SHOW_PROJECTS` in `src/lib/nav.ts` is `true` |
| `debug.yaml` | Debugging exercises. The program is in `samples/`, and `npm run test:debug` must prove every result that the page shows |

New maps, walkthroughs, games and case studies appear by themselves on the page of their subject, in the step *See it* or *Practise*. `src/lib/activities.ts` decides which.

Copy an existing entry and change it. `npm run validate` reports missing fields and broken links.
