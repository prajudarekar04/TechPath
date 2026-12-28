# Known issues

| Issue | Cause | Workaround |
|---|---|---|
| Quiz scores are gone after closing the tab | Intended: results are kept for the session only | None needed |
| Data of version 1 is still in some browsers | Version 1 saved progress and notes in `localStorage` under `techpath:v1`. Version 2 does not read, change or delete it | Delete the site data in the browser settings, or keep the value if you still need your notes |
| The detailed architecture view is small on phones | 17 boxes on a narrow screen | Use the simple view, play an example (it zooms in), or zoom and drag |
| Search does not correct typing mistakes | It compares the beginnings of words | Type a shorter part of the word |
| Search is in English only | All content is English | None |
| Some facts depend on version | Tools change | Lessons say so; check the official documentation |
| Links to `/TechPath/` no longer work | The project was renamed, and the repository name is part of the site address | Use https://prajudarekar04.github.io/TechUnfold/ |
