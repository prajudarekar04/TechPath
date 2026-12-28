import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { parse } from 'yaml'

/** Turns every content/*.yaml file into a plain JavaScript module at build time. */
const yaml = (): Plugin => ({
  name: 'techpath-yaml',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('.yaml')) return
    return { code: `export default ${JSON.stringify(parse(code))}`, map: null, moduleType: 'js' }
  },
})

export default defineConfig({
  base: './', // relative paths: works under any GitHub Pages repository name
  plugins: [yaml(), react(), tailwindcss()],
  // third-party-licenses.md lists the notices of the libraries inside the published files.
  build: { chunkSizeWarningLimit: 700, license: { fileName: 'third-party-licenses.md' } },
})
