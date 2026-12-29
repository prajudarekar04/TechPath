// Runs after "vite build". Writes one HTML file for each page, so that every address exists on GitHub Pages, and a link shows
// its own title and text in search engines and messengers. The app then takes over in the browser.
import fs from 'node:fs'
import path from 'node:path'
import { base, origin } from './site.mjs'
import { parseContent } from './yaml.mjs'
import { zipFolder } from './zip.mjs'

const root = path.resolve(import.meta.dirname, '..'), dist = path.join(root, 'dist')
const read = (f) => parseContent(fs.readFileSync(path.join(root, 'content', f), 'utf8'))
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
const plain = (s) => String(s).replace(/[`*]/g, '').replace(/\s+/g, ' ').trim()
const p = (s) => `<p>${rich(s)}</p>`, h = (s) => `<h2>${rich(s)}</h2>`, ul = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`
const link = (to, text) => `<a href="${base}${to.slice(1)}">${rich(text)}</a>`
const code = (c) => (c ? `<pre>${esc(c.source)}${c.output ? `\n\n${esc(c.output)}` : ''}</pre>` : '')

const subjects = read('subjects.yaml'), categories = read('reference/_categories.yaml'), topics = subjects.flatMap((s) => s.topics)
const refs = categories.flatMap((c) => read(`reference/${c.id}.yaml`)), labs = read('labs.yaml')
const refLink = (id) => link(`/reference/${id}`, refs.find((r) => r.id === id).title), topicLink = (id) => link(`/topics/${id}`, topics.find((t) => t.id === id).title)

const pages = []
const add = (to, title, text, body = '') => pages.push({ to, title, text: plain(text), body })
add('/', '', 'A free, open-source place to learn technology: lessons, quick references, diagrams, practice and debugging exercises for students and developers.', h('Subjects') + ul(subjects.map((s) => link(`/subjects/${s.id}`, s.title))) + ul([link('/reference', 'Quick Reference')]))
add('/subjects', 'Learn', `${topics.length} lessons in ${subjects.length} subjects: ${subjects.map((s) => s.title).join(', ')}.`, ul(subjects.map((s) => link(`/subjects/${s.id}`, s.title))))
for (const s of subjects) {
  add(`/subjects/${s.id}`, s.title, s.purpose, p(s.why) + ul(s.topics.map((t) => `${topicLink(t.id)}: ${rich(t.summary)}`)))
  add(`/quizzes/${s.id}`, `${s.short} quiz`, `Test what you know about ${s.title}: basic and real-world questions with explanations.`)
  for (const t of s.topics) {
    const l = read(`topics/${s.id}/${t.id}.yaml`)
    add(`/topics/${t.id}`, t.title, t.summary, p(l.intro) + h('Why does it exist?') + p(l.why) + h('How it works') + [...l.how.steps, ...(l.how.deeper ?? [])].map((x) => `<h3>${rich(x.title)}</h3>${p(x.text)}`).join('')
      + h(l.example.title) + p(l.example.text) + code(l.example.code) + ul(l.example.explain.map(rich)) + h('Quick revision') + ul(l.revision.map(rich)) + h('Related') + ul(l.related.map((r) => topicLink(r.topic))))
  }
}
add('/reference', 'Quick Reference', 'Short explanations, syntax, commands and examples for programming, databases, networks and AI.', categories.map((c) => h(c.title) + ul(read(`reference/${c.id}.yaml`).map((r) => refLink(r.id)))).join(''))
for (const r of refs) add(`/reference/${r.id}`, `${r.title} (quick reference)`, r.summary, code(r.syntax) + (r.table ? `<table>${[r.table.head, ...r.table.rows].map((x) => `<tr>${x.map((c) => `<td>${rich(c)}</td>`).join('')}</tr>`).join('')}</table>` : '') + code(r.example) + (r.tip ? p(r.tip) : '') + ul([...r.lessons.map(topicLink), ...r.related.map(refLink)]))
for (const d of read('debug.yaml')) add(`/debug/${d.id}`, d.title, d.situation, ul(d.steps.map((s) => rich(s.title))))
// The other pages take their title and text from the list of areas, or from their own content.
const nav = fs.readFileSync(path.join(root, 'src/lib/nav.ts'), 'utf8')
// The Projects area can be switched off in nav.ts. Then its pages exist, but nothing leads to them.
const projects = !nav.includes('SHOW_PROJECTS: boolean = false')
for (const [, label, to, text] of nav.matchAll(/label: '([^']+)', to: '([^']+)',.*? text: '([^']+)'/g)) if (!pages.some((x) => x.to === to)) add(to, label, text)
for (const [, to, label, text] of nav.matchAll(/^\s+\['(\/[^'?]*)', '([^']+)', '([^']+)'\]/gm)) if (!pages.some((x) => x.to === to)) add(to, label, text)
for (const x of read('paths.yaml')) add(`/paths/${x.id}`, x.title, x.outcome, ul(x.topics.map(topicLink)))
add('/quizzes/mixed', 'Mixed quiz', 'Questions from all subjects.')
for (const m of read('mindmaps.yaml')) add(`/mindmaps/${m.id}`, `${m.title} mind map`, m.description)
for (const c of read('case-studies.yaml')) add(`/case-studies/${c.id}`, c.title, c.situation)
for (const w of read('walkthroughs.yaml')) add(`/labs/walkthroughs/${w.id}`, w.title, w.question)
for (const k of ['match', 'arrange']) for (const m of labs[k]) add(`/labs/${k}/${m.id}`, m.title, k === 'match' ? 'Match each term with its purpose.' : 'Put the steps into the right order.')
for (const x of read('problems.yaml')) add(`/fix/${x.id}`, x.title, x.means)
add('/project', 'SmartDesk', 'One application, built step by step in ten versions.')
for (const v of read('project.yaml').versions) add(`/project/${v.version}`, `SmartDesk ${v.version}: ${v.title}`, v.goal)

for (const d of read('debug.yaml')) { fs.mkdirSync(path.join(dist, 'samples'), { recursive: true }); fs.writeFileSync(path.join(dist, `samples/${d.folder}.zip`), zipFolder(path.join(root, 'samples', d.folder))) }

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const cut = (s) => (s.length <= 200 ? s : `${s.slice(0, 197).replace(/\s+\S*$/, '')}…`)
function write(file, { to, title, text, body }, more = '') {
  const name = title ? `${title} – TechUnfold` : 'TechUnfold – learn technology, look it up, build with it', url = `${origin}${base}${to.slice(1)}`
  const head = `<link rel="canonical" href="${url}" /><meta property="og:type" content="website" /><meta property="og:site_name" content="TechUnfold" /><meta property="og:title" content="${esc(plain(name))}" /><meta property="og:description" content="${esc(cut(text))}" /><meta property="og:url" content="${url}" />`
    + `<meta property="og:image" content="${origin}${base}preview.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="TechUnfold: understand technology, look it up, build with it" /><meta name="twitter:card" content="summary_large_image" />${more}`
  // Functions, because a "$" in the text of a page has a meaning in a replacement string.
  const out = html.replace(/<title>.*?<\/title>/, () => `<title>${esc(plain(name))}</title>\n    ${head}`).replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(cut(text)))
    .replace(/<noscript>.*?<\/noscript>/s, () => `<noscript><h1>${rich(title || 'TechUnfold')}</h1><p>${rich(text)}</p>${body}<p>The interactive parts need JavaScript. ${link('/', 'TechUnfold')}</p></noscript>`)
  fs.mkdirSync(path.dirname(path.join(dist, file)), { recursive: true }); fs.writeFileSync(path.join(dist, file), out)
}
for (const x of pages) {
  if (x.to === '/') { write('index.html', x); continue }
  write(`${x.to.slice(1)}.html`, x)
  // "/reference" is a page and also a folder. Then the folder needs the page too.
  if (pages.some((y) => y.to.startsWith(`${x.to}/`))) write(`${x.to.slice(1)}/index.html`, x)
}
write('404.html', { to: '/', title: 'Page not found', text: 'This page does not exist.', body: '' }, '<meta name="robots" content="noindex" />')
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((x) => projects || !x.to.startsWith('/project')).map((x) => `<url><loc>${origin}${base}${x.to.slice(1)}</loc></url>`).join('\n')}\n</urlset>\n`)
console.log(`✓ ${pages.length} pages with their own address, and sitemap.xml`)
