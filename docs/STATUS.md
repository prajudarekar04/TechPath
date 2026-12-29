# Status

## Completed and verified (28 December 2026, Chromium)

- 256 *Basics* and 446 *Real-world* quiz questions, 45 before-and-after views, 18 drawings.
- Five areas, 128 lessons in 7 subjects, 129 quick references, 8 learning paths, 6 case studies, a VB.NET problem finder with 35 problems, search over everything.
- `npm run build`: content check, type check and build pass.
- `npm run test:e2e`: 4246 checks, 0 problems. It opens every lesson, reference and page, at desktop and phone width where it matters, uses the exercises, checks search and redirects, measures text contrast on the main pages and lessons in the light and dark theme, and checks that only the theme choice is written to `localStorage`. The build is served under `/TechUnfold/`, like GitHub Pages.
- The same test against the live site, at its former address `/TechPath/`, for the quiz level release: 3666 checks, 0 problems.
- `npm run test:examples`: 71 examples were run and give the documented output. The 6 SQL examples were skipped this time; they passed on PostgreSQL in an earlier release and have not changed.

- VB.NET, on .NET SDK 10.0.116 on Linux: 16 lesson examples and 7 reference examples were run and give the documented output. The Windows Forms, SQL Server and .NET Framework 4.8 code was compiled. The ADO.NET example was also run with SQLite in place of SQL Server.
- VB.NET maintenance part (`docs/VBNET-GAP-ANALYSIS.md`): 19 of the 35 problems were caused with a test program on .NET 10 and SQL Server 2022. `TicketStore` ran on SQL Server 2022 (saved, rejected with an old version, rolled back when the history fails). 41 repair snippets compile on .NET 10 and .NET Framework 4.8. The health check script gave the expected counts for a test solution and ran on two open-source programs, with PowerShell 7 on Linux.
- VB.NET facts (language version, support dates, strategy, unsupported technologies, upgrade tools) were compared with learn.microsoft.com and the .NET release index.

- SmartDesk, 29 December 2026: the project was built by following its steps, on Java 21, Spring Boot 4.2.1, MySQL 8.0 and PostgreSQL 16 with pgvector. 12 automated tests passed. They cover storage, broken JSON, search, tools, the step limit, access rights and approval. The runtime part of the container image was also built and started. The faults that this found were corrected on the site. Embeddings came from a real local model (all-MiniLM-L6-v2).
- Analogies: 109 lessons have one in the short format, 12 lessons have none on purpose.

## Not verified

- SmartDesk with a real language model. No API key was used: a scripted stand-in took its place, so the quality of answers, the answer part of the evaluation and prompt injection against a real model are not tested. The web page, the tracing view, the pipeline and the Maven step inside the image build were not run.

- Windows Forms code, Visual Studio steps and programs on .NET Framework were not run, because they need Windows. The same is true for WPF, Web Forms, COM and the health check script in Windows PowerShell 5.1. A few statements (Event Viewer, dump files, ClickOnce, GAC order, licence files) are based on common knowledge and were not found word for word in the documentation this time.

- Reference examples without an `output` (except VB.NET), and code inside lessons of the other subjects, were reviewed by reading. They were not run.
- Firefox, Safari, real phones and screen readers were not tested.
