// End-to-end test of the built site, served from /TechPath/ like on GitHub Pages.
// Run: npm run build && npm run test:e2e        Live site: BASE_URL=https://… npm run test:e2e
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { parse } from 'yaml'
const require = createRequire(import.meta.url)
let pw; try { pw = require('playwright') } catch { console.error('Install Playwright first: npm i -D playwright && npx playwright install chromium'); process.exit(1) }

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'dist')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' }
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  const f = path.join(dist, p.replace(/^\/TechPath\//, '/').replace(/\/$/, '/index.html'))
  if (!p.startsWith('/TechPath/') || !f.startsWith(dist) || !fs.existsSync(f)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'text/plain' }); fs.createReadStream(f).pipe(r)
})
let base = process.env.BASE_URL
if (!base) { await new Promise((ok) => server.listen(0, ok)); base = `http://localhost:${server.address().port}/TechPath/` }
base = base.replace(/\/?$/, '/')

const subjects = parse(fs.readFileSync(path.join(root, 'content/subjects.yaml'), 'utf8'))
const topics = subjects.flatMap((s) => s.topics)
const maps = parse(fs.readFileSync(path.join(root, 'content/mindmaps.yaml'), 'utf8'))
const labs = parse(fs.readFileSync(path.join(root, 'content/labs.yaml'), 'utf8'))
const browser = await pw.chromium.launch()
const problems = []; let checks = 0
const ok = (c, m) => { checks++; if (!c) { problems.push(m); console.log('  ✗', m) } }
async function open(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts })
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`console ${m.type()} at ${page.url()}: ${m.text().slice(0, 200)}`) })
  page.on('pageerror', (e) => problems.push(`page error at ${page.url()}: ${e.message}`))
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()} ${r.url()}`) })
  page.go = async (h) => { await page.goto(`${base}#${h}`); await page.locator('main h1').waitFor() }
  return page
}
const test = async (name, fn, opts) => {
  const page = await open(opts), t = Date.now()
  try { await fn(page) } catch (e) { problems.push(`${name}: ${e.message.split('\n').slice(0, 3).join(' ')}`) }
  console.log(`${name} (${Date.now() - t} ms)`); await page.context().close()
}
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const links = new Set()
const collect = async (p) => { for (const h of await p.locator('a[href]').evaluateAll((a) => a.map((x) => x.getAttribute('href')))) links.add(h) }

const routes = ['/', '/roadmap', '/subjects', ...subjects.map((s) => `/subjects/${s.id}`), '/architecture', '/mindmaps', '/mindmaps/connect', ...maps.map((m) => `/mindmaps/${m.id}`),
  '/labs/walkthroughs', ...labs.match.map((m) => `/labs/match/${m.id}`), ...labs.arrange.map((m) => `/labs/arrange/${m.id}`), '/labs/scenarios', '/labs/databases', '/labs/tasks', '/project', ...Array.from({ length: 10 }, (_, i) => `/project/${i + 1}`),
  '/quizzes', ...subjects.map((s) => `/quizzes/${s.id}`), '/quizzes/mixed', '/revision/due', '/revision/cards', '/revision/flip', '/revision/mistakes', '/revision/notes', '/revision/bookmarks', '/progress']

