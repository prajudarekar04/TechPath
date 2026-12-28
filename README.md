# TechPath

TechPath aims to be an open-source, interactive technology learning and reference platform where students, developers and
technology enthusiasts can quickly find technical information, understand concepts visually, practise skills and build
practical knowledge, all in one place.

**Live site:** https://prajudarekar04.github.io/TechPath/

It is free to use. There is no login, no server, no tracking and no API key.

## What is inside

| Area | Content |
|---|---|
| **Learn** | 107 lessons in 6 subjects (software engineering, databases, AI and LLMs, RAG, AI applications, security and deployment) and 6 suggested learning paths |
| **Quick Reference** | 115 short entries in 13 categories, such as Java, Python, SQL, Git, Linux, networking and algorithms, with syntax, examples and links to lessons |
| **Visualize** | Architecture Explorer, 7 mind maps, concept connections and step-by-step walkthroughs |
| **Practice** | Quizzes, matching, ordering, scenarios, a database comparison and flip cards |
| **Projects** | SmartDesk (an AI-powered support assistant in 10 versions, with fictional sample data), one exercise per lesson and 3 case studies |

Search (Ctrl K) covers all five areas and also suggests related pages.

Quiz scores and solved exercises are kept in `sessionStorage` only. They disappear when you close the browser tab.

The site follows the light or dark setting of your device. The button in the header lets you choose Light, Dark or System.
Only this choice is remembered in the browser (`localStorage`).

## Run it locally

You need Node.js 22 or later.

```bash
git clone https://github.com/prajudarekar04/TechPath.git
cd TechPath
npm install
npm run dev
```

Open the address shown in the terminal.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site for development |
| `npm run validate` | Checks all content files and the links between them |
| `npm run build` | Validates, checks types and builds into `dist/` |
| `npm run preview` | Serves the built site |
| `npm run test:e2e` | Clicks through the built site. Needs Playwright: `npm i --no-save playwright && npx playwright install chromium` |
| `npm run test:examples` | Runs the reference examples and compares their output. Needs the languages installed; SQL examples also need `PG_URL`, the address of an **empty throwaway** PostgreSQL database |

## Structure

```
content/              All content (YAML)
  subjects.yaml       Subjects, topics, order and prerequisites
  topics/<subject>/   One file per lesson
  reference/          One file per Quick Reference category
  paths.yaml, case-studies.yaml, architecture.yaml, mindmaps.yaml, connections.yaml,
  walkthroughs.yaml, labs.yaml, project.yaml, databases-compare.yaml
src/
  pages/              One component per page
  components/         Shared parts: layout, search, diagram, quiz
  lib/                Navigation, content loading, search and session results
public/samples/       Fictional SmartDesk data and documents
scripts/, tests/      Content validator, example runner, end-to-end test
docs/                 Architecture, decisions, known issues and status
```

Built with React, TypeScript, Vite, Tailwind CSS, React Router and React Flow.

## Contribute

Corrections, references and lessons are welcome. Most changes need only a YAML file. Start with
[CONTRIBUTING.md](CONTRIBUTING.md); the content format is in [CONTENT-GUIDE.md](CONTENT-GUIDE.md).

## Deploy

Every push to `main` is built and published by `.github/workflows/deploy.yml`. For a fork, make the repository public and
choose **Settings → Pages → Source: GitHub Actions**. Paths are relative, so no setting changes when the name is different.

To test a published site: `BASE_URL=https://prajudarekar04.github.io/TechPath/ npm run test:e2e`

## License

[MIT](LICENSE)
