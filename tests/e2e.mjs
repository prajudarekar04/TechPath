// End-to-end test of the built site, served from /TechUnfold/ like on GitHub Pages.
// Run: npm run build && npm run test:e2e        Live site: BASE_URL=https://… npm run test:e2e
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { VERSIONS_FILE, parseContent as parse } from '../scripts/yaml.mjs'
const require = createRequire(import.meta.url)
let pw; try { pw = require('playwright') } catch { console.error('Install Playwright first: npm i -D playwright && npx playwright install chromium'); process.exit(1) }

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'dist')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' }
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  // Like GitHub Pages: "/reference" is the file reference.html, and an unknown address shows 404.html.
  const at = path.join(dist, p.replace(/^\/TechUnfold\//, '/')), found = [at, `${at}.html`, path.join(at, 'index.html')].find((x) => x.startsWith(dist) && fs.existsSync(x) && fs.statSync(x).isFile())
  if (!p.startsWith('/TechUnfold/')) { r.writeHead(404); return r.end() }
  const f = found ?? path.join(dist, '404.html')
  r.writeHead(found ? 200 : 404, { 'content-type': types[path.extname(f)] ?? 'text/plain' }); fs.createReadStream(f).pipe(r)
})
let base = process.env.BASE_URL
if (!base) { await new Promise((ok) => server.listen(0, ok)); base = `http://localhost:${server.address().port}/TechUnfold/` }
base = base.replace(/\/?$/, '/')

const subjects = parse(fs.readFileSync(path.join(root, 'content/subjects.yaml'), 'utf8'))
const topics = subjects.flatMap((s) => s.topics)
const maps = parse(fs.readFileSync(path.join(root, 'content/mindmaps.yaml'), 'utf8'))
const labs = parse(fs.readFileSync(path.join(root, 'content/labs.yaml'), 'utf8'))
const refFiles = fs.readdirSync(path.join(root, 'content/reference')).filter((f) => !f.startsWith('_'))
const categories = parse(fs.readFileSync(path.join(root, 'content/reference/_categories.yaml'), 'utf8'))
const refs = refFiles.flatMap((f) => parse(fs.readFileSync(path.join(root, 'content/reference', f), 'utf8')))
const finder = parse(fs.readFileSync(path.join(root, 'content/problems.yaml'), 'utf8'))
const cases = parse(fs.readFileSync(path.join(root, 'content/case-studies.yaml'), 'utf8'))
const evolution = fs.readdirSync(path.join(root, 'content/evolution')).filter((f) => f.endsWith('.yaml')).map((f) => parse(fs.readFileSync(path.join(root, 'content/evolution', f), 'utf8')))
const lessonOf = (t) => parse(fs.readFileSync(path.join(root, `content/topics/${t.subject}/${t.id}.yaml`), 'utf8'))
const lessons = subjects.flatMap((s) => s.topics.map((t) => lessonOf({ ...t, subject: s.id })))
const browser = await pw.chromium.launch()
const problems = []; let checks = 0
const ok = (c, m) => { checks++; if (!c) { problems.push(m); console.log('  ✗', m) } }
async function open(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts })
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().startsWith('Failed to load resource')) problems.push(`console ${m.type()} at ${page.url()}: ${m.text().slice(0, 200)}`) })
  page.on('pageerror', (e) => problems.push(`page error at ${page.url()}: ${e.message}`))
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('nonsense')) problems.push(`HTTP ${r.status()} ${r.url()}`) })
  page.go = async (h) => { // The first page is loaded from the server. After that the address changes as with a link, which is much faster.
    if (page.url().startsWith(base)) await page.evaluate((to) => { history.pushState(null, '', to); dispatchEvent(new PopStateEvent('popstate')) }, base + h.slice(1)); else await page.goto(base + h.slice(1)); await page.waitForFunction(() => document.querySelector('link[rel=canonical]')?.href.endsWith(location.pathname)); await page.locator('main h1').waitFor(); await page.getByText('Loading…').waitFor({ state: 'detached' }) }
  return page
}
const test = async (name, fn, opts) => {
  const page = await open(opts), t = Date.now()
  try { await fn(page) } catch (e) { problems.push(`${name}: ${e.message.split('\n').slice(0, 3).join(' ')}`) }
  console.log(`${name} (${Date.now() - t} ms)`); await page.context().close()
}
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
/** Lists visible texts whose contrast with their background is below WCAG AA, in both themes. */
const contrast = async (p, where) => {
  for (const colorScheme of ['light', 'dark']) {
    await p.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const low = await p.evaluate(() => {
      const rgb = (s) => (s.match(/[\d.]+/g) ?? []).map(Number), found = new Set()
      const lum = (c) => c.slice(0, 3).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0)
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walk.nextNode()) {
        const el = walk.currentNode.parentElement, text = walk.currentNode.data.trim()
        if (!text || el.closest('[aria-hidden="true"],:disabled,script,noscript,.sr-only') || !el.checkVisibility({ visibilityProperty: true })) continue
        let bg, faded = false
        for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (+s.opacity < 1) faded = true; const b = rgb(s.backgroundColor); if (!bg && (b.length === 3 || b[3] === 1)) bg = b }
        const shape = el.parentElement.tagName === 'g' && el.closest('.ba-svg, .figure') && el.parentElement.querySelector(':scope > rect, :scope > circle')
        if (shape) bg = rgb(getComputedStyle(shape).fill)
        if (faded || !bg) continue
        const st = getComputedStyle(el), svg = el.closest('svg'), size = parseFloat(st.fontSize), big = size >= 24 || (size >= 18.66 && +st.fontWeight >= 700)
        const a = lum(rgb(svg ? st.fill : st.color)), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
        if (ratio < (big ? 3 : 4.5)) found.add(`"${text.slice(0, 30)}" ${ratio.toFixed(1)}`)
      }
      return [...found].slice(0, 4)
    })
    ok(!low.length, `${where}, ${colorScheme}: low contrast ${low.join(', ')}`)
  }
}
const links = new Set()
const collect = async (p) => { for (const h of await p.locator('a[href]').evaluateAll((a) => a.map((x) => x.getAttribute('href')))) links.add(h) }

