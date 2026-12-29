# Status

## Completed and verified (29 December 2026, Chromium)

- 387 *Basics* and 619 *Real-world* quiz questions, 55 before-and-after views, 23 drawings.
- Two areas, Learn and Quick Reference (Projects is hidden for now), one page with five steps for each subject, 171 lessons in 11 subjects, 139 quick references, an index with 1023 terms, Versions & Evolution for 11 technologies with 155 features, 12 goals, 12 mind maps, 6 case studies, a VB.NET problem finder with 35 problems, search over everything.
- `npm run build`: content check, type check, search test and build pass, and 441 pages get their own HTML file.
- `npm run test:e2e`: 11992 checks, 0 problems. It also checks that every map, walkthrough, game and case study is on exactly one subject page and leads back to it. It opens every lesson, reference and page, at desktop and phone width where it matters, uses the exercises, checks search and redirects, measures text contrast on the main pages and lessons in the light and dark theme, and checks that only the theme choice and the last three lessons are written to `localStorage`. It also checks the title and link preview of every page, old links with `/#/`, and that no line of a lesson diagram crosses a box. The build is served under `/TechUnfold/`, like GitHub Pages.
- The same test against the live site, for the release with the four new subjects: 11499 checks, 0 problems.
- `npm run test:examples`: 105 examples were run and give the documented output. 9 were skipped in that run: the web API example, which passed separately with FastAPI 0.170, and 8 SQL examples. Of these, 2 passed separately on PostgreSQL 18, and 6 passed in an earlier release and have not changed.
- `npm run test:lessons`: of the 106 older lesson examples without an output, 91 were checked: 72 Java, 16 database, 2 Git and 1 JavaScript example. 89 ran and 2 Java examples were compiled only (`llm-apis`, `metadata-filtering`). Java 21 with Spring Boot 4.2.1, MySQL 8.4, PostgreSQL 17, TimescaleDB, MongoDB 8, Neo4j 5 and Elasticsearch 9 were used. Corrected: a cost query that gave 0.00 on PostgreSQL, a missing `CREATE EXTENSION`, a chunk with only a heading, old Jackson names and some old names in texts.
- `npm run test:debug`: the program of the debugging exercise shows its error, both repairs have the results that the page tells, and the window compiles.
- `npm run test:search`: 79 searches, all give the expected page, place or note.
- Subjects added on 29 December 2026 (Web Development, Python, Data Structures and Algorithms, DevOps and Cloud, 44 lessons): the HTML, CSS and React examples were run in Chromium, the Compose, image and Kubernetes examples in Docker and a local cluster, the infrastructure example with OpenTofu 1.13, and the tests of the Python testing lesson with pytest and mypy.
- Finding things: all 903 links that the index had in the previous release were opened. Each one found the word at the named place. The 2 new Java references (`HashMap`, `HashSet`) were run and give the documented output.
- `npm run test:versions` (29 December 2026): 148 of the 151 code samples were run or compiled in the listed versions and behave as described. The other 3 belong to SQL Server 2016, and 4 features have no code. C#, VB.NET, Spring Boot and Angular samples were compiled, not started.

- VB.NET, on .NET SDK 10.0.116 on Linux: 16 lesson examples and 7 reference examples were run and give the documented output. The Windows Forms, SQL Server and .NET Framework 4.8 code was compiled. The ADO.NET example was also run with SQLite in place of SQL Server.
- VB.NET maintenance part (`docs/VBNET-GAP-ANALYSIS.md`): 19 of the 35 problems were caused with a test program on .NET 10 and SQL Server 2022. `TicketStore` ran on SQL Server 2022 (saved, rejected with an old version, rolled back when the history fails). 41 repair snippets compile on .NET 10 and .NET Framework 4.8. The health check script gave the expected counts for a test solution and ran on two open-source programs, with PowerShell 7 on Linux.
- VB.NET facts (language version, support dates, strategy, unsupported technologies, upgrade tools) were compared with learn.microsoft.com and the .NET release index.

- SmartDesk, 29 December 2026: the project was built by following its steps, on Java 21, Spring Boot 4.2.1, MySQL 8.0 and PostgreSQL 16 with pgvector. 12 automated tests passed. They cover storage, broken JSON, search, tools, the step limit, access rights and approval. The runtime part of the container image was also built and started. The faults that this found were corrected on the site. Embeddings came from a real local model (all-MiniLM-L6-v2).
- Analogies: 124 lessons have one. The others have none on purpose.

## Not verified

- 15 older examples are prompts, plans, configuration files, JSON messages, a decision record and a Dockerfile. They have no test note.
- The window of the debugging exercise was not opened on Windows.
- The pipeline of the CI/CD lesson was checked with a linter and never ran on GitHub. Terraform itself, uv, Poetry and the PowerShell commands of the Python lessons were not run. Names and behaviour of cloud services come from general knowledge.
- Whether search engines take up the new page addresses. This takes weeks and depends on them.
- No test with real readers was done yet. A plan is in `docs/USER-TEST.md`.

- Versions & Evolution: the texts under *Limits and common problems* and *Before you move* come from official notes and general knowledge, and were not tested one by one. Python 2.7 to 3.15, for example, were run only for the listed samples. The Microsoft links, one .NET support page, the Node.js 26 notes and several Oracle and MySQL pages were confirmed. The other official sites could not be opened from the build environment, so their links were not clicked.

- SmartDesk with a real language model. No API key was used: a scripted stand-in took its place, so the quality of answers, the answer part of the evaluation and prompt injection against a real model are not tested. The web page, the tracing view, the pipeline and the Maven step inside the image build were not run.

- Windows Forms code, Visual Studio steps and programs on .NET Framework were not run, because they need Windows. The same is true for WPF, Web Forms, COM and the health check script in Windows PowerShell 5.1. A few statements (Event Viewer, dump files, ClickOnce, GAC order, licence files) are based on common knowledge and were not found word for word in the documentation this time.

- Reference examples without an `output` (except VB.NET), and code inside lessons of the other subjects, were reviewed by reading. They were not run.
- Firefox, Safari, real phones and screen readers were not tested.
