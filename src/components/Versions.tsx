import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeftRight, ExternalLink } from 'lucide-react'
import { topicById } from '../lib/content'
import { ended, latest, latestLts, month, now, technologies, technologiesOf, useEvolution, versionName, versionsHref, years, type Brief, type Evolution, type Feature, type Version } from '../lib/evolution'
import { categories, categoryById } from '../lib/reference'
import BeforeAfter from './BeforeAfter'
import { Code, Loading, Rich, TopicLink } from './ui'

/** The tab "Versions & Evolution" of a Quick Reference category. Without a category it lists all technologies that have versions. */
export default function Versions({ category }: { category?: string }) {
  const [params] = useSearchParams()
  if (!category) return <All />
  const list = technologiesOf(category), tech = list.find((t) => t.id === params.get('tech')) ?? list[0]
  if (!tech) return <p className="card p-6 text-muted">There is no version overview for this category. <Link className="link" to="/reference?view=versions">See all technologies with versions</Link></p>
  return (
    <div className={`s-${categoryById(category).subject}`}>
      {list.length > 1 && (
        <nav aria-label="Technology" className="mb-5 flex flex-wrap gap-2">
          {list.map((t) => <Link key={t.id} to={versionsHref(t)} aria-current={t === tech ? 'true' : undefined} className={`btn ${t === tech ? 'btn-primary' : ''}`}>{t.title}</Link>)}
        </nav>
      )}
      <Technology key={tech.id} id={tech.id} />
    </div>
  )
}

function All() {
  const groups = categories.map((c) => ({ c, list: technologiesOf(c.id) })).filter((g) => g.list.length)
  const line = (t: Brief) => { const l = latest(t), lts = latestLts(t); return `Newest: ${versionName(t, l)} (${l.released.slice(0, 4)})${lts && lts !== l ? `. Newest LTS: ${versionName(t, lts)}` : ''}` }
  return (
    <>
      <p className="prose-tp mb-5">Which version do you work with? See what it supports, what came later and what to check before an upgrade.</p>
      <div className="space-y-7">
        {groups.map(({ c, list }) => (
          <section key={c.id} className={`s-${c.subject}`} aria-labelledby={`ver-${c.id}`}>
            <h2 id={`ver-${c.id}`} className="mb-2 text-xl font-bold">{c.title}</h2>
            <ul className="card divide-y divide-line px-5">{list.map((t) => <li key={t.id} className="py-3"><Link to={versionsHref(t)} className="font-semibold text-[var(--strong)] hover:underline">{t.title}</Link> <span className="text-sm text-muted">{t.kind}</span><p className="text-[0.95rem] text-muted">{line(t)}</p></li>)}</ul>
          </section>
        ))}
      </div>
    </>
  )
}

