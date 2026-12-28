# Content guide – how to write a TechPath lesson

One lesson = one YAML file: `content/topics/<subject>/<topic-id>.yaml`.
The topic must also be listed in `content/subjects.yaml`.
Run `npm run validate` after every change; the build fails if a lesson is broken.

## Who we write for

A Computer Science (AI) graduate who works as a PLM Windchill developer. Knows Core Java, SQL and
basic REST. New to modern AI architecture. Prefers simple English, short sentences, diagrams and
examples. Not a beginner in programming: do not explain what a variable is.

## Rules

- Simple, direct English. Short sentences. Expand every acronym at first use in each lesson.
- Say **why** a technology is used, not only what it is. Teach something specific; no filler, no hype.
- Be technically correct. If something depends on version or vendor, say so. Never quote model
  prices, model names or context sizes as if permanent; use "for example" numbers and label them.
- Never suggest that every project needs every technology. Mention the simpler alternative.
- Never invent real Windchill API classes or methods. Windchill examples use the mock world below,
  through *our own* REST endpoints or our own mock classes. Conceptual Windchill words are fine
  (Change Request, Promotion Request, lifecycle state, workflow, MethodServer log, WTPart).
- All data is fictional. No real companies, people or secrets. Use `${LLM_API_KEY}` style placeholders.
- LLM calls are shown vendor-neutral: our own interface `LlmClient` (e.g. `llm.complete(system, user)`),
  or a generic JSON body, unless the lesson is explicitly about HTTP details.
- The model never executes anything or checks permissions. The backend does. Keep this consistent.
- Depth is proportional to the concept. A lesson is typically 700-1100 words including code. Keep code under ~25 lines.

## The shared mock world (project "IntelliPLM")

- Spring Boot backend, package `com.example.intelliplm`, MySQL table `change_request`
  (`id` BIGINT, `number` e.g. 'CR-102', `title`, `state`, `priority`, `owner`, `created_at`, `updated_at`).
  Java class `ChangeRequest`, `ChangeRequestController`, `ChangeRequestService`, `ChangeRequestRepository`.
  REST: `GET/POST /api/change-requests`, `GET /api/change-requests/{number}`.
- States: `OPEN`, `UNDER_REVIEW`, `APPROVED`, `IMPLEMENTATION`, `RESOLVED`, `CANCELLED`.
- CR-101 "Replace bracket material" (RESOLVED, owner asha). CR-102 "Update pump housing drawing"
  (UNDER_REVIEW, owner ravi, stuck: the review task is waiting for a user whose account is disabled).
  CR-103 "Correct BOM quantity for fan assembly" (OPEN, owner meera). CR-104 confidential (owner neha).
- Workflow table/tool: `getWorkflowStatus("CR-102")` → step "Technical Review", waiting 9 days.
- Logs contain `WF-2041: Task assignee is disabled`. (Fictional error code.)
- Documents: "TG-07 Workflow Troubleshooting Guide" section 4.2 "Disabled assignee", "TG-03 Login and Access Guide",
  "CR Process Handbook".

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
| `analogy` | C Analogy | `title`, `text`; ends by mapping the analogy back to the real parts |
| `how` | D Technical explanation | `steps` (3–7 of `title`,`text`) and optional `deeper` (list of `title`,`text`) for advanced detail |
| `diagram` | E Visual | `caption`, `nodes` (4–9), `edges`. Node: `id`, `label` (≤ 28 chars), `note` (what it does; shown on click), optional `topic` (link to another topic id), `focus: true` on the node(s) this lesson is about. Edge: `[from, to]` or `[from, to, label]` (label ≤ 22 chars). Mostly a forward flow; avoid cycles except one clear return edge |
| `example` | F Practical example | `title`, `text`, optional `code` (`lang`, `source`), `explain` (list of 2–4 takeaways) |
| `database` | extra, only for database technologies | `problem`, `data`, `why`, `vsSql`, `when`, `unnecessary`, `aiRole` |
| `related` | G Related technologies | 3–5 of `topic` (id), `why` (how they connect) |
| `pros`, `cons`, `useWhen`, `avoidWhen` | H Advantages and limitations | pros/cons: 2–4 items each; useWhen/avoidWhen: one or two sentences each |
| `revision` | I Quick revision | exactly 5 points |
| `quiz` | J Knowledge check | 3–5 of `q`, `options` (4), `answer` (index from 0), `why`. Test understanding, not wording. Wrong options must be plausible, of similar length to the right one; vary `answer`. The UI shuffles options, so never write "all of the above" or refer to option order |
| `task` | K Practical task | `title`, `goal`, `steps` (3–6), `hint`, `done` (how to know it works) |
| `card` | concept and flip cards | `meaning` (one sentence), `purpose`, `example` (short) |

Section L (related topics, prerequisites, next) is generated from `content/subjects.yaml`.
