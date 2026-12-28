# Architecture

```
content/*.yaml ──(vite.config.ts: YAML to JavaScript at build time)──► src/lib/content.ts ──► pages and components
                                                                      src/lib/store.ts ◄──► browser localStorage
```

1. `src/main.tsx` starts `src/App.tsx`, which maps addresses to pages. Pages load on demand.
2. `src/lib/content.ts` holds the types and the topic list, and loads the lessons of one subject at a time through `src/bundles/`.
3. `src/lib/store.ts` is the only file that reads or writes saved progress. It checks imported data before using it.
4. `src/components/FlowDiagram.tsx` draws every lesson diagram from the `nodes` and `edges` in its YAML file.
5. `scripts/validate-content.mjs` runs before each build and stops it when content is broken.
6. `.github/workflows/deploy.yml` builds each push to `main` and publishes `dist/`.

Shared files: a change in `FlowDiagram`, `Quiz`, `ui` or `store` affects many pages, so run the end-to-end test after it.
