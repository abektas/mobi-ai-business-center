import puppeteer from 'puppeteer-core'

const FILE = 'file:///home/selam/roller/mobi-ai-business-center/dist-tek-dosya/mobi-ai-demo.html'
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu'],
})
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

let pass = 0
let fail = 0
const rec = (name, ok, note = '') => {
  ok ? pass++ : fail++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`)
}

const pages = [
  ['overview', 'İşletmenizin kendi AI çalışan ekibi'],
  ['dashboard', 'Genel Bakış'],
  ['workers', 'AI Çalışanlar'],
  ['tasks', 'Görev Merkezi'],
  ['approvals', 'Onay Merkezi'],
  ['memory', 'Şirket Hafızası'],
  ['reports', 'Raporlar ve Performans'],
  ['security', 'Güvenlik ve Kontrol'],
  ['chat', 'İletişim'],
  ['settings', 'Ayarlar'],
]

await page.setViewport({ width: 1440, height: 1000 })

for (const [p, expect] of pages) {
  await page.goto(`${FILE}?page=${p}`, { waitUntil: 'load' })
  await new Promise((r) => setTimeout(r, 400))
  const t = await page.evaluate(() => document.body.innerText)
  rec(`sayfa: ${p}`, t.includes(expect), `${t.length} karakter`)
}

// Mobil
await page.setViewport({ width: 390, height: 844 })
for (const [p] of pages) {
  await page.goto(`${FILE}?page=${p}`, { waitUntil: 'load' })
  await new Promise((r) => setTimeout(r, 250))
  const ov = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  )
  rec(`mobil taşma yok: ${p}`, ov <= 1, `${ov}px`)
}

// Tur baştan sona
await page.setViewport({ width: 1440, height: 1000 })
await page.goto(`${FILE}?page=overview`, { waitUntil: 'load' })
await page.evaluate(() => {
  ;[...document.querySelectorAll('button')]
    .find((b) => b.textContent.includes('6 adımlık demoyu başlat'))
    ?.click()
})
await new Promise((r) => setTimeout(r, 600))
for (let i = 1; i <= 6; i++) {
  const step = await page.evaluate(
    () => (document.body.innerText.match(/Adım (\d) \/ 6/) || [])[1] ?? null
  )
  rec(`tur adım ${i}`, step === String(i), `bulunan: ${step}`)
  if (i < 6) {
    await page.evaluate(() => {
      ;[...document.querySelectorAll('button')]
        .find((b) => b.textContent.trim().startsWith('İleri'))
        ?.click()
    })
    await new Promise((r) => setTimeout(r, 450))
  }
}
await page.evaluate(() => {
  ;[...document.querySelectorAll('button')]
    .find((b) => b.textContent.trim() === 'Turu bitir' || b.textContent.trim() === 'Turu bitir')
    ?.click()
})
await new Promise((r) => setTimeout(r, 400))
const tourClosed = await page.evaluate(() => !document.body.innerText.includes('Adım 6 / 6'))
rec('tur kapanıyor', tourClosed)

// Onayla + sıfırla
await page.goto(`${FILE}?page=approvals`, { waitUntil: 'load' })
await new Promise((r) => setTimeout(r, 400))
const before = await page.evaluate(
  () => (document.body.innerText.match(/Bekleyen işlemler \((\d+)\)/) || [])[1]
)
await page.evaluate(() => {
  ;[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Onayla')?.click()
})
await new Promise((r) => setTimeout(r, 400))
const afterApprove = await page.evaluate(
  () => (document.body.innerText.match(/Bekleyen işlemler \((\d+)\)/) || [])[1]
)
rec('onayla sayıyı düşürüyor', Number(afterApprove) === Number(before) - 1, `${before} -> ${afterApprove}`)

await page.evaluate(() => {
  ;[...document.querySelectorAll('button')]
    .find((b) => b.textContent.includes('Demoyu sıfırla'))
    ?.click()
})
await new Promise((r) => setTimeout(r, 400))
const afterReset = await page.evaluate(() => ({
  count: (document.body.innerText.match(/Bekleyen işlemler \((\d+)\)/) || [])[1],
  notice: document.body.innerText.includes('başlangıç durumuna döndürüldü'),
}))
rec('sıfırla geri alıyor', Number(afterReset.count) === Number(before), `-> ${afterReset.count}`)
rec('sıfırla bildirimi görünüyor', afterReset.notice)

// İnternetsiz kanıt: tüm ağ isteklerini engelle
await page.setRequestInterception(true)
page.on('request', (r) => (r.url().startsWith('file://') ? r.continue() : r.abort()))
await page.goto(`${FILE}?page=dashboard`, { waitUntil: 'load' })
await new Promise((r) => setTimeout(r, 500))
const offlineOk = await page.evaluate(() => document.querySelectorAll('h1').length === 1)
rec('internet kapalıyken çalışıyor', offlineOk)

// Klavye odak
await page.goto(`${FILE}?page=overview`, { waitUntil: 'load' })
await page.keyboard.press('Tab')
const focusOk = await page.evaluate(() => {
  const el = document.activeElement
  const cs = getComputedStyle(el)
  return cs.outlineStyle !== 'none' || (cs.boxShadow && cs.boxShadow !== 'none')
})
rec('klavye odak halkası', focusOk)

console.log(`\nhata sayısı: ${errors.length}`)
for (const e of errors.slice(0, 5)) console.log('  ', e)
console.log(`\n${pass} PASS, ${fail} FAIL`)

await browser.close()
process.exit(fail || errors.length ? 1 : 0)
