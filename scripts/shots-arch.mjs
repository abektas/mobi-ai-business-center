import puppeteer from 'puppeteer-core'

const FILE = 'file:///home/selam/roller/mobi-ai-business-center/docs/architecture/mimari-sunum.html'
const CHROME = '/usr/bin/google-chrome'
const OUT = '/tmp/arch'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--font-render-hinting=none'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 2 })
await page.goto(FILE, { waitUntil: 'load' })
await new Promise((r) => setTimeout(r, 400))

const boxes = await page.evaluate(() =>
  [...document.querySelectorAll('header.top, section')].map((el, i) => {
    const r = el.getBoundingClientRect()
    return {
      i,
      y: Math.round(r.top + window.scrollY),
      h: Math.round(r.height),
      head: (el.querySelector('h2')?.textContent || 'hero').trim().slice(0, 22),
    }
  })
)

for (const b of boxes) {
  const name = String(b.i).padStart(2, '0') + '-' + b.head.replace(/[^a-zA-ZğüşıöçĞÜŞİÖÇ0-9]+/g, '-')
  await page.screenshot({
    path: `${OUT}/sec-${name}.png`,
    clip: { x: 0, y: b.y, width: 1280, height: Math.min(b.h + 10, 1600) },
  })
  console.log('ok', name, b.h + 'px')
}

await browser.close()
