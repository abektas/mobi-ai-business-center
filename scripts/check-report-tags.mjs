import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1200 })
await page.goto('http://localhost:4173/?page=reports', { waitUntil: 'networkidle2' })

// Her etiket span'ini bul, en yakın "tek h3 içeren" atasını kart kabul et
const tags = await page.evaluate(() => {
  const out = []
  for (const s of document.querySelectorAll('span')) {
    const txt = s.textContent.trim()
    const isComputed = txt.includes('kayıtlardan hesaplandı')
    const isSample = txt.includes('örnek işletme verisi')
    if (!isComputed && !isSample) continue
    let n = s.parentElement
    let title = null
    while (n) {
      const h3s = n.querySelectorAll('h3')
      if (h3s.length === 1) {
        title = h3s[0].innerText.trim()
        break
      }
      if (h3s.length > 1) break
      n = n.parentElement
    }
    out.push({ title: title ?? '(başlık bulunamadı)', tag: isComputed ? 'HESAPLANDI' : 'ÖRNEK' })
  }
  return out
})

console.log('Etiketli kart sayısı:', tags.length)
for (const c of tags) console.log(`  ${c.tag.padEnd(11)} ${c.title}`)

const computed = tags.filter((t) => t.tag === 'HESAPLANDI').length
const sample = tags.filter((t) => t.tag === 'ÖRNEK').length
console.log(`\nhesaplandı=${computed}  örnek=${sample}`)

// Etiket taşması
const overflow = await page.evaluate(() => {
  const issues = []
  for (const s of document.querySelectorAll('span')) {
    if (!s.textContent.includes('hesaplandı') && !s.textContent.includes('örnek işletme')) continue
    const r = s.getBoundingClientRect()
    const p = s.parentElement.getBoundingClientRect()
    if (r.right > p.right + 1) {
      issues.push({ txt: s.textContent.trim(), over: Math.round(r.right - p.right) })
    }
  }
  return issues
})
console.log('Etiket taşması:', overflow.length ? JSON.stringify(overflow) : 'yok')

await browser.close()
