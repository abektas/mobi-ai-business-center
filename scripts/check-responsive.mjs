import puppeteer from 'puppeteer-core'

const BASE = 'http://localhost:4173'
const pages = ['overview', 'dashboard', 'workers', 'tasks', 'approvals', 'memory', 'reports', 'security', 'chat', 'settings', 'studio', 'workflow', 'health', 'event-security']
const viewports = [
  ['mobil 390', 390, 844],
  ['tablet 820', 820, 1180],
  ['masaüstü 1440', 1440, 900],
]

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu'],
})
const page = await browser.newPage()
let fails = 0

for (const [name, w, h] of viewports) {
  await page.setViewport({ width: w, height: h })
  const row = []
  for (const p of pages) {
    await page.goto(`${BASE}/?page=${p}`, { waitUntil: 'networkidle2' })
    await new Promise((r) => setTimeout(r, 120))
    const ov = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    if (ov > 1) fails++
    row.push(`${p}:${ov}`)
  }
  console.log(`${name.padEnd(14)} ${row.join('  ')}`)
}

// konsol hatası tüm sayfalarda
const errs = []
page.on('pageerror', (e) => errs.push(e.message))
await page.setViewport({ width: 1440, height: 900 })
for (const p of pages) {
  await page.goto(`${BASE}/?page=${p}`, { waitUntil: 'networkidle2' })
}
console.log('\nkonsol hatası:', errs.length)

console.log(`\n${pages.length * viewports.length} sayfa×viewport, ${fails} yatay taşma`)
await browser.close()
process.exit(fails || errs.length ? 1 : 0)
