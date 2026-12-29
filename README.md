# TechUnfold

[![Build](https://github.com/prajudarekar04/TechUnfold/actions/workflows/deploy.yml/badge.svg)](https://github.com/prajudarekar04/TechUnfold/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

TechUnfold aims to be an open-source, interactive technology learning and reference platform where students, developers and
technology enthusiasts can quickly find technical information, understand concepts visually, practise skills and build
practical knowledge, all in one place.

**[Open TechUnfold](https://prajudarekar04.github.io/TechUnfold/)**. It is free: no login, no tracking and no API key.

[![TechUnfold homepage with search, three ways to start and links to references and subjects](docs/screenshot.png)](https://prajudarekar04.github.io/TechUnfold/)

## What is inside

| Area | Content |
|---|---|
| **Learn** | 171 lessons in 11 subjects (software engineering, web development, Python, data structures and algorithms, databases, DevOps and cloud, AI and LLMs, RAG, AI applications, security, VB.NET) and 12 suggested learning paths. Where something changes, a before-and-after view shows it |
| **Quick Reference** | 139 short entries in 14 categories, such as Java, Python, VB.NET, SQL, Git, Linux, networking and algorithms, with syntax, examples and links to lessons. The tab *Versions & Evolution* shows 11 technologies, from Java to SQL Server, version by version: what each supports, a comparison of two versions, and what to check before an upgrade. A VB.NET problem finder leads from an error message to first checks, a repair and a proof, and a health check script gives a first report on an unknown VB.NET solution |
| **Visualize** | Architecture Explorer, 12 mind maps, concept connections and step-by-step walkthroughs |
| **Practice** | A VB.NET program with a mistake to find, quizzes in two levels (basics and real-world), one exercise per lesson, 6 case studies, matching, ordering, scenarios, a database comparison and flip cards |

Search (Ctrl K) covers all areas, opens a lesson at the place that explains your words, and also suggests related pages. The small button next to search opens more ways to find something: the *Index A–Z* of all terms, concept summaries, a comparison of versions, a VB.NET error finder, a database chooser and connections between concepts. Each lesson also has its own search box.

Quiz scores and solved exercises are kept in `sessionStorage` only. They disappear when you close the browser tab.

The site follows the light or dark setting of your device. The button in the header lets you choose Light, Dark or System.
The browser remembers this choice and the last three lessons you opened (`localStorage`), so that the homepage can offer *Continue*. *Clear list* deletes them. Nothing is sent anywhere.

## Run it locally

You need Node.js 22 or later.

```bash
git clone https://github.com/prajudarekar04/TechUnfold.git
cd TechUnfold
npm install
npm run dev
```

Open the address shown in the terminal.

Other useful commands are under [Commands](#commands).

## Ways to help

- **Found a mistake?** [Report it](https://github.com/prajudarekar04/TechUnfold/issues/new/choose).
- **A small correction?** Edit the file on GitHub. Nothing to install.
- **Want to add a reference, lesson or exercise?** Content is plain YAML, and most additions need no code.
- **Find it useful?** A star helps others to discover it.

[CONTRIBUTING.md](CONTRIBUTING.md) guides you through your first contribution. The content format is in [CONTENT-GUIDE.md](CONTENT-GUIDE.md).

## Structure

```
content/              All content (YAML)
  subjects.yaml       Subjects, topics, order and prerequisites
  topics/<subject>/   One file per lesson
  reference/          One file per Quick Reference category
  evolution/          Versions & Evolution, one file per technology
  search.yaml         Names and synonyms for the search
  index.yaml          Extra terms for the index from A to Z
  versions.yaml       Versions named in the VB.NET and Python content, changed in one place
  figures/            Drawings used in lessons (SVG)
  paths.yaml, case-studies.yaml, architecture.yaml, mindmaps.yaml, connections.yaml,
  problems.yaml, walkthroughs.yaml, labs.yaml, project.yaml, databases-compare.yaml,
  debug.yaml (debugging exercises), _checked.json (results of test:lessons)
src/
  pages/              One component per page
  components/         Shared parts: layout, search, diagram, quiz
  lib/                Navigation, content loading, search and session results
samples/              Programs of the debugging exercises, offered as a ZIP file
public/samples/       Fictional SmartDesk data and documents
scripts/, tests/      Content validator, example runner, end-to-end test
docs/                 Architecture, decisions, known issues, status and a plan for tests with readers
```

Built with React, TypeScript, Vite, Tailwind CSS, React Router and React Flow.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site for development |
| `npm run validate` | Checks all content files and the links between them |
| `npm run build` | Validates, checks types, builds into `dist/` and writes one HTML file per page |
| `npm run preview` | Serves the built site |
| `npm run test:e2e` | Clicks through the built site. Needs Playwright: `npm i --no-save playwright && npx playwright install chromium`. `ONLY="quiz"` before the command runs only the parts with that word in their name |
| `npm run test:search` | Types the searches of `tests/search.yaml` and checks the results. Also part of the build |
| `npm run test:versions java` | Runs the version samples of a technology in the real versions. Needs Docker, and for some technologies the .NET SDK, Maven or npm |
| `npm run test:examples` | Runs every lesson and reference example that has an `output` and compares the result. Needs the languages installed: Java, Python, Node.js and, for VB.NET, the .NET SDK. What is missing is skipped. SQL examples also need `PG_URL`, the address of an **empty throwaway** PostgreSQL database |
| `npm run test:lessons` | Checks the lesson examples that are only a part of an application: Java with small stand-ins, SQL and other databases in Docker, Git. Writes `content/_checked.json`, which the lessons show. Needs Java 21, Maven, Git and Docker. |
| `npm run test:debug` | Proves the mistakes and repairs of the debugging exercise. Needs the .NET SDK. |

## Deploy

Every push to `main` is built and published by `.github/workflows/deploy.yml`. For a fork, make the repository public and
choose **Settings → Pages → Source: GitHub Actions**. The build takes the address of the site from the name of the repository, so a fork needs no other setting.

To test a published site: `BASE_URL=https://prajudarekar04.github.io/TechUnfold/ npm run test:e2e`

## License

[MIT](LICENSE): you may use, change and share TechUnfold if you keep the copyright and license notice.
The notices of the libraries and fonts in the published site are in
[third-party-licenses.md](https://prajudarekar04.github.io/TechUnfold/third-party-licenses.md).
