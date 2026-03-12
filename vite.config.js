import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import renderer from 'vite-plugin-electron-renderer'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Native Node modules that must never be bundled by Vite
const EXTERNALS = ['keytar', 'electron', 'axios']

// Copy main/preload.cjs → dist-electron/preload.cjs without compilation
// (avoids ESM/CJS hybrid output from vite-plugin-electron)
function copyPreload() {
  return {
    name: 'copy-preload-cjs',
    buildStart() {
      const src  = path.join(__dirname, 'main', 'preload.cjs')
      const dest = path.join(__dirname, 'dist-electron', 'preload.cjs')
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.copyFileSync(src, dest)
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    copyPreload(),
    electron([
      {
        entry: 'main/main.js',
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              external: EXTERNALS,
            },
          },
        },
      },
    ]),
    renderer(),
  ],
  server: {
    port: 5173,
  },
})