const H = ({ children }: { children: ReactNode }) => <h3 className="mb-2 text-xl font-bold">{children}</h3>
const List = ({ items }: { items: string[] }) => <ul className="prose-tp list-disc space-y-1.5 pl-5">{items.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul>

function Technology({ id }: { id: string }) {
  const { data: t, error } = useEvolution(id), [params, setParams] = useSearchParams()
  if (!t) return <Loading error={error} />
  const main = t.versions.filter((v) => !v.step), find = (v: string | null) => t.versions.find((x) => x.id === v)
  const a = find(params.get('v')) ?? latestLts(t) ?? latest(t), other = find(params.get('to')), b = other === a ? undefined : other
  const choose = (v: string, to?: string) => { const next = new URLSearchParams(params); next.set('tech', t.id); next.set('v', v); next.delete('f'); if (to) next.set('to', to); else next.delete('to'); setParams(next, { preventScrollReset: true }) }
  const options = (skip?: Version) => <>
    <optgroup label="Main versions">{main.filter((v) => v !== skip).map((v) => <option key={v.id} value={v.id}>{versionName(t, v)} ({v.released.slice(0, 4)})</option>)}</optgroup>
    {t.versions.some((v) => v.step) && <optgroup label="Versions in between">{t.versions.filter((v) => v.step && v !== skip).map((v) => <option key={v.id} value={v.id}>{versionName(t, v)} ({v.released.slice(0, 4)})</option>)}</optgroup>}
  </>
  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold">{t.title} versions <span className="chip ml-1 align-middle">{t.kind}</span></h2>
        <p className="prose-tp mt-2"><Rich>{t.what}</Rich></p>
        {t.ltsNote && <p className="prose-tp mt-1.5 text-[0.95rem] text-muted"><Rich>{t.ltsNote}</Rich></p>}
      </section>
      <Chart t={t} main={main} chosen={[a, b]} choose={(v) => choose(v)} />
      <section className="card flex flex-wrap items-end gap-x-4 gap-y-3 p-4" aria-label="Choose versions">
        <label className="min-w-0 flex-1 basis-48"><span className="mb-1 block text-sm font-bold">I work with</span><select className="field w-full" value={a.id} onChange={(e) => choose(e.target.value, b?.id === e.target.value ? undefined : b?.id)}>{options()}</select></label>
        <label className="min-w-0 flex-1 basis-48"><span className="mb-1 block text-sm font-bold">Compare with</span><select className="field w-full" value={b?.id ?? ''} onChange={(e) => choose(a.id, e.target.value)}><option value="">No comparison</option>{options(a)}</select></label>
        {b && <button type="button" className="btn" onClick={() => choose(b.id, a.id)}><ArrowLeftRight size={16} aria-hidden />Swap</button>}
      </section>
      <div data-testid="version-view">{b ? <Compare t={t} from={t.versions.indexOf(a) < t.versions.indexOf(b) ? a : b} to={t.versions.indexOf(a) < t.versions.indexOf(b) ? b : a} /> : <One key={a.id} t={t} v={a} open={params.get('f')} compare={(to) => choose(a.id, to)} />}</div>
      <footer className="border-t border-line pt-4 text-[0.95rem]">
        <h3 className="font-bold">Official sources</h3>
        <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1">{t.sources.map(([label, url]) => <li key={url}><Out href={url}>{label}</Out></li>)}</ul>
        <p className="mt-2 text-muted">Dates and facts were last checked in {t.checked}.{t.lessons.length > 0 && ' The lessons below explain the basics.'}</p>
        {t.lessons.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{t.lessons.map((x) => <TopicLink key={x} topic={topicById(x)!} />)}</div>}
      </footer>
    </div>
  )
}
const Out = ({ href, children }: { href: string; children: ReactNode }) => <a className="link inline-flex items-center gap-1" href={href} target="_blank" rel="noopener">{children}<ExternalLink size={14} aria-hidden /><span className="sr-only">(opens in a new tab)</span></a>

const status = (v: Version) => (v.end ? `${ended(v) ? 'ended' : 'until'} ${month(v.end)}` : v.endText ?? '')
const Chips = ({ t, v }: { t: Evolution; v: Version }) => <>{v.lts && <span className="chip">LTS</span>}{v === latest(t) && <span className="chip ver-latest">Newest</span>}</>

