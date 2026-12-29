Ticket Desk: a small program with a mistake, for the TechUnfold debugging exercise.
All data is invented.

You need the .NET SDK 10. The window needs Windows. The check runs on Windows, macOS and Linux.

  dotnet run --project App      opens the window (Windows only)
  dotnet run --project Check    closes three tickets and compares the hours

Both start with a fresh database each time, so you cannot break anything.
The exercise with hints and solution: https://prajudarekar04.github.io/TechUnfold/debug/ticket-hours
