# TechPath

An interactive learning portal for software engineering, databases, AI, RAG, AI agents and secure deployment, written for a
Java and Windchill PLM developer who wants to understand how modern AI applications are built.

> Understand the big picture → understand each concept → see a practical example → connect concepts → build something.

**Live site (after GitHub Pages is switched on):** https://prajudarekar04.github.io/TechPath/

## Features

- **107 lessons in 6 subjects.** Each has the same collapsible sections: introduction, reason, analogy, how it works, clickable diagram, example, related topics, limits, revision, quiz, task and next steps.
- **Dashboard** with the big picture, next topic, revision reminders and bookmarks.
- **Learning Roadmap** with movable phases, five statuses (including "Already understood"), prerequisites and notes.
- **Architecture Explorer** with a simple and a detailed view, connections, and three examples played step by step.
- **7 mind maps** with folding, prerequisites, full screen and a revision list, plus **How Concepts Connect**.
- **Practical Labs:** 6 walkthroughs, matching, workflow ordering, scenarios, a database chooser and all practical tasks.
- **IntelliPLM:** a project in 10 versions with fictional sample data.
- **Quizzes, concept cards, flip cards**, saved mistakes and spaced revision (3, 7, 21, 60 days).
- **Search** (Ctrl K), filters, notes, bookmarks, backup and restore.

No login, server or API key is needed. Progress is stored only in your browser (`localStorage`).

## Technology

React, TypeScript, Vite, Tailwind CSS, React Router, React Flow with dagre for diagrams, YAML for content, GitHub Actions and GitHub Pages.

## Folder structure

```
content/              All learning content (YAML). Edit this to change lessons.
  subjects.yaml       Subjects, topics, order, prerequisites
  topics/<subject>/   One file per lesson
  architecture.yaml, mindmaps.yaml, connections.yaml, walkthroughs.yaml,
  labs.yaml, project.yaml, databases-compare.yaml
src/
  pages/              One component per page
  components/         Shared parts: diagram, quiz, search, layout
  lib/                Content loading and saved progress
public/samples/       Fictional IntelliPLM data and documents
scripts/              Content validator
tests/                End-to-end test
docs/                 STATUS, DECISIONS, KNOWN-ISSUES, ARCHITECTURE
```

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
| `npm run validate` | Checks all content files and links |
| `npm run build` | Validates, checks types and builds into `dist/` |
| `npm run preview` | Serves the built site |
| `npm run test:e2e` | Clicks through the built site. Needs Playwright: `npm i -D playwright && npx playwright install chromium` |

## Deploy

Every push to `main` builds the site. It is published when the repository is public and Pages is on:

1. **Settings → General → Danger Zone → Change visibility → Public** (needed on a free GitHub account).
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. **Actions → Build and deploy to GitHub Pages → Run workflow**.

To test the live site: `BASE_URL=https://prajudarekar04.github.io/TechPath/ npm run test:e2e`

Links use `/#/…` addresses, so refreshing or sharing any page works on GitHub Pages.

## Change or add content

1. Edit a file in `content/`. To add a topic, add one line to `content/subjects.yaml` and create `content/topics/<subject>/<id>.yaml`.
2. Follow [CONTENT-GUIDE.md](CONTENT-GUIDE.md). A complete example is `content/topics/databases/indexing.yaml`.
3. Run `npm run validate`, then commit and push. No component needs to change.

To add a whole subject, also add its colours in `src/index.css`, a loader file in `src/bundles/`, and one line in `src/lib/content.ts`.

## Rules for this repository

Use only fictional data. Never commit API keys, passwords, company names or real Windchill records.

## Ideas for later

- A runnable IntelliPLM backend in its own repository.
- Optional account and server to sync progress between devices.
- Optional AI tutor, kept separate so that the site stays free to use.
- More subjects, such as Windchill customisation, DevOps or system design.
- Dark theme and offline use.
