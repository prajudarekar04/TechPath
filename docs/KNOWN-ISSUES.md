# Known issues

| Issue | Cause | Workaround |
|---|---|---|
| Quiz scores are gone after closing the tab | Intended: results are kept for the session only | None needed |
| Data of version 1 is still in some browsers | Version 1 saved progress and notes in `localStorage` under `techpath:v1`. Version 2 does not read, change or delete it | Delete the site data in the browser settings, or keep the value if you still need your notes |
| The detailed architecture view is small on phones | 17 boxes on a narrow screen | Use the simple view, play an example (it zooms in), or zoom and drag |
| Search does not correct typing mistakes | It compares the beginnings of words | Type a shorter part of the word |
| No pages about some searched topics: JDBC, single AWS, Azure or Google Cloud services | They are not written yet | The search says so or shows the nearest page |
| Oracle 12c and 19c samples were tested on Oracle 18 and 21 | There is no free image of 12c and 19c | The page names the tested version |
| SQL Server 2016 samples have no "Tested" line | There is no image of 2016 | None |
| After a release, a page that was open before may ask for "Try again" | It asks for files of the older version | Reload the page |
| Search is in English only | All content is English | None |
| Some facts depend on version | Tools change | Lessons say so; check the official documentation |
| The health check script counts places that are harmless, or misses some | It searches text and does not understand the code | Open the places before you judge them |
| The health check script was not run on Windows PowerShell 5.1 | No Windows computer in the build environment | Tested with PowerShell 7. Please report errors |
| Links to `/TechPath/` no longer work | The project was renamed, and the repository name is part of the site address | Use https://prajudarekar04.github.io/TechUnfold/ |
| The window of the debugging exercise was compiled, but not opened | No Windows computer in the build environment | The check program was run. Please report errors of the window |
| Tested Java examples use stand-ins for the rest of the application | The lessons show only a part of a program | The lesson says so. The stand-ins are in `tests/lessons/java/` |
