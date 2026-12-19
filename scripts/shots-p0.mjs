import puppeteer from 'puppeteer-core'

const BASE = process.argv[2] || 'http://localhost:4173'
const OUT = process.argv[3] || '/tmp/shots-p0'
const CHROME = '/usr/bin/google-chrome'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--font-render-hinting=none'],
})

const shots = [
  ['01-overview', '/?page=overview', 1440, 1000],
  ['02-overview-alt', '/?page=overview', 1440, 1000],
  ['03-dashboard', '/?page=dashboard', 1440, 1000],
  ['04-workers', '/?page=workers', 1440, 1100],
  ['05-worker-profile', '/?page=workers&worker=w-2', 1440, 1000],
  ['06-tasks', '/?page=tasks', 1440, 900],
  ['07-approvals', '/?page=approvals', 1440, 1100],
  ['08-reports', '/?page=reports', 1440, 1000],
  ['09-security', '/?page=security', 1440, 1100],
  ['10-memory', '/?page=memory', 1440, 800],
]

const page = await browser.newPage()
for (const [name, path, w, h] of shots) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 2 })
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  await new Promise((r) => setTimeout(r, 350))
  if (name === '02-overview-alt') {
    await page.evaluate(() => window.scrollTo(0, 900))
    await new Promise((r) => setTimeout(r, 250))
  }
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log('ok', name)
}

// Tur ekranı
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 })
await page.goto(BASE + '/?page=overview', { waitUntil: 'networkidle2' })
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) =>
    x.textContent.includes('6 adımlık demoyu başlat')
  )
  b?.click()
})
await new Promise((r) => setTimeout(r, 600))
await page.screenshot({ path: `${OUT}/11-tour.png` })
console.log('ok 11-tour')

// Mobil
for (const [name, path] of [
  ['12-mobile-overview', '/?page=overview'],
  ['13-mobile-security', '/?page=security'],
  ['14-mobile-workers', '/?page=workers'],
]) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 })
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  await new Promise((r) => setTimeout(r, 300))
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log('ok', name)
}

// Tablet
await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 2 })
await page.goto(BASE + '/?page=overview', { waitUntil: 'networkidle2' })
await new Promise((r) => setTimeout(r, 300))
await page.screenshot({ path: `${OUT}/15-tablet-overview.png` })
console.log('ok 15-tablet')

await browser.close()
