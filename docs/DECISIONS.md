# Decisions

| Decision | Reason |
|---|---|
| Static site, no backend | GitHub Pages serves static files only. No cost, no server to secure. |
| Progress in `localStorage` | Works without login. Limit: one browser only. Backup and restore reduce the risk. |
| Addresses with `/#/` | Refresh and deep links work on GitHub Pages without server rules. |
| Lessons as YAML files | Content stays separate from code and can be checked automatically. Code examples need no escaping. |
| One download per subject | The first page stays small. Lesson text loads when a subject is opened. |
| Fifth status "Already understood" | Known topics count as progress but are not scheduled for revision. |
| Mock Windchill data only | No company data, and no invented Windchill API names. |
