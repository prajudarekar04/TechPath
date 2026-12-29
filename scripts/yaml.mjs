// Reads content YAML for the site, the validator and the tests, and fills in {{names}} from content/versions.yaml.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'

export const VERSIONS_FILE = path.resolve(import.meta.dirname, '../content/versions.yaml')
/** Changes when the code of an example changes, so that an old test result is noticed. */
export const codeHash = (source) => crypto.createHash('sha256').update(source).digest('hex').slice(0, 12)

export function parseContent(text) {
  if (!text.includes('{{')) return parse(text)
  const versions = parse(fs.readFileSync(VERSIONS_FILE, 'utf8'))
  return parse(text.replace(/\{\{([a-z_]+)\}\}/g, (all, name) => {
    if (typeof versions[name] !== 'string') throw new Error(`${all} is not a text in content/versions.yaml`)
    return versions[name]
  }))
}
