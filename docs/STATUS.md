# Status

## Completed and verified (28 December 2026, Chromium)

- 242 *Basics* and 425 *Real-world* quiz questions, 39 before-and-after views, 18 drawings.
- Five areas, 121 lessons in 7 subjects, 126 quick references, 7 learning paths, 3 case studies, search over everything.
- `npm run build`: content check, type check and build pass.
- `npm run test:e2e`: 3666 checks, 0 problems. It opens every lesson, reference and page, at desktop and phone width where it matters, uses the exercises, checks search and redirects, measures text contrast on the main pages and lessons in the light and dark theme, and checks that only the theme choice is written to `localStorage`. The build is served under `/TechUnfold/`, like GitHub Pages.
- The same test against the live site, at its former address `/TechPath/`, for the quiz level release: 3666 checks, 0 problems.
- `npm run test:examples`: 65 examples were run and give the documented output. The 6 SQL examples were skipped this time; they passed on PostgreSQL in an earlier release and have not changed.

- VB.NET, on .NET SDK 10.0.116 on Linux: 11 lesson examples and 6 reference examples were run and give the documented output. The Windows Forms, SQL Server and .NET Framework 4.8 code was compiled. The ADO.NET example was also run with SQLite in place of SQL Server.
- VB.NET facts (language version, support dates, strategy, unsupported technologies, upgrade tools) were compared with learn.microsoft.com and the .NET release index.

## Not verified

- Windows Forms code, Visual Studio steps and programs on .NET Framework were not run, because they need Windows. No SQL Server was available.

- Reference examples without an `output` (except VB.NET), and code inside lessons of the other subjects and the SmartDesk project, were reviewed by reading. They were not run.
- Firefox, Safari, real phones and screen readers were not tested.
