import puppeteer from 'puppeteer-core'

const FILE = 'file:///home/selam/roller/mobi-ai-business-center/docs/architecture/mimari-sunum.html'
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 1000 })
await page.goto(FILE, { waitUntil: 'load' })

const report = await page.evaluate(() => {
  const out = []
  document.querySelectorAll('svg').forEach((svg, si) => {
    const vb = svg.viewBox.baseVal
    const texts = [...svg.querySelectorAll('text')].map((t) => {
      const b = t.getBBox()
      return {
        s: t.textContent.trim().slice(0, 46),
        x1: b.x, y1: b.y, x2: b.x + b.width, y2: b.y + b.height,
      }
    })
    // viewBox taşması
    const overflow = texts.filter((t) => t.x2 > vb.width + 0.5 || t.x1 < -0.5)
    // metin-metin çakışması
    const clashes = []
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i], b = texts[j]
        const ox = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)
        const oy = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1)
        if (ox > 1 && oy > 1) clashes.push([a.s, b.s])
      }
    }
    out.push({ svg: si, count: texts.length, overflow, clashes })
  })
  // sayfa düzeyi: yatay taşma
  const hOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth
  return { svgs: out, hOverflow }
})

console.log('sayfa yatay taşma (px):', report.hOverflow)
for (const s of report.svgs) {
  console.log(`\nSVG ${s.svg}: ${s.count} metin`)
  console.log('  viewBox taşması:', s.overflow.length ? s.overflow : 'yok')
  console.log('  metin çakışması:', s.clashes.length ? s.clashes : 'yok')
}

// konsol hatası
const errs = []
page.on('pageerror', (e) => errs.push(e.message))
await page.reload({ waitUntil: 'load' })
console.log('\nkonsol hatası:', errs.length)

// erişilebilirlik: tek h1
const h1 = await page.evaluate(() => document.querySelectorAll('h1').length)
console.log('h1 sayısı:', h1)

await browser.close()
