import { useEffect, useState } from 'react'
import type { Lesson } from '../lib/content'
import { Rich } from './ui'

// Each drawing is its own small file. It is put into the page as SVG, so that it uses the colours of the current theme.
const files = import.meta.glob<string>('../../content/figures/*.svg', { query: '?raw', import: 'default' })

export default function Figure({ file, caption, alt }: NonNullable<Lesson['figure']>) {
  const [svg, setSvg] = useState('')
  useEffect(() => { let live = true; files[`../../content/figures/${file}.svg`]().then((s) => live && setSvg(s), () => {}); return () => { live = false } }, [file])
  return (
    <figure className="mb-6 max-w-[500px]">
      <div role="img" aria-label={alt} className="figure" dangerouslySetInnerHTML={{ __html: svg }} />
      <figcaption className="mt-2 text-[0.95rem] text-muted"><Rich>{caption}</Rich></figcaption>
    </figure>
  )
}
