# VB.NET gap analysis

Audience: a developer who already works on a VB.NET business application and has to understand, maintain, debug, extend or modernize it.
Written December 2026, before the maintenance part was added.

**Where the findings come from.** Confirmed: the content of the 14 existing lessons and 11 references, word counts in them, Microsoft documentation, and errors that were caused with test programs. Judgement: the order of priority. It comes from common practice, not from a survey of users.

## 1. What the section gave before

It explained the language well: types, loops, classes, events, `Try` and `Using`. It also covered thin Windows Forms handlers, ADO.NET with parameters, `Await`, the debugger, recognizing .NET Framework, and the order of a migration. Most examples were run.

## 2. What was missing beyond fundamentals

Nearly all lessons started from a concept ("What is an event?"). A maintainer starts from a symptom ("The handler runs three times"). There was no way from the symptom to the concept. These words did not appear at all in the lessons: bitness (x86), COM registration, regional settings, binding redirect, memory leak, licences, installer, ClickOnce, BinaryFormatter, characterization test, dump, Event Viewer.

## 3. The gaps, in order of priority

| # | Real problem | What was there | Why it matters | Solution on the site |
|---|---|---|---|---|
| 1 | "I have this error now. What do I check first?" | Concepts only | It happens every day | **Problem finder** (`/fix`): 35 problems. Each has first checks, a repair, *the repair that makes it worse* and a proof |
| 2 | An unknown program with thousands of lines | "Look at the project file" | Nothing else is possible before this | Lesson *Finding your way*, and the **health check script** for the reader's own solution |
| 3 | A change without tests | "Write a test or note the results" | The largest fear, and the reason why code gets worse | Lesson *Changing old code safely*: 4,001 cases find one difference |
| 4 | It fails only at the customer | "Improve the logging" | Cannot be solved with a debugger | Lesson *Errors that happen only at the customer*, reference *Dates and numbers* |
| 5 | DLL, config, 32/64 bit, COM, licences, installation | One word each, or nothing | Errors after each installation or new computer | Lesson *Configuration, DLL files and deployment*, reference *Configuration files* |
| 6 | Wrong or lost data without a message | `On Error Resume Next` only | The most expensive kind of error | Lesson *Keeping data correct*, run on SQL Server 2022 |
| 7 | Slow, frozen or growing programs | `Await` only | Usual complaint of users | Lesson with three tests for three causes, with measured numbers |
| 8 | Migration compiles, but behaves differently | Order of the steps | Found only after the release | Reference *What changes silently* |
| 9 | Security holes in old code | Parameters explained | Known in theory, hard with 140 places | Case study *A security report*, counts in the health check |
| 10 | WPF and Web Forms | Two mentions | A smaller group, but nothing helped them | One lesson about the silent parts of both |

## 4. Known in theory, hard in practice

| "I know that …" | The hard part | Where it is practised |
|---|---|---|
| … tests are important | The rule is inside a click handler | *Changing old code safely* |
| … SQL needs parameters | Order and proof for 140 places | Case *A security report* |
| … I should not change two things at once | Refusing the update that everybody wants | Case *You inherit a program* |
| … dates depend on the culture | Proving it without the customer's computer | Case *Wrong on only one computer* |
| … errors must be logged | Writing what support really needs | *Errors that happen only at the customer* |

## 5. Left out on purpose

- Entity Framework, reports (Crystal Reports, RDLC), WCF and Windows services: useful, but they do not affect every application. They are the next candidates.
- A test framework in depth, NuGet in depth and data binding in grids.
- Producers of control libraries: too different, and their own documentation is better.

## 6. What was checked, and what was not

- Run: all VB.NET examples with an output on .NET 10, `TicketStore` and the query comparison on SQL Server 2022, and 19 of the 35 problems with a test program. Each problem page says whether we caused the problem.
- Compiled only: the repair snippets for Windows Forms, on .NET 10 and .NET Framework 4.8.
- The health check script ran in PowerShell 7 on Linux with a small test solution and two open-source programs (about 96,000 and 400,000 lines). **It has not been run on Windows or in Windows PowerShell 5.1.**
- Not run: Windows Forms, WPF and Web Forms windows, COM, the Visual Studio steps and .NET Framework itself. These parts are based on documentation and common practice.
