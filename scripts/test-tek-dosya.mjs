import puppeteer from 'puppeteer-core'

const FILE = 'file:///home/selam/roller/mobi-ai-business-center/dist-tek-dosya/mobi-ai-demo.html'
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files'],
})
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text())
})

await page.setViewport({ width: 1440, height: 1000 })
await page.goto(FILE, { waitUntil: 'load' })
await new Promise((r) => setTimeout(r, 800))

const first = await page.evaluate(() => ({
  rootChildren: document.getElementById('root')?.children.length ?? 0,
  title: document.title,
  h1: document.querySelector('h1')?.innerText ?? null,
  textLen: document.body.innerText.length,
}))
console.log('1) ilk yükleme:', JSON.stringify(first))

// Gezinme çalışıyor mu? (history.replaceState file:// üzerinde patlayabilir)
const navResult = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('nav button')].find((b) =>
    b.textContent.includes('AI Çalışanlar')
  )
  if (!btn) return { clicked: false }
  try {
    btn.click()
    return { clicked: true }
  } catch (e) {
    return { clicked: false, err: String(e) }
  }
})
await new Promise((r) => setTimeout(r, 600))
const afterNav = await page.evaluate(() => ({
  h1: document.querySelector('h1')?.innerText ?? null,
  url: location.href.slice(-40),
}))
console.log('2) gezinme:', JSON.stringify({ ...navResult, ...afterNav }))

// Tur başlıyor mu?
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) =>
    x.textContent.includes('Demo turunu başlat')
  )
  b?.click()
})
await new Promise((r) => setTimeout(r, 700))
const tour = await page.evaluate(() => ({
  visible: document.body.innerText.includes('Demo turu'),
  step: (document.body.innerText.match(/Adım \d \/ 6/) || [])[0] ?? null,
}))
console.log('3) demo turu:', JSON.stringify(tour))

// Onayla çalışıyor mu?
await page.evaluate(() => {
  const b = [...document.querySelectorAll('nav button')].find((x) =>
    x.textContent.includes('Onay Merkezi')
  )
  b?.click()
})
await new Promise((r) => setTimeout(r, 500))
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Onayla')
  b?.click()
})
await new Promise((r) => setTimeout(r, 500))
const decided = await page.evaluate(() => document.body.innerText.includes('demo kaydı'))
console.log('4) onay akışı:', JSON.stringify({ decided }))

// Font gerçekten gömülü mü (dış istek yok)
const external = await page.evaluate(() =>
  [...document.querySelectorAll('link[href^="http"], script[src], img[src^="http"]')].length
)
console.log('5) dış kaynak:', external)

console.log('\nhata sayısı:', errors.length)
for (const e of errors.slice(0, 6)) console.log('  ', e)

await browser.close()
