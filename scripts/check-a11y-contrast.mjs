import puppeteer from 'puppeteer-core'

// Güvenlik: dinamik kod çalıştırma yok — kontrast yardımcıları page.evaluate içine gömülüdür.
const BASE = process.argv[2] || 'http://localhost:4173'
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })

// ---------- Giriş ----------
await page.goto(BASE, { waitUntil: 'networkidle2' })
const isLogin = await page.evaluate(() => !!document.querySelector('#login-password'))
if (isLogin) {
  await page.type('#login-password', 'demo123')
  await page.select('#business-select', 'b-1')
  const clicked = await page.evaluate(() => {
    const els = [...document.querySelectorAll('button')]
    const el = els.find((e) => e.textContent?.includes('İşletmeye gir'))
    if (!el) return false
    el.click()
    return true
  })
  await new Promise((r) => setTimeout(r, 500))
}

const pages = ['overview', 'dashboard', 'workers', 'tasks', 'approvals', 'memory', 'reports', 'security', 'settings', 'studio', 'chat', 'workflow', 'health', 'event-security']

const report = []
for (const p of pages) {
  await page.goto(`${BASE}/?page=${p}`, { waitUntil: 'networkidle2' })
  await new Promise((r) => setTimeout(r, 250))

  const res = await page.evaluate(() => {
    function lum(c) {
      const [r, g, b] = c.map((v) => {
        v /= 255
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    function parseColor(s) {
      const m = s.match(/rgba?\(([^)]+)\)/)
      if (!m) return null
      const parts = m[1].split(',').map((x) => parseFloat(x.trim()))
      return { rgb: parts.slice(0, 3), a: parts.length > 3 ? parts[3] : 1 }
    }
    function bgOf(el) {
      let n = el
      while (n && n !== document.documentElement) {
        const c = parseColor(getComputedStyle(n).backgroundColor)
        if (c && c.a > 0.95) return c.rgb
        n = n.parentElement
      }
      return [255, 255, 255]
    }

    const out = { low: [], h1: 0, unlabeled: [], tiny: [] }
    out.h1 = document.querySelectorAll('h1').length

    for (const el of document.querySelectorAll('button, a, input, select, textarea')) {
      const name =
        el.getAttribute('aria-label') ||
        el.getAttribute('title') ||
        (el.textContent || '').trim() ||
        el.getAttribute('placeholder') ||
        ''
      if (!name && el.tagName !== 'INPUT') out.unlabeled.push(el.tagName)
    }

    const seen = new Set()
    for (const el of document.querySelectorAll('p, span, div, td, th, h1, h2, h3, h4, li, button, label, a')) {
      const txt = [...el.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent.trim())
        .join('')
      if (!txt || txt.length < 2) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      const fg = parseColor(cs.color)
      if (!fg || fg.a < 0.99) continue
      const bg = bgOf(el)
      const L1 = lum(fg.rgb)
      const L2 = lum(bg)
      const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)
      const size = parseFloat(cs.fontSize)
      const bold = parseInt(cs.fontWeight, 10) >= 700
      const large = size >= 24 || (size >= 18.66 && bold)
      const need = large ? 3 : 4.5
      const key = txt.slice(0, 30) + ratio.toFixed(2)
      if (ratio < need && !seen.has(key)) {
        seen.add(key)
        out.low.push({ txt: txt.slice(0, 44), ratio: +ratio.toFixed(2), need, size })
      }
      if (size < 11 && txt.length > 3) out.tiny.push({ txt: txt.slice(0, 30), size })
    }
    return out
  })

  report.push({ page: p, ...res })
}

let failCount = 0
for (const r of report) {
  const ok = r.low.length === 0 && r.h1 === 1 && r.unlabeled.length === 0 && r.tiny.length === 0
  if (!ok) failCount++
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${r.page}: h1=${r.h1} kontrast_dusuk=${r.low.length} etiketsiz=${r.unlabeled.length} cok_kucuk=${r.tiny.length}`
  )
  if (r.low.length) console.log('        ', JSON.stringify(r.low.slice(0, 4)))
  if (r.tiny.length) console.log('        küçük:', JSON.stringify(r.tiny.slice(0, 3)))
}

await page.goto(`${BASE}/?page=overview`, { waitUntil: 'networkidle2' })
const focusRing = await page.evaluate(() => {
  const b = document.querySelector('button')
  b.focus()
  const cs = getComputedStyle(b)
  return { outline: cs.outlineStyle, ring: cs.boxShadow !== 'none' }
})
console.log('odak görünümü:', JSON.stringify(focusRing))

console.log(`\n${report.length} sayfa, ${failCount} başarısız`)
await browser.close()
process.exit(failCount ? 1 : 0)