/** One row for each main version: a bar from its release to the end of its support, or a dot when it has no support date. */
function Chart({ t, main, chosen, choose }: { t: Evolution; main: Version[]; chosen: (Version | undefined)[]; choose: (id: string) => void }) {
  const from = Math.floor(years(main[0].released)), to = Math.ceil(Math.max(now() + 0.5, ...main.map((v) => (v.end ? years(v.end, true) : years(v.released) + 1))))
  const x = (n: number) => `${((n - from) / (to - from)) * 100}%`, every = Math.ceil((to - from) / 6), dated = main.some((v) => v.end)
  const ticks = Array.from({ length: Math.floor((to - from) / every) + 1 }, (_, i) => from + i * every).filter((y) => (to - y) / (to - from) > 0.06)
  return (
    <section aria-labelledby="ver-chart">
      <H><span id="ver-chart">All main versions</span></H>
      <p className="mb-3 text-[0.95rem] text-muted">{dated ? <><span className="ver-key" /> {t.support} the end of the bar. <span className="ver-key ver-ended" /> Support has ended. </> : <><span className="ver-dot-key" /> Month of the release. </>}The dashed line is today. Choose a version to see its details.</p>
      <div className="ver-chart card">
        <ul>
          {main.map((v) => (
            <li key={v.id}>
              <button type="button" className="ver-row" aria-pressed={chosen.includes(v)} onClick={() => choose(v.id)}>
                <span className="ver-name"><strong>{versionName(t, v)}</strong> <Chips t={t} v={v} /></span>
                <span className="ver-dates">{v.releasedText ?? month(v.released)}{v.end && <span className="text-muted">, {ended(v) ? 'support ended' : 'supported until'} {month(v.end)}</span>}</span>
                <span className="ver-track" aria-hidden>
                  <span className="ver-now" style={{ left: x(now()) }} />
                  {v.end ? <span className={`ver-bar ${ended(v) ? 'ver-ended' : ''}`} style={{ left: x(years(v.released)), right: `calc(100% - ${x(years(v.end, true))})` }} /> : <span className="ver-dot" style={{ left: x(years(v.released)) }} />}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="ver-axis" aria-hidden><span className="ver-track">{ticks.map((y) => <span key={y} className="ver-tick" style={{ left: x(y) }}>{y}</span>)}</span></div>
      </div>
    </section>
  )
}

/** Which version a feature came with or left with, in the words of its own product when they differ, such as "C# 12". */
const nameOf = (t: Evolution, id: string, text?: string) => { const v = t.versions.find((x) => x.id === id)!; return `${versionName(t, v)}${text ? `, ${/^[\d.]+$/.test(text) ? `exactly ${text}` : text}` : ''}` }

function Checked({ t, f }: { t: Evolution; f: Feature }) {
  const r = f.tested
  if (!r) return null
  const [before, at] = r.on.map((x) => { const v = t.versions.find((y) => y.id === x); return x && (v ? versionName(t, v) : `${t.title} ${x}`) }) as [string | null, string]
  const parts: ReactNode[] = []
  if (f.until) {
    if (r.prints) parts.push(<>{before} prints <code className="code-inline">{r.prints[0]}</code>, {at} prints <code className="code-inline">{r.prints[1]}</code>.</>)
    else parts.push(<>The old code works in {before}. {at} answers:</>)
  } else {
    parts.push(<>The new code works in {at}.{before && r['new-before'] === false ? (r.message ? ` ${before} answers:` : ` ${before} does not compile it.`) : f.preview && before ? ` It runs in ${before} too, as a preview.` : ''}</>)
    if (r['old-at']) parts.unshift(<>The old code still works in {at}. </>)
  }
  return (
    <div className="mt-3 text-[0.95rem]">
      <p><strong>{t.id === 'vbnet' ? 'Tested with the compiler: ' : 'Tested: '}</strong>{parts.map((p, i) => <span key={i}>{p}</span>)}</p>
      {r.message && !r.prints && <pre className="code-block mt-1.5 !py-2.5" tabIndex={0}><code>{r.message}</code></pre>}
    </div>
  )
}

/** A feature that opens on a click. `mode` says what the reader needs: how to use it, what to write instead, or the change. */
function Item({ t, f, mode, open }: { t: Evolution; f: Feature; mode: 'use' | 'missing' | 'change' | 'gone'; open?: boolean }) {
  const c = f.code, both = c?.old && c.new
  return (
    <details className="ver-item" open={open} data-feature={f.id}>
      <summary><span className="font-semibold"><Rich>{f.title}</Rich></span> <span className="text-sm text-muted">{f.until && mode !== 'missing' ? `removed in ${nameOf(t, f.until, f.untilText)}` : `since ${nameOf(t, f.since, f.sinceText)}`}</span></summary>
      <div className="pb-5">
        <p className="prose-tp"><Rich>{f.text}</Rich></p>
        {c && (mode === 'missing' ? <>{c.old && <><h4 className="mt-3 font-bold">Write this in your version</h4><Code lang={c.lang} source={c.old} /></>}{c.new && <><h4 className="mt-3 font-bold">Does not work yet</h4><Code lang={c.lang} source={c.new} /></>}</>
          : both ? <div className="mt-3"><BeforeAfter change={{ title: '', before: { code: c.old }, after: { code: c.new }, action: nameOf(t, f.until ?? f.since, f.until ? f.untilText : f.sinceText) }} /></div>
            : <Code lang={c.lang} source={(c.new ?? c.old)!} />)}
        <Checked t={t} f={f} />
      </div>
    </details>
  )
}
const Items = ({ children }: { children: ReactNode }) => <div className="card divide-y divide-line px-5">{children}</div>

function Upgrade({ t, steps }: { t: Evolution; steps: Version[] }) {
  return <ol className="space-y-4">{steps.map((v) => <li key={v.id} className="card p-5"><h4 className="font-bold">To {versionName(t, v)}</h4><div className="mt-1.5"><List items={v.upgrade!} /></div></li>)}</ol>
}

function One({ t, v, open, compare }: { t: Evolution; v: Version; open: string | null; compare: (to: string) => void }) {
  const at = (id?: string) => t.versions.findIndex((x) => x.id === id), i = at(v.id)
  const has = t.features.filter((f) => at(f.since) <= i && (!f.until || at(f.until) > i)).reverse(), missing = t.features.filter((f) => at(f.since) > i), gone = t.features.filter((f) => f.until && at(f.until) <= i)
  const later = t.versions.slice(i + 1).filter((x) => x.upgrade), next = later.find((x) => x.lts) ?? later[0], name = versionName(t, v)
  const near = v.about ? undefined : [...t.versions.slice(0, i)].reverse().find((x) => x.about)
  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold">{name} <Chips t={t} v={v} /></h2>
        <p className="prose-tp mt-2">{v.about ? <Rich>{v.about}</Rich> : <>A version in between. It is listed because features arrived in it.{near && <> For the notes see {versionName(t, near)}.</>}</>}</p>
        <dl className="ver-facts mt-4">
          <div><dt>Released</dt><dd>{v.releasedText ?? month(v.released)}</dd></div>
          {status(v) && <div><dt>{v.end ? t.support?.replace(/ (?:until|at least until)$/, '') : 'Support'}</dt><dd>{status(v)}</dd></div>}
          {Object.entries(v.facts ?? {}).map(([k, x]) => <div key={k}><dt><Rich>{k}</Rich></dt><dd><Rich>{x}</Rich></dd></div>)}
        </dl>
        {v.docs && <p className="mt-3"><Out href={v.docs}>Official notes for {name}</Out></p>}
      </section>
      {has.length > 0 && <section><H>You can use</H><Items>{has.map((f) => <Item key={f.id} t={t} f={f} mode="use" open={open === f.id} />)}</Items></section>}
      {missing.length > 0 && <section><H>Not available in {name}</H><Items>{missing.map((f) => <Item key={f.id} t={t} f={f} mode="missing" open={open === f.id} />)}</Items></section>}
      {gone.length > 0 && <section><H>Removed before or in {name}</H><Items>{gone.map((f) => <Item key={f.id} t={t} f={f} mode="gone" open={open === f.id} />)}</Items></section>}
      {v.issues && <section><H>Limits and common problems</H><List items={v.issues} /></section>}
      {next && (
        <section>
          <H>Before you move to a newer version</H>
          <Upgrade t={t} steps={[later[0]]} />
          <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-[0.95rem] text-muted">See everything that changes up to:</span>{later.filter((x) => !x.step).map((x) => <button key={x.id} type="button" className="btn" onClick={() => compare(x.id)}>{versionName(t, x)}</button>)}</div>
        </section>
      )}
    </div>
  )
}

function Compare({ t, from, to }: { t: Evolution; from: Version; to: Version }) {
  const at = (id?: string) => t.versions.findIndex((x) => x.id === id), i = at(from.id), k = at(to.id), inside = (id?: string) => !!id && at(id) > i && at(id) <= k
  const added = t.features.filter((f) => inside(f.since) && !inside(f.until)), gone = t.features.filter((f) => at(f.since) <= i && inside(f.until)), same = t.features.filter((f) => at(f.since) <= i && !(f.until && at(f.until) <= k))
  const steps = t.versions.slice(i + 1, k + 1).filter((v) => v.upgrade), [a, b] = [versionName(t, from), versionName(t, to)]
  const facts = [...new Set([...Object.keys(from.facts ?? {}), ...Object.keys(to.facts ?? {})])]
  const rows: [string, string, string][] = [
    ['Released', from.releasedText ?? month(from.released), to.releasedText ?? month(to.released)],
    ...(status(from) || status(to) ? [[t.support?.replace(/ (?:until|at least until)$/, '') ?? 'Support', status(from) || 'not listed', status(to) || 'not listed'] as [string, string, string]] : []),
    ...(t.versions.some((v) => v.lts) ? [['Long-term support', from.lts ? 'Yes' : 'No', to.lts ? 'Yes' : 'No'] as [string, string, string]] : []),
    ...facts.map((f) => [f, from.facts?.[f] ?? '–', to.facts?.[f] ?? '–'] as [string, string, string]),
  ]
  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold">{a} and {b}</h2>
        <div className="card mt-4 overflow-x-auto" role="region" aria-label={`${a} and ${b} side by side`} tabIndex={0}>
          <table className="ref-table"><thead><tr><th scope="col"><span className="sr-only">Property</span></th><th scope="col">{a}</th><th scope="col">{b}</th></tr></thead>
            <tbody>{rows.map(([h, x, y]) => <tr key={h}><th scope="row"><Rich>{h}</Rich></th><td><Rich>{x}</Rich></td><td className={x === y ? '' : 'font-semibold'}><Rich>{y}</Rich></td></tr>)}</tbody></table>
        </div>
      </section>
      <section><H>New up to {b}</H>{added.length ? <Items>{added.map((f, n) => <Item key={f.id} t={t} f={f} mode="change" open={n === 0} />)}</Items> : <p className="text-muted">This overview lists no new feature between the two versions.</p>}</section>
      {gone.length > 0 && <section><H>Works in {a}, but not in {b}</H><Items>{gone.map((f) => <Item key={f.id} t={t} f={f} mode="gone" />)}</Items></section>}
      {steps.length > 0 && <section><H>Before you move from {a} to {b}</H><Upgrade t={t} steps={steps} /></section>}
      {same.length > 0 && <section><H>In both versions</H><p className="prose-tp">{same.map((f, n) => <span key={f.id}>{n > 0 && ', '}<Rich>{f.title}</Rich></span>)}</p></section>}
    </div>
  )
}

/** A line on a lesson or reference page that leads to the versions of its technology. */
export function VersionLinks({ of }: { of: Brief[] }) {
  return of.length ? <p className="ver-links mt-2 text-[0.95rem] text-muted"><strong>Versions: </strong>{of.map((t, i) => <span key={t.id}>{i > 0 && ', '}<Link className="link" to={versionsHref(t)}>{t.title} {t.versions[0].name ? '' : `${t.versions.find((v) => !v.step)!.id} to ${latest(t).id}`}</Link></span>)}</p> : null
}
export const versionsOfLesson = (id: string) => technologies.filter((t) => t.lessons.includes(id))