const routes = [...new Set(['/', '/subjects', ...subjects.map((s) => `/subjects/${s.id}`), '/paths', '/reference', ...categories.map((c) => `/reference?c=${c.id}`), '/visualize', '/architecture', '/mindmaps', '/mindmaps/connect', ...maps.map((m) => `/mindmaps/${m.id}`),
  '/terms', '/terms?s=databases', '/reference?view=versions', ...evolution.flatMap((t) => { const m = t.versions.filter((v) => !v.step), at = `/reference?c=${t.category}&view=versions&tech=${t.id}`; return [at, `/reference?c=${t.category}&view=versions`, `${at}&v=${m[0].id}`, `${at}&v=${m[0].id}&to=${m.at(-1).id}`] }),
  '/practice', '/labs/walkthroughs', ...labs.match.map((m) => `/labs/match/${m.id}`), ...labs.arrange.map((m) => `/labs/arrange/${m.id}`), '/labs/scenarios', '/labs/databases', '/labs/tasks', '/debug/ticket-hours', '/project', ...Array.from({ length: 10 }, (_, i) => `/project/${i + 1}`),
  '/fix', ...finder.map((x) => `/fix/${x.id}`), '/case-studies', ...cases.map((c) => `/case-studies/${c.id}`), '/quizzes', ...subjects.map((s) => `/quizzes/${s.id}`), '/quizzes/mixed', '/revision/cards', '/revision/flip', '/revision/mistakes'])]

