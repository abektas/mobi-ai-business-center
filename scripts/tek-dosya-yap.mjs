import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'

/**
 * dist-tek-dosya/ içindeki HTML + CSS + JS dosyalarını tek bir HTML'e gömer.
 * Sonuç: Windows'ta çift tıklayarak açılabilen, internet gerektirmeyen tek dosya.
 *
 * Önemli: bundle IIFE (klasik script) olduğu için <head> içinde çalıştırılamaz —
 * <div id="root"> henüz yoktur (React hata #299). Bu yüzden script gövdenin
 * sonuna, kök elemandan SONRA yerleştirilir. Inline script'lerde `defer` yok sayılır.
 *
 * Güvenlik: kod çalıştırma yok, yalnızca metin birleştirme.
 */
const DIR = 'dist-tek-dosya'
const OUT = join(DIR, 'mobi-ai-demo.html')

let html = readFileSync(join(DIR, 'index.html'), 'utf8')

// 1) CSS'i <style> olarak göm (head'de kalabilir)
html = html.replace(
  /<link[^>]*rel="stylesheet"[^>]*href="\.?\/?([^"]+)"[^>]*>/g,
  (_m, href) => `<style>\n${readFileSync(join(DIR, href.replace(/^\.?\//, '')), 'utf8')}\n</style>`
)

// 2) Script etiketini head'den al, içeriği sakla
let scriptBody = null
html = html.replace(
  /<script[^>]*src="\.?\/?([^"]+)"[^>]*><\/script>/g,
  (_m, src) => {
    const js = readFileSync(join(DIR, src.replace(/^\.?\//, '')), 'utf8')
    // Kapanış dizgesi script bloğunu bozmasın
    scriptBody = js.replace(/<\/script>/gi, '<\\/script>')
    return '<!--APP_SCRIPT_PLACEHOLDER-->'
  }
)

// 3) Script'i body sonuna yerleştir
if (scriptBody === null) {
  throw new Error('JS bundle bulunamadı — build çıktısını kontrol et')
}
html = html.replace('</body>', `<script>\n${scriptBody}\n</script>\n</body>`)
html = html.replace('<!--APP_SCRIPT_PLACEHOLDER-->', '')

// 4) favicon'u data URL'e çevir
try {
  const b64 = readFileSync(join(DIR, 'favicon.svg')).toString('base64')
  html = html.replace(/href="\.?\/?favicon\.svg"/g, `href="data:image/svg+xml;base64,${b64}"`)
} catch {
  /* favicon yoksa sorun değil */
}

writeFileSync(OUT, html, 'utf8')
console.log(`yazıldı: ${OUT} (${(readFileSync(OUT).length / 1024).toFixed(0)} KB)`)

// 5) Ara dosyaları temizle — tek dosya kalsın
for (const f of ['app.js', 'app.css', 'index.html', 'favicon.svg']) {
  try {
    rmSync(join(DIR, f))
  } catch {
    /* yoksa geç */
  }
}
console.log('ara dosyalar temizlendi')
