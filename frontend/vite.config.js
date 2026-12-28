import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Ships the page content next to index.html so the backend page renderer
// reads the same titles, descriptions and FAQs this build was made with.
function emitSeoContent() {
  return {
    name: 'emit-seo-content',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'seo-content.json',
        source: readFileSync(new URL('./src/content/seo.json', import.meta.url), 'utf8'),
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), emitSeoContent()],
})
