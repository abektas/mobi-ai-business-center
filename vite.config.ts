import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const __dirname = new URL('.', import.meta.url).pathname

export default defineConfig({
  plugins: [react()],
  base: '/',
  resolve: {
    alias: {
      '@': __dirname + '/src',
    },
  },
  build: {
    // Varsayılan 'modules' hedefi Chrome 87+/Edge 88+ ister. Genişletildi:
    // önizleme bağlantısı müşterinin kendi (eski olabilecek) tarayıcısında da açılsın.
    target: 'es2017',
  },
})
