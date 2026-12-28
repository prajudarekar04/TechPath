# Contributing to TechUnfold

Thank you for helping. Small corrections are as useful as new lessons, and you do not need to be an expert.

| I want to… | Start here |
|---|---|
| Report a mistake or suggest a topic | [Open an issue](https://github.com/prajudarekar04/TechUnfold/issues/new/choose) |
| Fix a typing mistake | [Edit on GitHub](#fix-a-typing-mistake-without-installing-anything), nothing to install |
| Add a quick reference, lesson or exercise | [Your first contribution](#your-first-contribution-step-by-step) |
| Change the application | [Change code](#change-code) |

## Fix a typing mistake without installing anything

1. Find the file. The page `/#/topics/indexing` comes from `content/topics/databases/indexing.yaml`, and the page
   `/#/reference/git-undo` from `content/reference/git.yaml`. You can also search the repository for a few words of the text.
2. Open the file on GitHub and select the pencil icon. GitHub makes your own copy (a *fork*).
3. Change the text, then select **Commit changes** and **Propose changes**.
4. Select **Create pull request**.

## Your first contribution, step by step

You need a GitHub account, [Git](https://git-scm.com/) and [Node.js](https://nodejs.org/) 22 or later.
A short quick reference is a good first task. For a new lesson or a larger change, please open an issue first, so that
nobody does the same work twice.

1. Select **Fork** on the [repository page](https://github.com/prajudarekar04/TechUnfold). Then download your copy. Replace `YOUR-NAME`:

   ```bash
   git clone https://github.com/YOUR-NAME/TechUnfold.git
   cd TechUnfold
   npm install
   ```

2. Create a branch for your change:

   ```bash
   git switch -c add-git-tags
   ```

3. Start the site and open the address shown in the terminal. It updates while you edit.

   ```bash
   npm run dev
   ```

4. Edit the content. The format, with examples to copy, is in [CONTENT-GUIDE.md](CONTENT-GUIDE.md).
   - **Quick reference:** append an entry to `content/reference/<category>.yaml`.
   - **Lesson:** add a line to `content/subjects.yaml` and create `content/topics/<subject>/<id>.yaml`.
     `content/topics/databases/indexing.yaml` is a complete example.

5. Check everything:

   ```bash
   npm run build
   ```

6. Save and send your change:

   ```bash
   git add .
   git commit -m "Add Git tags reference"
   git push -u origin add-git-tags
   ```

7. Open your fork on GitHub and select **Compare & pull request**.

### Common messages from the content check

| Message | What to do |
|---|---|
| `Nested mappings are not allowed…` | The text contains `: `. Put the whole text in quotes. Other messages about unknown references can come from the same mistake |
| `unknown related reference …` | The id under `related` does not exist. Copy it from a file in `content/reference/` |
| `unknown lesson …` | The id under `lessons` does not exist. Copy it from `content/subjects.yaml` |
| `missing topics/…/….yaml` | The lesson is listed in `subjects.yaml`, but its file is missing or has another name |
| `task.title must be text` | A field is missing, or its name or indentation is wrong |

### What happens next

The same check runs on your pull request. For a first contribution, a maintainer may have to start it. A maintainer then
reads the change and may ask questions or suggest edits. To update the pull request, commit and push to the same branch.
After it is merged, the site is published automatically.

## Change code

- The navigation is one list in `src/lib/nav.ts`. A new page also needs a route in `src/App.tsx`.
- `src/components/FlowDiagram.tsx`, `Quiz.tsx`, `ui.tsx` and `Layout.tsx` are used by many pages. Run `npm run test:e2e` after changing them.
- Use the colour names from `src/index.css` (such as `bg-surface`, `text-muted`), never a fixed colour. Each name has a light and a dark value.
- A new subject needs colours in `src/index.css`, a loader in `src/bundles/` and one line in `src/lib/content.ts`.
- Keep the site static. Please discuss a new dependency in an issue first.
- Do not store personal data or permanent progress. Session results belong in `src/lib/session.ts`.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the parts work together.

## Rules

- Be kind and patient. Everybody was a beginner once.
- Use only fictional data. Never commit keys, passwords, real company names or internal documents.
- Write in your own words, and check facts against the official documentation.
- Contributions are published under the [MIT License](LICENSE).
