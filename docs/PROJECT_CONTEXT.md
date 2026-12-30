# Project context

One-page record of TechUnfold for contributors and AI assistants. Checked against the repository at commit `f6c63b5` (30 December 2026).
Details stay in their own files, so this page links to them. If this page and the code disagree, the code is right.

| File | Holds |
|---|---|
| [ARCHITECTURE](ARCHITECTURE.md) | How each part works |
| [DECISIONS](DECISIONS.md) | Every decision with its reason |
| [STATUS](STATUS.md) | What was tested, how, and what was not |
| [KNOWN-ISSUES](KNOWN-ISSUES.md) | Limits and workarounds |
| [CONTENT-GUIDE](../CONTENT-GUIDE.md) | Formats and writing rules |
| [USER-TEST](USER-TEST.md), [VBNET-GAP-ANALYSIS](VBNET-GAP-ANALYSIS.md) | Test plan with readers; needs of VB.NET maintainers |

## 1. Vision

Free, open-source site to **understand technology, look it up and build with it**. Live: https://prajudarekar04.github.io/TechUnfold/

- **Readers:** students, developers and technology enthusiasts, many with English as a second language. VB.NET also serves developers who maintain old applications.
- **Goals:** clear learning order, fast answers, honest statements about what was tested.
- **Not goals:** accounts, tracking, backend, certificates, paid API keys, forced courses.

## 2. Tech stack

| Part | Used |
|---|---|
| Application | React 19, TypeScript 7, React Router 7, Tailwind CSS 4, Vite 8 |
| Diagrams, icons, fonts | React Flow (`@xyflow/react`) with dagre, Lucide, Figtree, JetBrains Mono |
| Content | YAML, turned into JavaScript at build time |
| Tests | Own Node.js scripts; Playwright for the end-to-end test (installed separately) |
| Hosting | GitHub Pages through GitHub Actions, Node.js 22, MIT license |

## 3. Architecture

`content/*.yaml` → `scripts/yaml.mjs` and `vite.config.ts` → `src/lib/` → `src/pages/` and `src/components/` → `dist/`, one HTML file per page (`scripts/pages.mjs`).

| To change | Start at |
|---|---|
| Routes, redirects of old addresses | `src/App.tsx` (`MOVED`) |
| Header areas, Quick Reference views, tools in search | `src/lib/nav.ts` |
| Which subject shows a map, game or case study; next subject | `src/lib/activities.ts` |
| Five steps of a subject | `src/pages/SubjectPage.tsx` |
| Search ranking and synonyms | `src/lib/search.ts`, `content/search.yaml` |
| Versions named in VB.NET and Python content | `content/versions.yaml` |
| Colours and themes | `src/index.css` |

- Lessons load per subject (`src/bundles/`). Search and the index run in the browser.
- Browser storage: `sessionStorage` for quiz results, mistakes and solved exercises; `localStorage` for the theme and the last three lessons only. Keys keep the old prefix `techpath:`.
- Every push to `main` builds and publishes the site. The build stops on broken content, types or searches.

## 4. Implemented

**Structure:** two areas, *Learn* and *Quick Reference*, plus search. The homepage has search and two choices. Each subject is one page: *Start here → Lessons → See it → Practise → Finished*.

| Learn | Amount |
|---|---|
| Lessons | 171 in 11 subjects: Foundations 16, Web 12, Python 11, Algorithms 12, Databases 19, DevOps 9, LLM 18, RAG 17, AI applications 15, Security 21, VB.NET 21 |
| Goals (short lesson lists) | 12 |
| Quiz questions | 387 *Basics*, 619 *Real-world* |
| Before-and-after views, drawings | 55, 23 |
| Mind maps, walkthroughs, case studies | 12, 7, 6 |
| Match, ordering, scenario exercises | 5, 6, 10 |
| Other | Architecture Explorer, concept connections, database comparison, flip cards, concept summaries, one task per lesson |
| Debugging exercise | 1, VB.NET with SQLite, as a ZIP download |

| Quick Reference | Amount |
|---|---|
| Entries | 139 in 14 categories |
| Versions & Evolution | 11 technologies, 155 features |
| Index A–Z | 1023 terms, each linked to the exact place |
| VB.NET problem finder | 35 problems, and a PowerShell health check script |

**Everywhere:** search that opens the exact place, light, dark and system theme, *Continue* list, link previews, sitemap, redirects of old addresses.

**Built but hidden:** SmartDesk, one AI support application in ten versions (`/project`). `SHOW_PROJECTS = false` in `src/lib/nav.ts` keeps it out of search and the sitemap. With `true` it returns there, but it needs a new menu entry, because the old Projects area was removed.

## 5. Proposed, not built

Nothing in this section exists on the site. Ask for approval before starting.

