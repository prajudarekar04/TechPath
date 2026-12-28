# Contributing to TechPath

Thank you for helping. Small corrections are as useful as new lessons.

## Report a mistake

Open an [issue](https://github.com/prajudarekar04/TechPath/issues) with the page address, what is wrong and, if possible, a source.

## Change or add content

1. Fork the repository and create a branch.
2. Edit the YAML:
   - **Lesson:** add a line to `content/subjects.yaml` and create `content/topics/<subject>/<id>.yaml`.
     `content/topics/databases/indexing.yaml` is a complete example.
   - **Quick reference:** append an entry to `content/reference/<category>.yaml`.
3. Follow [CONTENT-GUIDE.md](CONTENT-GUIDE.md).
4. Run `npm run build`, look at the page with `npm run dev`, then open a pull request.

A new subject also needs colours in `src/index.css`, a loader in `src/bundles/` and one line in `src/lib/content.ts`.

## Change code

- The navigation is one list in `src/lib/nav.ts`. A new page also needs a route in `src/App.tsx`.
- `src/components/FlowDiagram.tsx`, `Quiz.tsx`, `ui.tsx` and `Layout.tsx` are used by many pages. Run `npm run test:e2e` after changing them.
- Use the colour names from `src/index.css` (such as `bg-surface`, `text-muted`), never a fixed colour. Each name has a light and a dark value.
- Keep the site static. Please discuss a new dependency in an issue first.
- Do not store personal data or permanent progress. Session results belong in `src/lib/session.ts`.

## Rules

- Use only fictional data. Never commit keys, passwords, real company names or internal documents.
- Write in your own words, and check facts against the official documentation.
- Contributions are published under the [MIT License](LICENSE).
