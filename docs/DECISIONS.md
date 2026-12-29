# Decisions

| Decision | Reason |
|---|---|
| Static site, no backend | GitHub Pages serves static files only. No cost, no server to secure. |
| Results only in `sessionStorage` | The site is for finding and understanding, not for tracking people. Nothing to back up, sync or protect. |
| Five areas in one header | The purpose of each page is clear, and no page is more than two levels deep. |
| Goals (`paths.yaml`) are only lists | A reader who wants a quick answer is never sent through a course. |
| Quick references are separate from lessons | A reference answers in seconds and links to the lesson, so text is not repeated. |
| Reference examples state their output | A script can run them and find mistakes. |
| Search runs in the browser and is loaded on first use | No search service is needed and the first page stays small. |
| Generic examples (tickets, shop, bank, cloud) | They are understood without knowledge of one industry or product. |
| Every page has a real address and its own HTML file | Search engines ignore the part after `#`, so they saw one page instead of several hundred. Files work on GitHub Pages without server rules. Old links with `/#/` are forwarded. |
| Old addresses redirect | Existing links keep working. |
| Content as YAML files | Content stays separate from code and can be checked automatically. |
| One download per subject | Lesson text loads when a subject is opened. |
| MIT license | Short, well known, and allows reuse. One license for code and content is easier for contributors than two. |
| Light, Dark and System theme | System is the default. One list of colour names with two values each, so no page needs special dark rules. |
| `localStorage` holds only the theme and the last three lessons | Readers can continue where they stopped without an account. They can delete the list, and nothing leaves the browser. |
| Before-and-after views as data, not images | They stay readable in both themes and on phones, can be checked, and the marks cannot be wrong because they are calculated. |
| Figures are our own SVG drawings | No license questions, sharp at every size, small, and they follow the light and dark theme. |
| VB.NET is its own subject and links to the general lessons | Object orientation, SQL and debugging are explained once. The VB.NET lessons show only what is different there. |
| VB.NET versions are in one file, `content/versions.yaml` | A later change of the version is one edit, and the examples are tested against it. |
| The VB.NET lessons use .NET 10 and not .NET 11 | .NET 10 is the long-term support release. Both end on 14 November 2028. |
| Quizzes have two levels, *Basics* and *Real-world* | The first questions were too hard for students. They stay as *Real-world*; *Basics* is new and comes first. |
| The VB.NET part has a second entrance for maintainers | They start from a problem, not from a concept. See `docs/VBNET-GAP-ANALYSIS.md`. |
| The problem finder compares text in the browser with patterns, without a model or server | Error messages can contain names of servers and people, so they must not leave the computer. Results are also always the same. |
| Each problem page says whether we caused the problem in a test | Readers can judge how far to trust it. |
| The health check is a readable PowerShell script | Windows has PowerShell, nothing must be installed, and the reader can check that it only reads. |
| No area tabs on pages about one single thing | "All references" looked active on a page that shows one reference. The link above the title already leads back. |
| The project was renamed from TechPath to TechUnfold | Lessons unfold section by section, and several training companies already use the name TechPath. The storage keys keep the prefix `techpath:`, so that visitors keep their chosen theme. |
| Versions & Evolution is a tab of the Quick Reference, not an area of its own | It belongs to the technology pages that exist already. The data loads only when the tab opens. |
| Database products have separate version lists | MySQL, PostgreSQL, Oracle and SQL Server have different versions, features and support. "SQL" has none of these. |
| Version samples are run in the real versions, and the page shows the result | A claim such as "not in Java 9" can then be trusted. Results are stored, because the build cannot start 11 products. |
| Search says when no page fits | A wrong page looks like an answer. A note such as "There is no page about this for Java yet" is honest. |
| Analogies are one short line and a list of pairs, not a story | They must be quick to read. The validator limits the text to 25 words. A lesson has no analogy if it adds little or repeats another one. |
| Search results and the index open the exact place in a lesson and mark the word | Readers who look something up know what they want. The right page alone still left them to open several sections. |
| The index from A to Z is built from the content, with a short list of additions | A list kept by hand would soon miss terms or point to places that no longer exist. |
| Marks use the CSS highlight registry, plus a bar beside the paragraph | The text of the page is not changed. Browsers without the registry still show the bar and go to the place. |
| *Function calling* and *Tool calling* are one lesson | Vendors use both names for the same thing, and the two lessons repeated each other. The old address leads to the new lesson. |
| The Quick Reference opens with categories, not with all entries | The full list was about 12,000 pixels long. The filter still searches all entries. |
| A lesson starts with its text | The position in a system and the prerequisites moved to the side, because readers had to pass them before the first sentence. |
| One subject, one place | The site was sorted by kind of tool (Visualize, Practice), so one subject was spread over five menus. Readers did not know where to start or stop. Now each subject page has the same five steps, and each diagram, game and case study belongs to one subject. |
| Two areas, one door for each page | Menus next to search, cards on the homepage and tabs all led to the same pages. Now the header has Learn and Quick Reference. The index, versions and the problem finder are views of the Quick Reference. |
| The Projects area is hidden for now | The other aims come first. The pages are not deleted, and one value in `src/lib/nav.ts` shows them again. |
| The homepage has only search and two choices | Category lists and a diagram further down repeated what the header already offers. |
| Lessons say how their code was checked | *Tested*, *Compiled, not run* and no note are different facts. A hash makes an old result visible. |
| The debugging exercise has two mistakes, and one hides the other | This happens in real old programs. A single planted error would teach only searching, not checking after each change. |
| The program of the exercise uses SQLite | It has triggers and needs no server, so it can run on every computer and in our tests. |
