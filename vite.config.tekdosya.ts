import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const __dirname = new URL('.', import.meta.url).pathname

/**
 * Tek dosyalık taşınabilir build.
 * Amaç: Windows'ta çift tıklayarak (file://) açılabilen, internet gerektirmeyen sürüm.
 * - format 'iife'  -> ES module gerekmez, file:// üzerinden çalışır
 * - target 'es2015' -> eski Edge/Chrome sürümlerinde de çalışır
 * - assetsInlineLimit büyük -> CSS/font data URL olarak gömülür
 */
export default defineConfig({
  plugins: [react()],
  base: './',
  resolve: {
    alias: { '@': __dirname + '/src' },
  },
  build: {
    outDir: 'dist-tek-dosya',
    target: 'es2015',
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'app.js',
        assetFileNames: 'app.[ext]',
      },
    },
  },
})
