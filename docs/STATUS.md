# Status

## Completed and verified (28 December 2026, Chromium)

- Five areas, 107 lessons, 115 quick references, 6 learning paths, 3 case studies, search over everything.
- `npm run build`: content check, type check and build pass.
- `npm run test:e2e`: 3185 checks, 0 problems. It opens every lesson, reference and page, at desktop and phone width where it matters, uses the exercises, checks search and redirects, measures text contrast on the main pages and lessons in the light and dark theme, and checks that only the theme choice is written to `localStorage`. The build is served under `/TechPath/`, like GitHub Pages.
- The same test against https://prajudarekar04.github.io/TechPath/, for the theme release: 2857 checks, 0 problems.
- `npm run test:examples`: 54 reference examples were run and give the documented output, including SQL on PostgreSQL.

## Not verified

- Reference examples without an `output`, and code inside lessons and the SmartDesk project, were reviewed by reading. They were not run.
- Firefox, Safari, real phones and screen readers were not tested.