| Topic | Proposal |
|---|---|
| Windows | Lesson on the command line and PowerShell. References: files, processes and services, network, permissions, Linux ↔ Windows table |
| React, TypeScript | Lessons: forms and shared state, routing and data loading. References: hooks, component patterns, TypeScript types |
| Angular | Lessons: components and templates, services and HTTP. Reference: syntax. Table: React or Angular. Today only its version history exists |
| Foundations | Generics, threads and concurrency, JVM memory, Maven, SOLID and patterns, microservices and messaging |
| Databases | Data modelling, query plans, views/procedures/triggers, partitioning, migrations, warehouses and ETL |
| AI | Fine-tuning compared with RAG, local models, image input, RAG evaluation, knowledge graphs, frameworks, testing agents |
| Security | Common web attacks, encryption and TLS, OAuth, incidents and reliability targets |
| VB.NET | Unit testing, NuGet, Entity Framework, data binding, reports, WCF, Windows services |
| Practice | Debugging exercises for Java and SQL, if readers like the first one |
| Small projects | Library database, VB.NET stock register, web task board. On hold |

Some of these topics are mentioned in other lessons or references, but have no lesson of their own.
**Left out for now:** Vue, Next.js, Redux, IIS and Active Directory administration.

## 6. Key decisions

Reasons are in [DECISIONS](DECISIONS.md).

- **Static and private:** no backend, login or tracking. Pasted error messages stay in the browser.
- **One subject, one place; one door for each page.** This replaced the earlier Visualize, Practice and Projects areas, the *More ways to search* menu and the three homepage choices.
- **Lessons explain, references answer.** They link to each other and do not repeat text.
- **Honest tests:** *Tested*, *Compiled, not run* and no note mean different things. A hash finds results that are out of date.
- **Real addresses** instead of `#/`, and old addresses redirect.
- **Analogies** are one line with matching pairs, and only where they help.
- **Two quiz levels,** easy first.
- **Name:** TechPath became TechUnfold. The repository is public, because GitHub Pages on a free account needs that.
- **Focus:** make existing content more reliable and practical before adding many topics.

## 7. UI/UX and content rules

**UI/UX**
- No new tab, menu or homepage card when an existing place fits. Group small tools.
- Readers must always see where to start, what comes next and how to go back.
- Put the useful content first, without long introductions. Avoid surprises such as jumps into another subject.
- Use the colour names of `src/index.css`, never fixed colours. Check both themes and phone width.
- Keyboard use, visible focus, labels and contrast are required.

**Content**
- Simple, direct English in short sentences. Say why, not only what. No filler, hype or over-friendly tone.
- Never invent API classes, methods, features, versions or compatibility claims. Use official sources.
- Generic, fictional examples only. No real companies, people, data or secrets.
- Depth fits the topic: about 700–1100 words for a lesson, code under about 25 lines.
- Say when a simpler solution is enough.

## 8. Known issues

Full list: [KNOWN-ISSUES](KNOWN-ISSUES.md) and *Not verified* in [STATUS](STATUS.md). Most important:

- Tested only in Chromium. Not in Firefox, Safari, on real phones or with screen readers.
- No test with real readers yet.
- Windows Forms, WPF, Web Forms, .NET Framework and Windows PowerShell 5.1 parts were not run on Windows.
- SmartDesk was tested with a scripted stand-in, not a real language model.
- Search does not correct typing mistakes.
- **Outdated lines in other documents:** ARCHITECTURE point 13 (`FindMenu`, `WAYS`, `isDetail` and `hasTabs` no longer exist) and the end of point 22 (`src/lib/activities.ts` now takes maps from their `subject`); DECISIONS "Five areas in one header" (now two).

## 9. Roadmap

Suggested order; only finished steps are confirmed.

1. **Done:** platform, themes, quiz levels, VB.NET maintenance part, versions, exact search, real addresses, four new subjects, checked examples, debugging exercise, simpler structure.
2. **Next:** test with 3 to 5 readers ([USER-TEST](USER-TEST.md)), and check Firefox, Safari and a real phone.
3. **Then:** Windows, React and Angular from section 5, inside the existing subjects.
4. **Later:** other gaps in section 5, more debugging exercises, a decision about SmartDesk.

## 10. Instructions for AI assistants

1. Read this page, then the files of the part you change. Trace the existing flow before you edit.
2. For large changes, explain the plan and wait for approval. Keep working features, content and old addresses. No rebuilds, and no new dependency without need.
3. Get permission before you commit, push, merge, delete or change repository settings. **A push to `main` publishes the site.**
4. Work on a branch. Never commit credentials, personal data or confidential information.
5. After a change, run:
   - always: `npm run build` (content, types, search, pages)
   - interface or navigation: `npm run test:e2e` after the build, and look at screenshots (desktop, phone, light, dark)
   - code examples: `test:examples`, `test:lessons`, `test:versions` or `test:debug`, whichever covers them
   - after publishing: `BASE_URL=<live address> npm run test:e2e`
6. Claim "tested" only with a real result, and name what was not tested.
7. New content must appear on its subject page or in the Quick Reference, be found by search and lead back. Add important searches to `tests/search.yaml`.
8. Update STATUS, DECISIONS, KNOWN-ISSUES, ARCHITECTURE and this page when their facts change.
