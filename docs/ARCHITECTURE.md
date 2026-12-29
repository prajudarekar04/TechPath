# Architecture

```
content/*.yaml ──(vite.config.ts: YAML to JavaScript at build time)──► src/lib/*.ts ──► pages and components
                                             src/lib/session.ts ◄──► sessionStorage (this tab only)
```

1. `src/main.tsx` starts `src/App.tsx`, which maps addresses to pages. Pages load on demand. `MOVED` in the same file redirects old addresses.
2. `src/lib/nav.ts` lists the five areas and their pages. The header, area pages, homepage and search all read this list.
3. `src/lib/content.ts` holds the lesson types and the topic list, and loads the lessons of one subject at a time through `src/bundles/`.
4. `src/lib/reference.ts` holds the Quick Reference entries and categories.
5. `src/lib/search.ts` builds the search index in the browser when search is first opened. Hits contain the typed words. "Related" results come from the links between references, lessons, case studies and project steps.
6. `src/lib/session.ts` keeps quiz scores, wrong answers and solved exercises of this tab. `src/lib/theme.ts` remembers the theme choice. Nothing else is stored.
7. `scripts/yaml.mjs` reads all content for the site, the validator and the tests. It replaces names such as `{{dotnet}}` with the values in `content/versions.yaml`.
8. `src/components/FlowDiagram.tsx` draws every lesson diagram from the `nodes` and `edges` in its YAML file.
9. `src/components/BeforeAfter.tsx` draws the optional `change` of a lesson or reference. It compares the two states itself to find what is new, changed or removed.
10. `src/components/Figure.tsx` loads a drawing from `content/figures/` when its section opens, and places it as SVG in the page so that it follows the theme.
11. `scripts/validate-content.mjs` runs before each build and stops it when content or a link is broken.
12. Every lesson has two question lists: `basics` and `quiz` (shown as *Real-world*). `LEVELS` in `src/lib/content.ts` names them. The level of a subject quiz is in the address: `/quizzes/rag?level=real`.
13. The tabs below the header are shown on overview pages only. `isDetail` in `src/lib/nav.ts` lists the pages about one single thing.
14. `.github/workflows/deploy.yml` builds each push to `main` and publishes `dist/`.
15. `src/lib/problems.ts` finds entries of `content/problems.yaml` for a pasted error message: first by the patterns in `match`, then by words. `src/pages/ProblemFinder.tsx` shows the list and one problem (`/fix/<id>`).
16. `maintain` of a subject in `content/subjects.yaml` adds the box with a second entrance to its page.

Shared files: a change in `Layout`, `FlowDiagram`, `Quiz`, `ui` or `session` affects many pages, so run the end-to-end test after it.
