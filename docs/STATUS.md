# Status

## Completed and verified (28 December 2026, local build, Chromium)

- Five areas, 107 lessons, 115 quick references, 6 learning paths, 3 case studies, search over everything.
- `npm run build`: content check, type check and build pass.
- `npm run test:e2e`: 2474 checks, 0 problems. It opens every lesson, reference and page, at desktop and phone width where it matters, uses the exercises, checks search and redirects, and checks that nothing is written to `localStorage`. The build is served under `/TechPath/`, like GitHub Pages.
- `npm run test:examples`: 54 reference examples were run and give the documented output, including SQL on PostgreSQL.

## Not verified

- Reference examples without an `output`, and code inside lessons and the SmartDesk project, were reviewed by reading. They were not run.
- Firefox, Safari, real phones and screen readers were not tested.