const jobs = [
  ...[0, 1, 2].flatMap((k) => [['desktop', { viewport: { width: 1280, height: 900 } }], ['phone', { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true }]].map(([size, opts]) => [`pages on ${size}, part ${k + 1}`, async (p) => {
    for (const r of routes.filter((_, i) => i % 3 === k)) {
      await p.go(r); await p.waitForTimeout(120); await collect(p)
      ok((await overflow(p)) <= 0, `${r} scrolls sideways on ${size} by ${await overflow(p)}px`)
      ok(!(await p.getByText('This page does not exist').count()), `${r} not found`)
      if (size === 'desktop') await contrast(p, r)
    }
  }, opts])),
  ...[0, 1, 2].map((k) => [`every lesson, part ${k + 1}`, async (p) => {
    for (const t of topics.filter((_, i) => i % 3 === k)) {
      await p.go(`/topics/${t.id}`)
      ok((await p.locator('main h1').innerText()) === t.title, `${t.id}: wrong title`)
      await p.getByRole('button', { name: 'Open all sections' }).click()
      await p.locator('.react-flow__node').first().waitFor()
      await p.waitForTimeout(80)
      const n = await p.locator('.react-flow__node').count(), e = await p.locator('.react-flow__edge').count()
      ok(n >= 4 && e >= 3, `${t.id}: diagram has ${n} nodes, ${e} edges`)
      await contrast(p, t.id)
      ok((await overflow(p)) <= 0, `${t.id}: page scrolls sideways`)
      const cut = await p.locator('.node').evaluateAll((a) => a.filter((x) => x.scrollHeight > x.clientHeight + 2 || x.scrollWidth > x.clientWidth + 2).map((x) => x.innerText))
      ok(!cut.length, `${t.id}: diagram text cut: ${cut}`)
      const size = p.viewportSize()
      for (const w of [size.width, 390]) {
        await p.setViewportSize({ ...size, width: w }); await p.waitForTimeout(w === 390 ? 200 : 60)
        const bad = await p.evaluate(() => { // Lines must go around the boxes, and labels must stay inside of the frame.
          const frame = document.querySelector('.react-flow').getBoundingClientRect(), boxes = [...document.querySelectorAll('.react-flow__node')].map((e) => [e.innerText, e.getBoundingClientRect()]), out = []
          for (const path of document.querySelectorAll('.react-flow__edge-path')) for (let i = 1, m = path.getScreenCTM(), l = path.getTotalLength(); i < 40; i++) { const q = path.getPointAtLength((l * i) / 40).matrixTransform(m); for (const [name, r] of boxes) if (q.x > r.left + 4 && q.x < r.right - 4 && q.y > r.top + 4 && q.y < r.bottom - 4) out.push(`a line crosses "${name}"`) }
          for (const e of document.querySelectorAll('.react-flow__edge-text, .react-flow__node')) { const r = e.getBoundingClientRect(); if (r.left < frame.left || r.right > frame.right || r.top < frame.top || r.bottom > frame.bottom) out.push(`"${e.textContent}" is cut off`) }
          return [...new Set(out)] })
        ok(!bad.length, `${t.id} at ${w}px: ${bad}`)
      }
      await p.setViewportSize(size)
      const l = lessons.find((x) => x.id === t.id)
      ok((await p.locator('article section h2 button[aria-expanded]').count()) === 11 + !!l.analogy + !!l.change, `${t.id}: sections missing`)
      ok((await p.getByTestId('match').locator('dt').count()) === (l.analogy?.match.length ?? 0), `${t.id}: analogy pairs missing`)
      await collect(p)
    }
  }, k === 2 ? { viewport: { width: 375, height: 740 } } : {}]),
  ...[{}, { viewport: { width: 375, height: 740 } }].map((o, k) => [`every reference, ${k ? 'phone' : 'desktop'}`, async (p) => {
    for (const r of refs) {
      await p.go(`/reference/${r.id}`)
      ok((await p.locator('main h1').innerText()) === r.title.replace(/`/g, ''), `${r.id}: wrong title`)
      ok((await p.locator('main article').getByText('Common uses').count()) === 1, `${r.id}: uses missing`)
      ok((await p.locator('.ref-table tbody tr').count()) === (r.table?.rows.length ?? 0), `${r.id}: table rows missing`)
      ok((await overflow(p)) <= 0, `${r.id}: page scrolls sideways`)
      ok(!(await p.locator('main').evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll('pre').forEach((x) => x.remove()); return c.textContent })).includes('`'), `${r.id}: formatting mark visible`)
      await collect(p)
    }
  }, o]),
  ['lesson, quiz, session', async (p) => {
    await p.go('/topics/indexing')
    const intro = p.getByRole('button', { name: 'Simple introduction' })
    await intro.click(); ok((await intro.getAttribute('aria-expanded')) === 'false', 'section does not close')
    await p.getByRole('button', { name: /See it in a system/ }).click()
    await p.getByRole('button', { name: 'Query optimizer' }).click()
    ok(await p.getByText('Compares possible plans').isVisible(), 'diagram note missing')
    await p.getByRole('button', { name: /Knowledge check/ }).click()
    for (let i = 0; i < 2; i++) { await p.getByTestId('quiz').locator('button[data-correct]').click(); await p.getByTestId('quiz').getByRole('button', { name: /Next question|See my score/ }).click() }
    ok((await p.getByTestId('quiz-score').innerText()) === 'You scored 2 out of 2', 'basics is not the first level')
    await p.getByRole('button', { name: 'Real-world', exact: true }).click()
    for (let i = 0; i < 3; i++) {
      const q = p.getByTestId('quiz')
      if (i === 0) await q.locator('button:not([data-correct])').first().click(); else await q.locator('button[data-correct]').click()
      await q.getByRole('button', { name: /Next question|See my score/ }).click()
    }
    ok((await p.getByTestId('quiz-score').innerText()) === 'You scored 2 out of 3', 'quiz score wrong')
    ok(await p.getByRole('link', { name: 'SQL indexes' }).isVisible(), 'lesson does not link to its reference')
    await p.reload(); await p.locator('main h1').waitFor();
    await p.getByRole('button', { name: /Knowledge check/ }).waitFor()
    ok(await p.getByText('This session: Basics 2 of 2, Real-world 2 of 3').count() === 1, 'session result lost on reload')
    ok((await p.evaluate(() => Object.keys(localStorage).join())) === 'techpath:recent', 'something else is stored permanently')
    await p.go('/revision/mistakes'); await p.getByRole('button', { name: /Practise 1 question/ }).click()
    await p.getByTestId('quiz').locator('button[data-correct]').click(); await p.getByRole('button', { name: 'See my score' }).click()
    await p.getByRole('button', { name: 'Close quiz' }).click(); ok(await p.getByText('No open mistakes').isVisible(), 'mistake not cleared')
    const other = await p.context().newPage(); await other.goto(`${base}quizzes`); await other.locator('main h1').waitFor(); ok((await other.evaluate(() => sessionStorage.length)) === 0, 'results leak into a new tab')
    await p.go('/topics/redis?open=task'); ok(await p.getByRole('button', { name: /Practical task/ }).getAttribute('aria-expanded') === 'true', 'task link does not open the task')
  }],
  ['works without storage', async (p) => {
    await p.addInitScript(() => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new Error('blocked') } }) })
    await p.go('/'); await p.getByRole('button', { name: 'Theme' }).click(); await p.getByRole('radio', { name: 'Dark' }).check(); ok(await p.evaluate(() => getComputedStyle(document.documentElement).colorScheme) === 'dark', 'theme needs storage')
    await p.go('/quizzes/rag'); for (let i = 0; i < 10; i++) { await p.getByTestId('quiz').locator('button[data-correct]').click(); await p.getByRole('button', { name: /Next question|See my score/ }).click() }
    ok(await p.getByText('You scored 10 out of 10').isVisible(), 'quiz needs storage')
  }],
  ...[['light', 'Dark'], ['dark', 'Light']].map(([system, choice]) => [`theme: ${choice} on a ${system} system`, async (p) => {
    const look = (page = p) => page.evaluate(() => [document.body, document.querySelector('.react-flow [data-id^="t-"] .node')].map((e) => { if (!e) return ''; let x = e, c; do { c = getComputedStyle(x).backgroundColor; x = x.parentElement } while (x && c === 'rgba(0, 0, 0, 0)'); return c.match(/\d+/g).slice(0, 3).reduce((a, v) => a + +v, 0) > 382 ? 'light' : 'dark' }).join())
    const want = choice.toLowerCase(), pick = async (n) => { await p.getByRole('button', { name: 'Theme' }).click(); await p.getByRole('radio', { name: n }).check(); await p.keyboard.press('Escape'); await p.waitForTimeout(250) }
    await p.go('/mindmaps/databases'); ok(await look() === `${system},${system}`, `does not follow a ${system} system: ${await look()}`)
    const other = await p.context().newPage(); await other.goto(`${base}`); await other.locator('main h1').waitFor()
    await pick(choice); ok(await look() === `${want},${want}`, `${choice} not applied: ${await look()}`)
    await other.waitForTimeout(250); ok((await look(other)).startsWith(want), 'other tab does not follow')
    await p.reload(); await p.locator('.react-flow__node').first().waitFor(); ok(await look() === `${want},${want}`, `${choice} lost on reload`)
    await p.emulateMedia({ media: 'print' }); ok(await look() === 'light,light', 'print is not light'); await p.emulateMedia({ media: 'screen' })
    await pick('System'); ok(await look() === `${system},${system}` && (await p.evaluate(() => localStorage.length)) === 0, 'System does not restore the default')
    await p.getByRole('button', { name: 'Theme' }).focus(); await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.keyboard.press('ArrowDown'); ok(await p.getByRole('radio', { name: 'Light' }).isChecked(), 'keyboard cannot change the theme')
  }, { colorScheme: system }]),
  ...[['desktop', 1280], ['phone', 360]].map(([size, width]) => [`before and after, ${size}`, async (p) => {
    for (const l of [...lessons, ...refs].filter((x) => x.change)) {
      await p.go(l.quiz ? `/topics/${l.id}?open=change` : `/reference/${l.id}`)
      const views = p.locator('.ba > section'); await views.nth(1).waitFor()
      const [a, b] = await p.locator('.ba').evaluate((e) => [...e.querySelectorAll(':scope > section')].map((s) => s.getBoundingClientRect().toJSON()))
      ok(size === 'phone' ? b.y >= a.y + a.height : Math.abs(a.y - b.y) < 2 && b.x > a.x + a.width, `${l.id}: before and after are placed wrongly on ${size}`)
      ok((await overflow(p)) <= 0, `${l.id}: before and after scrolls sideways on ${size}`)
      ok(await p.locator('.ba').evaluate((e) => [...e.querySelectorAll('svg.ba-svg')].every((s) => { const box = s.viewBox.baseVal; return s.getAttribute('aria-label') && [...s.querySelectorAll('rect,circle,text')].every((x) => { const r = x.getBBox(); return r.x >= 0 && r.y >= 0 && r.x + r.width <= box.width + 1 && r.y + r.height <= box.height + 1 }) })), `${l.id}: a drawing is cut off or has no description`)
      const kind = ['tables', 'code', 'commits', 'boxes'].find((k) => l.change.after[k])
      if (kind === 'tables') ok(await p.locator('.ba tbody tr').count() === [...l.change.before.tables, ...l.change.after.tables].reduce((n, t) => n + t.rows.length, 0), `${l.id}: rows missing`)
      if (size === 'desktop') await contrast(p, l.id)
    }
    await p.go('/topics/branching-merging?open=change'); ok(/commit M after C2 and F1 \(new\)/.test(await p.locator('.ba-svg').nth(1).getAttribute('aria-label')), 'merge commit is not described')
    await p.go('/reference/sql-write'); ok(await p.locator('.ba-row-changed').count() === 2 && await p.locator('.ba-row-new, .ba-row-removed').count() === 0, 'changed row is not recognised')
  }, { viewport: { width, height: 800 } }]),
  ...[{}, { viewport: { width: 375, height: 740 } }].map((o, k) => [`find a term, ${k ? 'phone' : 'desktop'}`, async (p) => {
    const visible = (l) => l.evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 60 && b.bottom <= innerHeight + 200 && e.checkVisibility({ visibilityProperty: true }) })
    const here = p.locator('[data-found]'), count = p.getByTestId('find-count'), box = p.getByRole('searchbox', { name: 'Find in this lesson' })
    await p.go('/'); await p.keyboard.press('Control+k'); await p.getByRole('combobox').fill('HashMap'); await p.getByRole('option', { name: /^Collections and exception handling/ }).click()
    await here.waitFor(); await p.waitForTimeout(300); ok((await here.innerText()).includes('HashMap') && await visible(here), 'search does not open the place of HashMap')
    ok((await box.inputValue()).toLowerCase() === 'hashmap', 'word not in the box'); ok(/^\d+ of \d+$/.test(await count.innerText()), 'no number of places')
    ok(await p.evaluate(() => [...(CSS.highlights.get('find-all') ?? [])].length > 0), 'words not marked')
    const n = +(await count.innerText()).split(' of ')[1]; await p.getByRole('button', { name: 'Next place' }).click(); await p.waitForTimeout(300); ok(n > 1 && !(await count.innerText()).startsWith('0') && await visible(here), 'next place')
    ok(await p.getByRole('button', { name: 'Knowledge check' }).getAttribute('aria-expanded') === 'false', 'sections without the word must stay closed')
    await box.fill('putIfAbsent'); await p.waitForTimeout(200); ok((await here.innerText()).includes('putIfAbsent'), 'typing a new word'); ok(p.url().includes('find=putIfAbsent'), 'word not in the address')
    await box.fill('kubernetes'); await p.getByText('Not in this lesson').waitFor(); await box.press('Escape'); await count.waitFor({ state: 'detached' }); ok(!(await here.count()), 'marks stay after Escape')
    await p.getByRole('navigation', { name: 'In this lesson' }).getByRole('link', { name: 'Removing while looping' }).click(); await p.waitForTimeout(400); ok(await visible(p.locator('[data-place="deep.1"]')), 'contents link to a technical detail')
    await p.goto('about:blank'); await p.go('/topics/collections-exceptions?open=how.0&find=hashmap'); await here.waitFor(); ok(/^\d+ of/.test(await count.innerText()), 'a shared link does not find the word'); await p.waitForTimeout(300); ok(await visible(here), 'a shared link does not go to the place')
    await p.go('/terms'); await p.getByLabel('Filter the index').fill('hash map'); const row = p.locator('dl > div').filter({ has: p.locator('dt', { hasText: /^HashMap$/ }) }); await row.waitFor()
    ok(await row.getByRole('link', { name: 'Java HashMap', exact: true }).isVisible(), 'index: reference missing'); await row.getByRole('link', { name: 'Collections and exception handling' }).click(); await here.waitFor(); await p.waitForTimeout(300); ok(await visible(here), 'index does not open the place')
    await p.goBack(); ok((await p.getByLabel('Filter the index').inputValue()) === 'hash map', 'filter lost'); await p.getByLabel('Filter the index').fill(''); await p.getByRole('button', { name: 'Go to T', exact: true }).click(); await p.waitForTimeout(300); ok((await p.locator('#letter-T').boundingBox()).y < 200, 'letter link')
    // Every link of the index that opens a place must name one that exists.
    if (!k) { const places = new Set(); for (const h of await p.locator('dd a').evaluateAll((a) => a.map((x) => x.getAttribute('href')))) if (h.includes('open=')) places.add(h.replace('/TechUnfold', '').split('&find')[0]); for (const x of places) { const u = new URL(x, 'http://x/'), l = lessons.find((y) => u.pathname === `/topics/${y.id}`), [s, i] = u.searchParams.get('open').split('.'); ok(l && (s === 'how' ? i === 'db' ? l.database : l.how.steps[i] : s === 'deep' ? l.how.deeper?.[i] : s === 'change' ? l.change : ['intro', 'why', 'example', 'proscons', 'revision', 'diagram'].includes(s)), `index: bad place ${x}`) } }
    ok((await overflow(p)) <= 0, 'index scrolls sideways')
  }, o]),
  ['versions', async (p) => {
    const v = parse(fs.readFileSync(VERSIONS_FILE, 'utf8')), vb = subjects.find((s) => s.id === 'vbnet')
    for (const [to, wanted] of [['/subjects/vbnet', `Visual Basic ${v.vb}, .NET ${v.dotnet}`], ['/reference/vb-cli', `.NET ${v.dotnet}`], ['/topics/vbnet-framework', `.NET Framework ${v.framework}`], ...vb.topics.map((t) => [`/topics/${t.id}`, t.versions ?? vb.versions])]) {
      await p.go(to); ok(await p.locator('.written-for', { hasText: wanted }).waitFor({ timeout: 5000 }).then(() => true, () => false), `${to} does not say: ${wanted}`)
      if (to.startsWith('/topics')) { await p.getByRole('button', { name: 'Open all sections' }).click(); await p.getByRole('button', { name: 'Show technical details' }).click() }
      ok(!/\{\{[a-z_]+\}\}/.test(await p.locator('main').textContent()), `${to} shows an unfilled version name`)
    }
    await p.go('/topics/vbnet-syntax?open=example'); ok(await p.getByText('318.50').isVisible(), 'lesson does not show the output of its example')
    await p.go('/topics/core-java'); ok(await p.locator('.written-for').count() === 0, 'versions appear on an unrelated lesson')
  }],
  ...[['desktop', 1280], ['phone', 360]].map(([size, width]) => [`figures, ${size}`, async (p) => {
    for (const l of lessons.filter((x) => x.figure)) {
      await p.go(`/topics/${l.id}?open=how`); await p.locator('.figure svg').waitFor()
      const bad = await p.locator('.figure svg').evaluate((s) => {
        const texts = [...s.querySelectorAll('text')].map((x) => [x.textContent, x.getBBox()]), box = s.viewBox.baseVal, out = []
        texts.forEach(([t, r], i) => {
          if (r.x < 0 || r.y < 0 || r.x + r.width > box.width || r.y + r.height > box.height) out.push(`"${t}" is cut off`)
          texts.slice(i + 1).forEach(([u, q]) => { if (Math.min(r.x + r.width, q.x + q.width) - Math.max(r.x, q.x) > 1 && Math.min(r.y + r.height, q.y + q.height) - Math.max(r.y, q.y) > 5) out.push(`"${t}" covers "${u}"`) })
        })
        return out
      })
      ok(!bad.length, `figure ${l.figure.file}: ${bad.slice(0, 3).join(', ')}`); ok((await overflow(p)) <= 0, `${l.id}: figure scrolls sideways on ${size}`)
      if (size === 'desktop') await contrast(p, l.id)
    }
  }, { viewport: { width, height: 800 } }]),
  ...[1280, 1024, 375, 320].map((width) => [`GitHub links at ${width}px`, async (p) => {
    await p.go('/reference')
    const repo = 'https://github.com/prajudarekar04/TechUnfold', star = p.locator('footer').getByRole('link', { name: 'Star on GitHub' }), icon = p.locator('header').getByRole('link', { name: 'TechUnfold on GitHub' })
    ok(await star.isVisible(), 'star link missing'); ok(await icon.isVisible() === width >= 1024, 'GitHub icon in the header')
    for (const l of width >= 1024 ? [star, icon] : [star]) ok(await l.getAttribute('href') === repo && await l.getAttribute('target') === '_blank', 'GitHub link target')
    ok((await overflow(p)) <= 0, 'page scrolls sideways'); ok((await p.locator('header').boundingBox()).height <= 66, 'header wraps')
    await p.context().route('https://github.com/**', (r) => r.fulfill({ body: 'GitHub' }))
    const [tab] = await Promise.all([p.context().waitForEvent('page'), star.click()]); await tab.waitForURL(repo); ok(p.url().endsWith('/TechUnfold/reference'), 'TechUnfold was left')
  }, { viewport: { width, height: 800 } }]),
  ['old addresses', async (p) => { await p.go('/'); for (const [from, to] of [['/roadmap', '/paths'], ['/index', '/terms'], ['/progress', '/subjects'], ['/revision', '/revision/flip'], ['/revision/notes', '/revision/cards'], ['/labs', '/practice'], ['/mindmaps/ai-plm', '/mindmaps/ai-application']]) { await p.go(from); ok(p.url() === base + to.slice(1), `${from} leads to ${p.url()}`) }
    await p.go('/topics/function-calling'); ok(p.url() === `${base}topics/tool-calling`, 'merged lesson')
    // Links from before December 2026 have "#/" in them.
    for (const to of ['topics/redis?open=how', 'reference?c=git', 'nonsense']) { await p.goto('about:blank'); await p.goto(`${base}#/${to}`); await p.locator('main h1').waitFor(); ok(p.url() === base + to, `old link #/${to} leads to ${p.url()}`) }
    await p.goto(`${base}reference/`); await p.locator('main h1').waitFor(); ok(p.url() === `${base}reference`, 'address with / at the end')
    await p.goto(`${base}nonsense`, { waitUntil: 'load' }); ok(await p.getByText('This page does not exist').isVisible(), 'no 404 page') }],
  ...[{ width: 1280, height: 900 }, { width: 375, height: 600 }].map((viewport) => [`more ways to search at ${viewport.width}px`, async (p) => {
    await p.go('/'); const more = p.locator('main').getByRole('button', { name: 'More ways to search' }), menu = p.locator('#find-home')
    await more.click(); await menu.waitFor(); const box = await menu.boundingBox()
    ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height, 'menu of search is outside of the screen')
    const ways = await menu.getByRole('link').evaluateAll((a) => a.map((x) => x.getAttribute('href').replace('/TechUnfold', ''))); ok(ways.length === 6, `${ways.length} ways to search`)
    await p.keyboard.press('Escape'); ok(!(await menu.isVisible()), 'Escape does not close the menu')
    await more.click(); await menu.getByRole('link', { name: 'Index A–Z' }).click(); await p.getByLabel('Filter the index').waitFor(); ok(!(await menu.isVisible()), 'menu stays open')
    for (const to of ways) { // The window of the empty search offers the same list, on every page and on phones.
      await p.keyboard.press('Control+k'); const list = p.getByRole('dialog').getByRole('navigation', { name: 'More ways to search' }); await list.locator(`a[href="/TechUnfold${to}"]`).click()
      await p.waitForFunction((u) => location.pathname + location.search === `/TechUnfold${u}`, to); ok(!(await list.isVisible()), `${to}: search stays open`)
    }
    if (viewport.width > 1000) {
      // On a slow network, a menu that is opened while the next page still loads must stay open.
      await p.goto(`${base}terms`); await p.getByLabel('Filter the index').waitFor(); await p.route(/assets\/Subjects.*js/, async (r) => { await new Promise((f) => setTimeout(f, 1200)); await r.continue() }); await p.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'Learn' }).click()
      await p.locator('header').getByRole('button', { name: 'More ways to search' }).click(); await p.locator('#find-header').getByRole('link', { name: 'Compare versions' }).waitFor(); await p.getByRole('heading', { name: 'Subjects', level: 1 }).waitFor(); await p.waitForTimeout(200); ok(await p.locator('#find-header').isVisible(), 'menu closes when the page has loaded'); await p.locator('#find-header').getByRole('link', { name: 'Compare versions' }).click(); await p.waitForURL('**/reference?view=versions'); ok(p.url().endsWith('/reference?view=versions'), 'menu in the header') }
  }, { viewport }]),
  ['own address for every page', async () => {
    const titles = new Map(), all = (await (await fetch(`${base}sitemap.xml`)).text()).match(/<loc>[^<]+/g).map((x) => x.split('/TechUnfold')[1])
    for (const x of new Set([...routes, ...topics.map((t) => `/topics/${t.id}`), ...refs.map((x) => `/reference/${x.id}`)].map((x) => x.split('?')[0]))) ok(all.includes(x) !== x.startsWith('/project'), `${x} is missing in the sitemap, or should not be there`)
    await Promise.all(Array.from({ length: 8 }, async () => { for (let to; (to = all.pop());) {
      const res = await fetch(base + to.slice(1)), html = await res.text(), title = html.match(/<title>(.*?)<\/title>/)?.[1], meta = (n) => html.match(new RegExp(`(?:name|property|rel)="${n}" (?:content|href)="([^"]+)"`))?.[1]
      ok(res.status === 200, `${to}: HTTP ${res.status}`); ok(!titles.has(title), `${to} and ${titles.get(title)} have the same title`); titles.set(title, to)
      ok(meta('canonical')?.endsWith(`/TechUnfold${to}`) && meta('og:title') === title && meta('description')?.length > 15 && meta('og:image'), `${to}: link preview is incomplete`)
    } }))
    ok((await fetch(`${base}preview.png`)).status === 200, 'preview picture')
    const res = await fetch(`${base}topics/transactions`); ok((await res.text()).includes('Isolation levels'), 'text of a lesson without JavaScript')
  }],
  ['continue where you stopped', async (p) => {
    const nav = p.getByRole('navigation', { name: 'Continue' }); await p.go('/'); ok(!(await nav.count()), 'list without a visit')
    for (const id of ['redis', 'oop', 'big-o', 'redis', 'tokens']) await p.go(`/topics/${id}`)
    await p.goto(base); await nav.waitFor(); ok((await nav.getByRole('link').allInnerTexts()).join() === ['tokens', 'redis', 'big-o'].map((id) => topics.find((t) => t.id === id).title).join(), 'last lessons'); await nav.getByRole('button', { name: 'Clear list' }).click(); await nav.waitFor({ state: 'detached' }); ok((await p.evaluate(() => localStorage.length)) === 0, 'list is not deleted')
  }],
  ['quick reference', async (p) => {
    await p.go('/'); await p.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'Quick Reference' }).click(); await p.getByTestId('ref-count').waitFor()
    ok((await p.getByTestId('ref-count').innerText()) === `${refs.length} entries`, 'reference count')
    await p.getByRole('navigation', { name: 'Categories' }).getByRole('link', { name: 'Git and GitHub' }).click(); await p.getByRole('heading', { name: 'Git branches' }).or(p.getByRole('link', { name: 'Undo things in Git' })).first().waitFor(); ok((await p.getByTestId('ref-count').innerText()) === '7 entries', 'category filter')
    await p.reload(); await p.getByTestId('ref-count').waitFor(); ok((await p.getByTestId('ref-count').innerText()) === '7 entries', 'category lost on refresh')
    await p.getByLabel('Filter references').pressSequentially('undo'); ok(await p.getByRole('link', { name: 'Undo things in Git' }).isVisible(), 'filter misses git-undo')
    await p.getByLabel('Filter references').fill('pointer'); ok(await p.getByText('No entry in Git and GitHub').isVisible(), 'no empty state'); await p.getByRole('button', { name: 'Look in all categories' }).click(); await p.getByRole('link', { name: 'C pointers' }).click()
    await p.getByRole('link', { name: 'C and C++' }).first().click(); ok(p.url().endsWith('c=c-cpp'), 'breadcrumb'); await p.goBack()
    await p.getByRole('link', { name: 'Core Java revision' }).click(); await p.waitForURL(/topics\/core-java/)
  }],
  ['versions', async (p) => {
    const view = p.getByTestId('version-view'), item = (id) => view.locator(`[data-feature="${id}"]`)
    for (const t of evolution) {
      const main = t.versions.filter((v) => !v.step), name = (v) => v.name ?? `${t.title} ${v.id}`
      for (const v of t.versions) {
        await p.go(`/reference?c=${t.category}&view=versions&tech=${t.id}&v=${v.id}`); await view.getByRole('heading', { level: 2 }).waitFor()
        ok((await view.getByRole('heading', { level: 2 }).innerText()).startsWith(name(v)), `${t.id} ${v.id}: wrong version`)
        ok((await p.locator('.ver-row').count()) === main.length, `${t.id}: chart rows`)
        ok((await view.locator('[data-feature]').count()) === t.features.length, `${t.id} ${v.id}: every feature must be listed once`)
      }
      ok((await p.locator('.ver-latest').first().innerText()) === 'Newest', `${t.id}: newest version not marked`)
      for (const d of await view.locator('details').all()) await d.locator('summary').click()
      ok(!(await p.locator('main').evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll('pre').forEach((x) => x.remove()); return c.textContent })).includes('`'), `${t.id}: formatting mark visible`)
      await contrast(p, `versions of ${t.id}`); ok((await overflow(p)) <= 0, `versions of ${t.id}: page scrolls sideways`)
    }
    await p.go('/reference?c=java'); await p.getByRole('link', { name: 'Versions & Evolution' }).click(); await p.locator('.ver-row', { hasText: 'Java 8' }).click(); await view.getByRole('heading', { name: 'Not available in Java 8' }).waitFor()
    await item('var').locator('summary').click(); ok(await item('var').getByText('Write this in your version').isVisible(), 'no old way for var')
    await p.getByLabel('Compare with').selectOption('17'); await view.getByRole('heading', { name: 'Java 8 and Java 17' }).waitFor()
    ok(await item('records').isVisible() && !(await item('virtual-threads').count()), 'comparison 8 to 17'); ok(await view.getByRole('heading', { name: 'Works in Java 8, but not in Java 17' }).isVisible(), 'removed features missing')
    await p.reload(); await view.getByRole('heading', { name: 'Java 8 and Java 17' }).waitFor(); ok((await p.getByLabel('I work with').inputValue()) === '8', 'choice lost on refresh')
    await p.getByRole('button', { name: 'Swap' }).click(); await p.waitForTimeout(150); ok((await p.getByLabel('I work with').inputValue()) === '17' && await view.getByRole('heading', { name: 'Java 8 and Java 17' }).isVisible(), 'swap')
    await p.goBack(); await p.waitForTimeout(150); ok((await p.getByLabel('I work with').inputValue()) === '8', 'back button')
    await p.getByRole('link', { name: 'Spring Boot', exact: true }).click(); await p.getByRole('heading', { name: /^Spring Boot versions/ }).waitFor()
    await p.go('/topics/core-java'); await p.getByRole('link', { name: 'Java 8 to 27' }).click(); await p.getByRole('heading', { name: /^Java versions/ }).waitFor()
    await p.go('/reference?c=git&view=versions'); await p.getByTestId('ref-count').waitFor(); ok(!(await p.getByRole('link', { name: 'Versions & Evolution' }).count()), 'a category without versions has no tab')
    await p.keyboard.press('Control+k'); await p.getByRole('combobox').fill('java var'); await p.keyboard.press('Enter'); await item('var').waitFor(); ok((await item('var').getAttribute('open')) !== null, 'search does not open the feature')
  }],
  ['search and filters', async (p) => {
    await p.go('/'); await p.keyboard.press('Control+k'); await p.getByRole('combobox').fill('prompt injection'); await p.keyboard.press('Enter')
    await p.waitForURL(/prompt-injection/); ok(true, '')
    for (const [q, want] of [['REST API', ['HTTP methods', 'HTTP status codes', 'JSON', 'Authentication', 'API testing checklist', 'REST API conventions']], ['undo commit', ['Undo things in Git']], ['big-o', ['Big-O notation']], ['c++', ['C++ standard containers']], ['banking', ['A customer is charged twice']]]) {
      await p.keyboard.press('Control+k'); await p.getByRole('combobox').fill(q); const got = await p.getByRole('option').allInnerTexts(); for (const w of want) ok(got.some((x) => x.includes(w)), `search ${q}: ${w} missing`); await p.keyboard.press('Escape') }
    await p.keyboard.press('Control+k'); await p.getByRole('combobox').fill('sql'); await p.getByRole('group', { name: 'Search in' }).getByRole('button', { name: 'Practice' }).click(); ok(!(await p.getByRole('option').allInnerTexts()).some((x) => /Reference|Lesson/.test(x)), 'area filter in search'); await p.keyboard.press('Escape')
    await p.go('/'); await p.getByRole('button', { name: 'SQL join' }).click(); await p.getByRole('option', { name: /SQL joins/ }).waitFor(); ok((await p.getByRole('combobox').inputValue()) === 'SQL join' && await p.getByRole('option', { name: /SQL joins/ }).isVisible(), 'homepage example search'); await p.keyboard.press('Escape')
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
    await p.go('/mindmaps/ai-application'); await p.getByTestId('mindmap').locator('.react-flow__node').first().waitFor()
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
    ok(await p.getByText(`Solved in this session: ${labs.scenarios.length}`).isVisible(), 'scenario count')
    for (const w of ['create-ticket', 'where-data-lives', 'explain-error', 'rag-flow', 'investigate-ticket', 'blocked-access', 'desktop-load']) { await p.go(`/labs/walkthroughs/${w}`); const n = p.getByRole('button', { name: 'Next step' }); while (await n.count()) await n.click(); ok(await p.getByText('Remember:').isVisible(), `${w}: no ending`) }
    await p.go('/labs/databases'); await p.getByLabel('I need to store').selectOption('files'); ok((await p.getByText('Good fit').count()) === 1, 'database chooser')
    await p.go('/labs/tasks'); await p.getByLabel('Subject').selectOption('rag'); ok((await p.locator('main ul > li').count()) === 17, 'exercise list')
  }],
  ['project, case studies, cards', async (p) => {
    await p.go('/project'); const files = await p.locator('a[download]').evaluateAll((a) => a.map((x) => x.href)); ok(files.length === 6, 'sample files'); for (const f of files) ok(await p.evaluate(async (u) => (await fetch(u)).ok, f), `missing ${f}`)
    for (const c of cases) { await p.go(`/case-studies/${c.id}`); while (await p.getByRole('button', { name: /^Show the reasoning/ }).count()) await p.getByRole('button', { name: /^Show the reasoning/ }).first().click(); ok(await p.getByText(c.result.slice(0, 40)).isVisible(), `${c.id}: no result`) }
    await p.go('/revision/flip'); await p.getByRole('button', { name: 'Turn card', exact: true }).click(); await p.getByRole('button', { name: 'I knew it' }).click(); ok(await p.getByText(`2 of ${topics.length}`).isVisible(), 'flip card does not advance')
    await p.go('/quizzes/rag'); for (let i = 0; i < 10; i++) { await p.getByTestId('quiz').locator('button[data-correct]').click(); await p.getByRole('button', { name: /Next question|See my score/ }).click() }
    ok(await p.getByText('You scored 10 out of 10').isVisible(), 'subject quiz score'); await p.getByRole('button', { name: 'New questions' }).click(); ok(await p.getByText('Question 1 of 10').isVisible(), 'new quiz'); await p.go('/quizzes'); ok(await p.getByText('This session: 10 of 10').isVisible(), 'session score missing')
    await p.getByRole('button', { name: 'Real-world', exact: true }).click(); await p.getByRole('button', { name: 'Real-world', exact: true, pressed: true }).waitFor(); ok(await p.getByText('This session: 10 of 10').count() === 0, 'levels share a score')
    await p.getByRole('link', { name: 'Start quiz: VB.NET Development' }).click(); const asked = (await p.getByTestId('quiz').locator('h3').innerText()), clean = (t) => t.replace(/[`*]/g, '').replace(/\s+/g, ' ')
    ok(lessons.some((l) => l.quiz.some((q) => clean(q.q) === clean(asked))) && p.url().includes('level=real'), 'real-world quiz asks another question'); await p.getByRole('button', { name: 'Basics' }).click(); await p.getByRole('button', { name: 'Basics', pressed: true }).waitFor(); ok(p.url().includes('level=basics'), 'level is not in the address')
    const easy = clean(await p.getByTestId('quiz').locator('h3').innerText()); ok(lessons.some((l) => l.basics.some((q) => clean(q.q) === easy)), 'basics quiz asks another question')
    for (const [to, tabs] of [['/reference/vb-control', 0], ['/topics/indexing', 0], ['/subjects/rag', 0], ['/quizzes/rag', 0], ['/mindmaps/rag', 0], ['/case-studies/' + cases[0].id, 0], ['/fix/deadlock', 0], ['/fix', 0], ['/reference', 0], ['/reference?c=vbnet', 0], ['/terms', 0], ['/quizzes', 1], ['/mindmaps/connect', 1], ['/debug/ticket-hours', 1], ['/labs/match', 1]]) { await p.go(to); ok(await p.getByRole('navigation', { name: / pages$/ }).count() === tabs, `${to}: tabs are ${tabs ? 'missing' : 'shown'}`); if (!tabs && to.split('/').length > 2) ok(await p.locator('main a[href^="/TechUnfold/"]').first().isVisible(), `${to} has no way back`) }
  }],
  ['homepage choices, hidden projects, tested examples', async (p) => {
    await p.go('/'); const starts = p.getByRole('list', { name: 'What do you want to do?' })
    for (const [n, to] of [['Learn something', '/subjects'], ['Learning paths', '/paths'], ['Get a quick answer', '/reference'], ['Find a VB.NET error', '/fix'], ['Practise or solve a problem', '/practice'], ['Find the mistake', '/debug/ticket-hours']]) { await starts.getByRole('link', { name: n, exact: true }).click(); await p.waitForURL(`**/TechUnfold${to}`); await p.getByRole('heading', { level: 1, name: 'Understand technology' }).waitFor({ state: 'detached' }); ok(await p.locator('main h1').waitFor().then(() => true, () => false), `homepage: ${n}`); await p.go('/') }
    await starts.locator('article').first().click({ position: { x: 200, y: 70 } }); await p.waitForURL('**/subjects'); ok(true, 'the whole card is a link')
    ok(await p.getByRole('navigation').getByRole('link', { name: 'Projects' }).count() === 0, 'Projects is in the menu'); await p.go('/projects'); await p.waitForURL('**/practice'); ok(true, '/projects leads to Practice')
    const map = await p.evaluate(async () => (await fetch('/TechUnfold/sitemap.xml')).text()); ok(!map.includes('/project') && map.includes('/debug/ticket-hours'), 'sitemap')
    await p.go('/topics/token-cost-monitoring?open=example'); ok(await p.getByText('Tested with MySQL 8.4 and PostgreSQL 17.').isVisible(), 'no test note'); await p.go('/topics/llm-apis?open=example'); ok(await p.getByText('Compiled with Java 21, not run.').isVisible(), 'compiled note'); await p.go('/topics/prompt-engineering?open=example'); ok(await p.locator('.tested').count() === 0, 'test note without a test')
  }],
  ['debugging exercise', async (p) => {
    await p.go('/topics/vbnet-unknown-code?open=task'); await p.getByRole('link', { name: 'The hours of a closed ticket are wrong' }).click(); const box = p.getByLabel('Search in all code files'), code = p.locator('#program-code')
    for (const [q, n] of [['close ticket', 0], ['ose ticket', 1], ['round', 0], ['trg_ticket_hours', 0]]) { await box.fill(q); ok(await p.getByRole('list', { name: 'Lines found' }).locator('li').count() === n, `search in the program: ${q}`) }
    await box.fill('For i ='); await p.getByRole('button', { name: /TicketService.vb, line/ }).click(); ok(await code.locator('.font-semibold').innerText().then((t) => t.includes('For i = 1 To')), 'the line is not marked')
    await p.getByRole('group', { name: 'Files' }).getByRole('button', { name: 'Database' }).click(); ok((await code.innerText()).includes('CREATE TRIGGER trg_ticket_hours'), 'database tab')
    ok(await p.getByRole('heading', { level: 3 }).count() === 1 && await p.getByText('trg_ticket_hours` runs').count() === 0, 'the solution is visible at the start')
    for (let i = 0; i < 7; i++) { await p.getByRole('button', { name: 'Show a hint' }).click(); ok(await p.getByText('Hint: ').count() === i + 1, `hint ${i + 1}`); await p.getByRole('button', { name: 'Show the answer' }).click() }
    ok(await p.getByText('All steps are done.').isVisible() && await p.getByRole('heading', { name: 'What you did' }).isVisible(), 'no ending')
    const zip = await p.getByRole('link', { name: 'Download the project' }).evaluate((a) => a.href); ok(await p.evaluate(async (u) => { const b = new Uint8Array(await (await fetch(u)).arrayBuffer()); return b[0] === 80 && b[1] === 75 && b.length > 3000 }, zip), 'project file is missing')
  }],
  ['problem finder', async (p) => {
    await p.go('/subjects/vbnet'); await p.getByRole('link', { name: 'I have an error or a strange behaviour' }).click(); await p.getByRole('heading', { level: 1, name: 'VB.NET problem finder' }).waitFor()
    const box = p.getByLabel('Paste an error message'), found = p.getByTestId('found').locator('a'), status = p.getByRole('status').filter({ hasText: /./ })
    const samples = [
      ['System.NullReferenceException: Object reference not set to an instance of an object.\n   at Orders.MainForm.Save_Click(Object sender, EventArgs e) in C:\\src\\MainForm.vb:line 88', 'null-reference'],
      ["Could not load file or assembly 'Newtonsoft.Json, Version=6.0.0.0' or one of its dependencies. (Exception from HRESULT: 0x80131040)", 'assembly-mismatch'],
      ['An attempt was made to load a program with an incorrect format. (Exception from HRESULT: 0x8007000B)', 'wrong-bitness'], ['Execution Timeout Expired.  The timeout period elapsed prior to completion of the operation', 'slow-query'],
      ['Timeout expired.  The timeout period elapsed prior to obtaining a connection from the pool.', 'pool-timeout'], ["Conversion from type 'DBNull' to type 'String' is not valid.", 'dbnull'], ['Conversion from string "25/12/2026" to type \'Date\' is not valid.', 'conversion-failed'],
      ["Cross-thread operation not valid: Control 'Grid' accessed from a thread other than the thread it was created on.", 'cross-thread'], ['Transaction (Process ID 71) was deadlocked on lock resources with another process', 'deadlock'],
      ['screen hangs when loading data', 'frozen-window'], ['user changes get overwritten', 'concurrency'], ['excel not installed', 'com-not-registered'],
    ]
    for (const [text, id] of samples) { await box.fill(text); ok(await found.first().waitFor().then(() => p.waitForFunction((i) => document.querySelector('[data-testid=found] a')?.getAttribute('href') === `/TechUnfold/fix/${i}`, id, { timeout: 3000 })).then(() => true, () => false), `problem finder: "${text.slice(0, 40)}" does not lead to ${id}`) }
    await box.fill('xyzzy'); await p.getByText('No match.').waitFor(); ok(await found.count() === 0, 'problem finder shows something for nonsense'); ok(await status.count() === 1, 'no status text')
    await box.fill('was deadlocked'); await found.first().click(); await p.getByRole('heading', { name: 'The repair that makes it worse' }).waitFor(); ok(!p.url().includes('was'), 'pasted text is in the address')
    await p.getByRole('link', { name: 'VB.NET problem finder' }).first().click(); ok(await box.inputValue() === 'was deadlocked', 'text is lost on the way back'); ok(await p.evaluate(() => !JSON.stringify({ ...localStorage, ...sessionStorage }).includes('deadlocked')), 'pasted text is stored')
    const file = await p.getByRole('link', { name: 'Download the health check' }).evaluate((a) => a.href); ok(await p.evaluate(async (u) => (await (await fetch(u)).text()).includes('VB.NET HEALTH CHECK'), file), 'health check is missing')
    await p.go('/topics/vbnet-unknown-code?open=how'); ok(await p.getByRole('link', { name: 'health check script' }).evaluate((a) => a.href) === file, 'wrong script link in the lesson')
    await p.go('/fix/unknown'); ok(await p.getByText('This page does not exist').isVisible(), 'unknown problem')
  }],
  ['phone menu', async (p) => {
    await p.go('/'); await p.getByRole('button', { name: 'Open menu' }).click()
    for (const n of ['Learn', 'Quick Reference', 'Visualize', 'Practice']) { await p.getByRole('navigation', { name: 'Main menu' }).getByRole('link', { name: n, exact: true }).click(); await p.locator('main h1').waitFor(); ok(!(await p.getByRole('dialog', { name: 'Menu' }).isVisible()), `menu stays open: ${n}`); await p.getByRole('button', { name: 'Open menu' }).click() }
  }, { viewport: { width: 375, height: 740 } }],
]
// ONLY="quiz" runs only the parts with this text in their name.
if (process.env.ONLY) jobs.splice(0, jobs.length, ...jobs.filter(([name]) => name.includes(process.env.ONLY)))
await Promise.all(Array.from({ length: Math.min(6, os.availableParallelism()) }).map(async () => { while (jobs.length) await test(...jobs.shift()) }))

// Every internal link found anywhere must point to a real page.
const known = new Set([...routes, ...evolution.flatMap((t) => t.features.map((f) => `/reference?c=${t.category}&view=versions&tech=${t.id}&v=${f.until ?? f.since}&f=${f.id}`)), ...topics.map((t) => `/topics/${t.id}`), '/labs', '/labs/match', '/labs/arrange', ...refs.map((r) => `/reference/${r.id}`)])
for (const h of links) if (h.startsWith('/')) { const r = h.replace(/^\/TechUnfold(?=\/)/, '').replace(/\?(open=[\w.]+(&find=.+)?|level=(basics|real))$/, '').replace(/^\/samples\/.*/, (f) => (fs.existsSync(path.join(root, 'dist', f)) ? '/' : f)); ok(known.has(r) || /^\/labs\/walkthroughs\/[\w-]+$/.test(r), `broken link ${h}`) }
await browser.close(); server.close()
console.log(`\n${checks} checks, ${links.size} different links, ${problems.length} problems`)
for (const p of [...new Set(problems)].slice(0, 40)) console.log(' -', p)
process.exit(problems.length ? 1 : 0)
