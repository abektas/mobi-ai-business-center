import puppeteer from 'puppeteer-core'

const BASE = process.argv[2] || 'https://mobi-ai-business-center.pages.dev'
const OUT = process.argv[3] || '/tmp/shots'
const CHROME = '/usr/bin/google-chrome'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--font-render-hinting=none'],
})

const shots = [
  ['dashboard', '/?page=dashboard', 1440, 1000],
  ['workers', '/?page=workers', 1440, 1000],
  ['profile', '/?page=workers&worker=w-2', 1440, 900],
  ['tasks', '/?page=tasks', 1440, 900],
  ['approvals', '/?page=approvals', 1440, 1000],
  ['memory', '/?page=memory', 1440, 800],
  ['reports', '/?page=reports', 1440, 1000],
  ['chat', '/?page=chat', 1440, 900],
  ['settings', '/?page=settings', 1440, 1100],
  ['mobile-dashboard', '/?page=dashboard', 390, 844],
]

for (const [name, path, w, h] of shots) {
  const page = await browser.newPage()
  await page.setViewport({ width: w, height: h, isMobile: w < 500, deviceScaleFactor: 1 })
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  await new Promise((r) => setTimeout(r, 700))
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false })
  await page.close()
  console.log('ok', name)
}

await browser.close()
