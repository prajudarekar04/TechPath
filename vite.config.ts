import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VERSIONS_FILE, parseContent } from './scripts/yaml.mjs'

/** Turns every content/*.yaml file into a plain JavaScript module at build time. */
const yaml = (): Plugin => ({
  name: 'techunfold-yaml',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('.yaml')) return
    if (code.includes('{{')) this.addWatchFile(VERSIONS_FILE)
    return { code: `export default ${JSON.stringify(parseContent(code))}`, map: null, moduleType: 'js' }
  },
})

export default defineConfig({
  base: './', // relative paths: works under any GitHub Pages repository name
  plugins: [yaml(), react(), tailwindcss()],
  // third-party-licenses.md lists the notices of the libraries inside the published files.
  build: { chunkSizeWarningLimit: 700, license: { fileName: 'third-party-licenses.md' } },
})
