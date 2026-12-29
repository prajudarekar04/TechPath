# Architecture

```
content/*.yaml ──(vite.config.ts: YAML to JavaScript at build time)──► src/lib/*.ts ──► pages and components
                                             src/lib/session.ts ◄──► sessionStorage (this tab only)
```

1. `src/main.tsx` starts `src/App.tsx`, which maps addresses to pages. Pages load on demand. `MOVED` in the same file redirects old addresses.
2. `src/lib/nav.ts` lists the two areas, the views of the Quick Reference and the single tools that search can find. `src/lib/activities.ts` gives every map, walkthrough, game and case study one home: a subject, in the step *See it* or *Practise*. `src/pages/SubjectPage.tsx` shows the five steps. `SHOW_PROJECTS` hides the SmartDesk project; its pages stay reachable by address.
3. `src/lib/content.ts` holds the lesson types and the topic list, and loads the lessons of one subject at a time through `src/bundles/`.
4. `src/lib/reference.ts` holds the Quick Reference entries and categories.
5. `src/lib/search.ts` builds the search index in the browser when search is first opened. Hits contain the typed words. "Related" results come from the links between references, lessons, case studies and project steps.
6. `src/lib/session.ts` keeps quiz scores, wrong answers and solved exercises of this tab. `src/lib/theme.ts` remembers the theme choice and `src/lib/recent.ts` the last three lessons. Nothing else is stored.
7. `scripts/yaml.mjs` reads all content for the site, the validator and the tests. It replaces names such as `{{dotnet}}` with the values in `content/versions.yaml`.
8. `src/components/FlowDiagram.tsx` draws every lesson diagram from the `nodes` and `edges` in its YAML file.
9. `src/components/BeforeAfter.tsx` draws the optional `change` of a lesson or reference. It compares the two states itself to find what is new, changed or removed.
10. `src/components/Figure.tsx` loads a drawing from `content/figures/` when its section opens, and places it as SVG in the page so that it follows the theme.
11. `scripts/validate-content.mjs` runs before each build and stops it when content or a link is broken.
12. Every lesson has two question lists: `basics` and `quiz` (shown as *Real-world*). `LEVELS` in `src/lib/content.ts` names them. The level of a subject quiz is in the address: `/quizzes/rag?level=real`.
13. The tabs below the header are shown on overview pages only. `isDetail` in `src/lib/nav.ts` lists the pages about one single thing. The Quick Reference has no tabs (`hasTabs`): `WAYS` in the same file lists the tools that help to find something. `src/components/FindMenu.tsx` shows them in the menu next to search and in the empty search window. Add a new small search tool there, not as a tab.
14. `.github/workflows/deploy.yml` builds each push to `main` and publishes `dist/`.
15. `src/lib/problems.ts` finds entries of `content/problems.yaml` for a pasted error message: first by the patterns in `match`, then by words. `src/pages/ProblemFinder.tsx` shows the list and one problem (`/fix/<id>`).
16. `maintain` of a subject in `content/subjects.yaml` adds the box with a second entrance to its page.
17. `src/lib/evolution.ts` and `src/components/Versions.tsx` show the tab *Versions & Evolution*. The address holds the choice: `/reference?c=java&view=versions&tech=java&v=8&to=17`. `vite.config.ts` makes a short list of all technologies (`virtual:versions-brief`) for links and search, and adds the results of `_checks.json` to each file.
18. `src/lib/search.ts` ranks by field, by how rare a word is, and by technology: pages of another technology than the one typed go down. `virtual:lesson-words` gives it the words of all lessons without loading the lessons.
19. `src/lib/places.ts` divides a lesson into places (`how.0`, `deep.1`, `example`). Search, index and *In this lesson* link to them: `/topics/transactions?open=deep.0&find=isolation`. `src/components/LessonFind.tsx` reads `find`, opens the sections with the word and marks it.
20. `virtual:term-index` in `vite.config.ts` builds the terms for `src/pages/TermIndex.tsx` (`/terms`).
21. `scripts/pages.mjs` runs after the build. It writes one HTML file for each page with its own title, description, link preview and text, plus `sitemap.xml` and `404.html`. `scripts/site.mjs` finds the address from the name of the GitHub repository. `src/main.tsx` turns old addresses with `/#/` into the new ones.
22. A new subject needs: an entry in `content/subjects.yaml`, `src/bundles/<id>.ts` and a line in `loaders` (`src/lib/content.ts`), a colour `.s-<id>` in `src/index.css`, an icon in `src/lib/subject-icons.ts`, and a mind map named in `src/pages/SubjectPage.tsx`.

Shared files: a change in `Layout`, `FlowDiagram`, `Quiz`, `ui` or `session` affects many pages, so run the end-to-end test after it.

## Checked examples

`scripts/check-lessons.mjs` takes the code from the lessons, so the tested code is the shown code. `scripts/java-parts.mjs` puts fragments into a class, `tests/lessons/java/` holds the missing parts and the checks, and `tests/lessons/others.mjs` runs SQL and other databases in Docker. The result and a hash of the code go to `content/_checked.json`. The lesson page shows it, and the validator stops the build if the code has changed since.

## Debugging exercise

`content/debug.yaml` holds the steps and `samples/<folder>/` the program. `src/pages/Debug.tsx` shows the files, and `scripts/pages.mjs` packs them into a ZIP file during the build.