const jobs = [
  ['every page, desktop', async (p) => { for (const r of routes) { await p.go(r); await p.waitForTimeout(120); await collect(p); ok((await overflow(p)) <= 0, `${r} scrolls sideways on desktop`); ok(!(await p.getByText('This page does not exist').count()), `${r} not found`) } }],
  ['every page, phone', async (p) => { for (const r of routes) { await p.go(r); await p.waitForTimeout(120); ok((await overflow(p)) <= 0, `${r} scrolls sideways on phone by ${await overflow(p)}px`) } }, { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true }],
  ...[0, 1, 2].map((k) => [`every lesson, part ${k + 1}`, async (p) => {
    for (const t of topics.filter((_, i) => i % 3 === k)) {
      await p.go(`/topics/${t.id}`)
      ok((await p.locator('main h1').innerText()) === t.title, `${t.id}: wrong title`)
      await p.getByRole('button', { name: 'Open all sections' }).click()
      await p.locator('.react-flow__node').first().waitFor()
      await p.waitForTimeout(80)
      const n = await p.locator('.react-flow__node').count(), e = await p.locator('.react-flow__edge').count()
      ok(n >= 4 && e >= 3, `${t.id}: diagram has ${n} nodes, ${e} edges`)
      ok((await overflow(p)) <= 0, `${t.id}: page scrolls sideways`)
      const cut = await p.locator('.node').evaluateAll((a) => a.filter((x) => x.scrollHeight > x.clientHeight + 2 || x.scrollWidth > x.clientWidth + 2).map((x) => x.innerText))
      ok(!cut.length, `${t.id}: diagram text cut: ${cut}`)
      ok((await p.locator('article section h2').count()) >= 12, `${t.id}: sections missing`)
      await collect(p)
    }
  }, k === 2 ? { viewport: { width: 375, height: 740 } } : {}]),
  ['lesson, quiz, persistence', async (p) => {
    await p.go('/topics/indexing')
    const intro = p.getByRole('button', { name: 'Simple introduction' })
    await intro.click(); ok((await intro.getAttribute('aria-expanded')) === 'false', 'section does not close')
    await p.getByRole('button', { name: /See it in a system/ }).click()
    await p.getByRole('button', { name: 'Query optimizer' }).click()
    ok(await p.getByText('Compares possible plans').isVisible(), 'diagram note missing')
    await p.getByRole('button', { name: /Knowledge check/ }).click()
    for (let i = 0; i < 3; i++) {
      const q = p.getByTestId('quiz')
      if (i === 0) await q.locator('button:not([data-correct])').first().click(); else await q.locator('button[data-correct]').click()
      await q.getByRole('button', { name: /Next question|See my score/ }).click()
    }
    ok((await p.getByTestId('quiz-score').innerText()) === 'You scored 2 out of 3', 'quiz score wrong')
    await p.getByLabel('My notes').fill('index note <b>x</b>')
    await p.getByRole('button', { name: 'Bookmark', exact: true }).first().click()
    await p.getByLabel('Status of Indexing').selectOption('completed')
    await p.reload(); await p.locator('main h1').waitFor()
    ok((await p.getByLabel('My notes').inputValue()) === 'index note <b>x</b>', 'note not saved')
    ok((await p.getByLabel('Status of Indexing').inputValue()) === 'completed', 'status not saved')
    ok(await p.getByRole('button', { name: 'Bookmarked' }).first().isVisible(), 'bookmark not saved')
    await p.go('/revision/mistakes'); await p.getByRole('button', { name: /Practise 1 question/ }).click()
    await p.getByTestId('quiz').locator('button[data-correct]').click(); await p.getByRole('button', { name: 'See my score' }).click()
    await p.getByRole('button', { name: 'Close quiz' }).click(); ok(await p.getByText('No open mistakes').isVisible(), 'mistake not cleared')
    await p.go('/revision/bookmarks'); ok((await p.getByRole('link', { name: 'Indexing' }).count()) === 1, 'bookmark not listed')
    await p.getByRole('button', { name: 'Remove bookmark: Indexing' }).click(); ok(await p.getByText('No bookmarks yet').isVisible(), 'bookmark not removed')
    await p.go('/progress')
    const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Save a backup' }).click()])
    const file = await dl.path()
    await p.getByRole('button', { name: 'Delete my data' }).click(); await p.getByRole('button', { name: 'Delete everything' }).click()
    ok(await p.getByText('0 of 107 topics').isVisible(), 'reset failed')
    await p.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"version":1,"recent":5,"bookmarks":[{"href":"javascript:1"}],"quiz":{"a":1}}') })
    await p.getByText('Backup restored').waitFor(); await p.go('/revision/bookmarks'); ok(await p.getByText('No bookmarks yet').isVisible(), 'unsafe bookmark imported')
    await p.go('/progress'); await p.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('nope') })
    ok(await p.getByText('not a TechPath backup').isVisible(), 'bad file accepted')
    await p.getByLabel('Backup file').setInputFiles(file); await p.getByText('1 of 107 topics').waitFor()
  }],
  ['revision cycle', async (p) => {
    await p.go('/topics/redis'); await p.getByLabel('Status of Redis').selectOption('revision')
    await p.go('/'); ok(await p.getByRole('link', { name: 'Revise 1 topic' }).isVisible(), 'no revision reminder')
    await p.go('/revision/due'); await p.getByTestId('due').getByRole('button', { name: 'I remember this' }).click()
    ok(await p.getByText('Nothing is due today').isVisible(), 'due list not cleared')
    await p.evaluate(() => { const s = JSON.parse(localStorage['techpath:v1']); s.reviews.redis.at -= 8 * 864e5; localStorage['techpath:v1'] = JSON.stringify(s) })
    await p.reload(); await p.getByTestId('due').waitFor(); ok(await p.getByRole('heading', { name: 'Redis' }).isVisible(), 'topic does not come back')
  }],
  ['search and filters', async (p) => {
    await p.go('/'); await p.keyboard.press('Control+k'); await p.getByRole('combobox').fill('prompt injection'); await p.keyboard.press('Enter')
    await p.waitForURL(/prompt-injection/); ok(true, '')
    await p.keyboard.press('Control+k'); await p.getByRole('combobox').fill('zzzz'); ok(await p.getByText('Nothing found').isVisible(), 'no empty state')
    await p.keyboard.press('Escape'); ok(!(await p.getByRole('combobox').isVisible()), 'Escape does not close search')
    await p.go('/subjects'); await p.getByLabel('Subject', { exact: true }).selectOption('databases'); await p.getByLabel('Importance').selectOption('advanced')
    ok((await p.getByTestId('filter-count').innerText()) === '2 topics', 'filters wrong')
    await p.getByRole('button', { name: 'Clear filters' }).click(); await p.getByLabel('Filter topics by word').pressSequentially('vector'); ok(/^\d+ topics/.test(await p.getByTestId('filter-count').innerText()), 'word filter wrong')
    ok((await p.getByLabel('Filter topics by word').inputValue()) === 'vector', 'filter loses typing')
  }],
  ['architecture', async (p) => {
    await p.go('/architecture'); const c = p.getByTestId('arch-canvas'), a = p.getByTestId('arch-panel')
    const n = await c.locator('.react-flow__node').count()
    await c.getByRole('button', { name: 'Backend (Spring Boot)' }).click(); ok(await a.getByText('Incoming').isVisible(), 'no connections')
    await a.getByRole('button', { name: 'Frontend' }).click(); ok(await a.getByRole('heading', { name: 'Frontend' }).isVisible(), 'cannot follow connection')
    await p.getByRole('button', { name: 'Detailed' }).click(); await p.waitForTimeout(150); ok((await c.locator('.react-flow__node').count()) > n, 'detailed view not larger')
    for (const b of await c.locator('.node').all()) { const t = await b.innerText(); await b.click(); ok((await a.getByRole('heading', { level: 2 }).innerText()) === t, `arch ${t} does not open`) }
    await p.getByLabel('Play an example scenario').selectOption('investigate-delay'); let steps = 1
    while (await a.getByRole('button', { name: 'Next step' }).isEnabled()) { await a.getByRole('button', { name: 'Next step' }).click(); steps++ }
    ok(steps === 11, `scenario has ${steps} steps`)
    await p.getByRole('button', { name: 'Reset diagram' }).click(); ok(await a.getByText('Start here').isVisible(), 'reset failed'); await p.waitForTimeout(150); ok((await c.locator('.react-flow__node').count()) === n, 'reset view failed')
    await c.getByRole('button', { name: 'Databases' }).click(); await a.getByRole('link', { name: /Learn/ }).click(); await p.waitForURL(/relational-databases/)
  }],
  ['mind maps', async (p) => {
    for (const m of maps) {
      await p.go(`/mindmaps/${m.id}`); const c = p.getByTestId('mindmap'); await c.locator('.react-flow__node').first().waitFor()
      const want = 1 + m.branches.reduce((x, b) => x + 1 + (b.children?.length ?? 0), 0)
      await p.waitForTimeout(150); ok((await c.locator('.react-flow__node').count()) === want, `${m.id}: nodes missing`)
      await p.getByRole('button', { name: 'Fold all' }).click(); ok((await c.locator('.react-flow__node').count()) === m.branches.length + 1, `${m.id}: fold failed`)
      await p.getByRole('button', { name: 'Unfold all' }).click(); const e = await c.locator('.react-flow__edge').count()
      await p.getByRole('button', { name: 'Show what comes first' }).click(); await p.waitForTimeout(100); ok((await c.locator('.react-flow__edge').count()) > e, `${m.id}: no prerequisites`)
      const cut = await c.locator('.node').evaluateAll((a) => a.filter((x) => x.scrollHeight > x.clientHeight + 2).map((x) => x.innerText)); ok(!cut.length, `${m.id}: text cut ${cut}`)
    }
    await p.getByRole('button', { name: 'Whole map on one screen' }).click(); await p.waitForTimeout(300)
    const out = await p.getByTestId('mindmap').evaluate((c) => { const r = c.getBoundingClientRect(); return [...c.querySelectorAll('.node')].filter((n) => { const b = n.getBoundingClientRect(); return b.left < r.left || b.right > r.right || b.top < r.top || b.bottom > r.bottom }).length })
    ok(out === 0, `full map: ${out} nodes off screen`); await p.keyboard.press('Escape')
    await p.getByRole('button', { name: 'Revision list' }).click(); await p.getByRole('button', { name: /test myself/ }).click(); await p.getByRole('button', { name: 'Show meaning' }).first().click()
    await p.getByRole('button', { name: 'Map', exact: true }).click(); await p.getByTestId('mindmap').getByRole('button', { name: /Embeddings$/ }).click(); await p.waitForURL(/topics\/embeddings/)
    await p.go('/mindmaps/connect'); const all = await p.getByTestId('connections').locator('li').count(); await p.getByLabel('Show links of').selectOption('what-is-rag'); ok((await p.getByTestId('connections').locator('li').count()) < all, 'connection filter failed')
    await p.getByRole('button', { name: /^Follow/ }).first().click(); ok((await p.getByLabel('Show links of').inputValue()) !== 'what-is-rag', 'follow failed')
  }],
  ['labs', async (p) => {
    for (const m of labs.match) { await p.go(`/labs/match/${m.id}`); const g = p.getByTestId('match')
      await g.getByRole('list', { name: 'Terms' }).getByRole('button', { name: m.pairs[0].term, exact: true }).click(); await g.getByRole('button', { name: m.pairs[1].purpose, exact: true }).click(); ok(await g.getByText('Try another one').isVisible(), `${m.id}: wrong match accepted`)
      for (const x of m.pairs) { await g.getByRole('list', { name: 'Terms' }).getByRole('button', { name: x.term, exact: true }).click(); await g.getByRole('button', { name: x.purpose, exact: true }).click() }
      ok(await g.getByText('All matched, with 1 wrong try').isVisible(), `${m.id}: not solved`) }
    for (const a of labs.arrange) { await p.go(`/labs/arrange/${a.id}`); const g = p.getByTestId('arrange')
      await g.getByRole('button', { name: 'Check order' }).click(); ok(await g.getByText('in the right place').isVisible(), `${a.id}: mixed order accepted`)
      for (let i = 0; i < a.steps.length; i++) for (;;) { const now = await g.locator('[data-step]').allInnerTexts(); const at = now.findIndex((s) => s.startsWith(a.steps[i])); if (at <= i) break; await g.getByRole('button', { name: `Move up: ${a.steps[i]}`, exact: true }).click() }
      await g.getByRole('button', { name: 'Check order' }).click(); ok(await g.getByText('Correct. That is').isVisible(), `${a.id}: right order rejected`) }
    const g = p.getByTestId('arrange'); const before = await g.locator('[data-step]').first().innerText(); await g.locator('li').first().dragTo(g.locator('li').nth(2)); ok((await g.locator('[data-step]').first().innerText()) !== before, 'dragging does nothing')
    await p.go('/labs/scenarios'); for (const _ of labs.scenarios) { await p.getByTestId('scenario').locator('button[data-correct]').click(); ok(await p.getByText('Good choice').isVisible(), 'scenario feedback'); await p.getByRole('button', { name: /Next situation|Back to the first/ }).click() }
    ok(await p.getByText(`Solved: ${labs.scenarios.length}`).isVisible(), 'scenario count')
    for (const w of ['create-cr', 'where-data-lives', 'explain-error', 'rag-flow', 'investigate-cr', 'blocked-access']) { await p.go(`/labs/walkthroughs/${w}`); const n = p.getByRole('button', { name: 'Next step' }); while (await n.count()) await n.click(); ok(await p.getByText('Remember:').isVisible(), `${w}: no ending`) }
    await p.go('/labs/databases'); await p.getByLabel('I need to store').selectOption('files'); ok((await p.getByText('Good fit').count()) === 1, 'database chooser')
    await p.go('/labs/tasks'); await p.locator('main li input').first().check(); ok(await p.getByText('1 tasks finished').isVisible() , 'task not counted')
  }],
  ['roadmap, project, cards', async (p) => {
    await p.go('/roadmap'); await p.getByRole('button', { name: /I already know the 5/ }).click(); ok(await p.getByText('5 of 16').first().isVisible() || await p.getByText('2 of 16').first().isVisible(), 'familiar topics not marked')
    await p.getByRole('button', { name: 'Move Databases and Data Engineering earlier' }).click(); await p.reload(); await p.locator('main h1').waitFor(); ok((await p.locator('main ol > li h2').first().innerText()).includes('Databases'), 'phase order not saved')
    await p.getByRole('button', { name: 'Notes for MySQL' }).click(); await p.getByLabel('Notes: MySQL').fill('mine'); await p.go('/revision/notes'); ok((await p.getByLabel('MySQL', { exact: true }).inputValue()) === 'mine', 'roadmap note missing')
    await p.go('/project/2'); await p.locator('main input[type=checkbox]').first().check(); await p.go('/project'); ok(await p.getByText('1 of 5 steps done').isVisible(), 'project step not saved')
    const files = await p.locator('a[download]').evaluateAll((a) => a.map((x) => x.href)); ok(files.length === 6, 'sample files'); for (const f of files) ok((await p.request.get(f)).ok(), `missing ${f}`)
    await p.go('/revision/flip'); await p.getByRole('button', { name: 'Turn card', exact: true }).click(); await p.getByRole('button', { name: 'I knew it' }).click(); ok(await p.getByText('2 of 107').isVisible(), 'flip card does not advance')
    await p.go('/quizzes/rag'); for (let i = 0; i < 10; i++) { await p.getByTestId('quiz').locator('button[data-correct]').click(); await p.getByRole('button', { name: /Next question|See my score/ }).click() }
    ok(await p.getByText('You scored 10 out of 10').isVisible(), 'subject quiz score'); await p.getByRole('button', { name: 'New questions' }).click(); ok(await p.getByText('Question 1 of 10').isVisible(), 'new quiz'); await p.go('/quizzes'); ok(await p.getByText('Best 10 of 10').isVisible(), 'best score not saved')
  }],
  ['phone menu', async (p) => {
    await p.go('/'); await p.getByRole('button', { name: 'Open menu' }).click()
    for (const n of ['Learning Roadmap', 'Subjects', 'Architecture Explorer', 'Mind Maps', 'Practical Labs', 'IntelliPLM Project', 'Quizzes', 'Revision & Notes', 'My Progress', 'Dashboard']) { await p.getByRole('navigation', { name: 'Main menu' }).getByRole('link', { name: n }).click(); await p.locator('main h1').waitFor(); ok(!(await p.getByRole('dialog', { name: 'Menu' }).isVisible()), `menu stays open: ${n}`); await p.getByRole('button', { name: 'Open menu' }).click() }
  }, { viewport: { width: 375, height: 740 } }],
]
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await test(...jobs.shift()) }))

// Every internal link found anywhere must point to a real page.
const known = new Set([...routes, ...topics.map((t) => `/topics/${t.id}`), '/labs', '/labs/match', '/labs/arrange', '/revision'])
for (const h of links) if (h.startsWith('#')) { const r = h.slice(1); ok(known.has(r) || /^\/labs\/walkthroughs\/[\w-]+$/.test(r), `broken link ${h}`) }
await browser.close(); server.close()
console.log(`\n${checks} checks, ${links.size} different links, ${problems.length} problems`)
for (const p of [...new Set(problems)].slice(0, 40)) console.log(' -', p)
process.exit(problems.length ? 1 : 0)
