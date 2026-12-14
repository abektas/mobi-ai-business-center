/**
 * Uçtan uca demo testi — gerçek tarayıcıda etkileşimleri doğrular.
 * Kullanım: node scripts/e2e.mjs [baseUrl]
 */
import puppeteer from 'puppeteer-core'

const BASE = process.argv[2] || 'http://localhost:4173'
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome'

const results = []
const consoleErrors = []

function record(name, pass, detail = '') {
  results.push({ name, pass, detail })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`)
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
})

const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text())
})
page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`))

const textOf = () => page.evaluate(() => document.body.innerText)
const clickText = async (label) => {
  const clicked = await page.evaluate((needle) => {
    const els = [...document.querySelectorAll('button, a, [role="button"]')]
    const el = els.find((e) => e.textContent?.trim() === needle) ||
      els.find((e) => e.textContent?.includes(needle))
    if (!el) return false
    el.click()
    return true
  }, label)
  await new Promise((r) => setTimeout(r, 350))
  return clicked
}

try {
  // ---------- 1. Genel Bakış ----------
  await page.goto(BASE + '/?page=dashboard', { waitUntil: 'networkidle2' })
  let t = await textOf()
  record('Genel Bakış render', t.includes('Örnek Mobilya') && t.includes('Günlük işletme özeti'))

  const beforeCount = (t.match(/Bekleyen onay/g) || []).length
  record('Bekleyen onaylar listeleniyor', t.includes('Akme Mobilya'), `başlık sayısı ${beforeCount}`)

  // ---------- 2. Onay akışı ----------
  const approved = await clickText('Onayla')
  record('Onayla butonu tıklanabilir', approved)
  t = await textOf()
  record(
    'Onay sonrası geri bildirim',
    t.includes('onaylandı (demo)') || t.includes('onaylandı'),
    t.includes('Gerçek işlem yapılmadı') ? 'gerçek işlem uyarısı var' : 'uyarı metni yok'
  )
  record('Demo sıfırlama butonu var', t.includes('Demoyu sıfırla'))

  await clickText('Demoyu sıfırla')
  t = await textOf()
  record('Sıfırlama çalışıyor', t.includes('Demo verisi sıfırlandı'))

  // ---------- 3. Onay Merkezi ----------
  await page.goto(BASE + '/?page=approvals', { waitUntil: 'networkidle2' })
  t = await textOf()
  const pendingBefore = (t.match(/Beklemede/g) || []).length
  record('Onay Merkezi render', t.includes('Bekleyen işlemler') && t.includes('Gerekçe'))
  await clickText('Reddet')
  t = await textOf()
  record('Reddet akışı çalışıyor', t.includes('reddedildi'), 'karar geçmişi güncellendi')

  // ---------- 4. Görev detayı ----------
  await page.goto(BASE + '/?page=tasks', { waitUntil: 'networkidle2' })
  const opened = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('tbody tr')]
    if (!rows.length) return false
    rows[0].click()
    return true
  })
  await new Promise((r) => setTimeout(r, 350))
  t = await textOf()
  record('Görev satırı tıklanabilir', opened)
  record('Görev detayı açılıyor', t.includes('Açıklama') && t.includes('Sonuç'))
  record('Görev zaman bilgisi var', t.includes('Tamamlanma'))

  // ---------- 5. Filtre ----------
  await clickText('Beklemede')
  t = await textOf()
  record('Görev filtresi çalışıyor', t.includes('görev gösteriliyor'))

  // ---------- 6. Şirket Hafızası arama ----------
  await page.goto(BASE + '/?page=memory', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Hafıza arama alanı var', t.includes('Doküman ve bilgi arama'))
  const rowsAll = await page.evaluate(() => document.querySelectorAll('tbody tr').length)
  await page.type('input[aria-label="Hafıza içinde ara"]', 'tedarik')
  await new Promise((r) => setTimeout(r, 350))
  const rowsFiltered = await page.evaluate(() => document.querySelectorAll('tbody tr').length)
  record('Hafıza araması daraltıyor', rowsFiltered < rowsAll, `${rowsAll} → ${rowsFiltered}`)

  // ---------- 7. Sohbet ----------
  await page.goto(BASE + '/?page=chat', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Sohbet ekranı render', t.includes('Örnek komutlar'))
  await page.type('input[placeholder="Mesaj yazın…"]', 'Bugünkü işletme raporunu hazırla.')
  await clickText('Gönder') // buton ikonlu; alternatif aşağıda
  let sent = await page.evaluate(() => document.body.innerText.includes('Bugünkü işletme raporunu hazırla.'))
  if (!sent) {
    await page.evaluate(() => {
      const input = document.querySelector('input[placeholder="Mesaj yazın…"]')
      input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    })
    await new Promise((r) => setTimeout(r, 900))
    sent = await page.evaluate(() => {
      const txt = document.body.innerText
      return txt.split('Bugünkü işletme raporunu hazırla.').length > 1
    })
  }
  await new Promise((r) => setTimeout(r, 900))
  t = await textOf()
  record('Sohbet mesajı gönderilebiliyor', sent)
  record('Sohbet demo yanıtı üretiyor', t.includes('görev tamamlandı') || t.includes('fatura'), 'örnek yanıt')

  // ---------- 8. Ayarlar ----------
  await page.goto(BASE + '/?page=settings', { waitUntil: 'networkidle2' })
  t = await textOf()
  record(
    'Ayarlar: onay sınırları + entegrasyon + işlem kayıtları',
    t.includes('İnsan onay sınırları') && t.includes('Entegrasyonlar') && t.includes('İşlem kayıtları')
  )

  // ---------- 9. Çalışan profili ----------
  await page.goto(BASE + '/?page=workers', { waitUntil: 'networkidle2' })
  await clickText('Profili görüntüle')
  await new Promise((r) => setTimeout(r, 400))
  t = await textOf()
  record('Profil sayfası açılıyor', t.includes('Görev tanımı ve sorumluluklar'))
  record('Profilde görev geçmişi var', t.includes('Görev geçmişi'))

  // ---------- 10. Gezinme (menü) ----------
  await page.goto(BASE + '/?page=dashboard', { waitUntil: 'networkidle2' })
  await clickText('Görev Merkezi')
  await new Promise((r) => setTimeout(r, 400))
  record(
    'Menü gezinmesi çalışıyor',
    (await page.evaluate(() => location.search)).includes('page=tasks')
  )

  // ---------- 11. Mobil görünüm ----------
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto(BASE + '/?page=dashboard', { waitUntil: 'networkidle2' })
  const mobile = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1
    const toggle = !!document.querySelector('button[aria-label="Menüyü aç"]')
    return { overflow, toggle }
  })
  record('Mobil: yatay taşma yok', !mobile.overflow,
    mobile.overflow ? 'scrollWidth > viewport' : 'ok')
  record('Mobil: menü açma butonu var', mobile.toggle)
  t = await textOf()
  record('Mobil: içerik görünür', t.includes('Örnek Mobilya'))

  // ---------- 12. Konsol ----------
  record('Konsol hatası yok', consoleErrors.length === 0,
    consoleErrors.slice(0, 3).join(' | '))

  // ---------- 13. Erişilebilirlik ----------
  await page.setViewport({ width: 1440, height: 900 })
  for (const p of ['dashboard', 'workers', 'tasks', 'approvals', 'settings']) {
    await page.goto(`${BASE}/?page=${p}`, { waitUntil: 'networkidle2' })
    const a11y = await page.evaluate(() => {
      const imgsMissingAlt = [...document.querySelectorAll('img')]
        .filter((i) => !i.hasAttribute('alt')).length
      const buttonsNoName = [...document.querySelectorAll('button')]
        .filter((b) => !(b.textContent || '').trim() && !b.getAttribute('aria-label')).length
      const inputsNoLabel = [...document.querySelectorAll('input')]
        .filter((i) => !i.getAttribute('aria-label') && !i.closest('label')).length
      const h1Count = document.querySelectorAll('h1').length
      return { imgsMissingAlt, buttonsNoName, inputsNoLabel, h1Count }
    })
    record(
      `a11y ${p}: görsel/buton/input adları`,
      a11y.imgsMissingAlt === 0 && a11y.buttonsNoName === 0 && a11y.inputsNoLabel === 0,
      `alt=${a11y.imgsMissingAlt} buttonsuz=${a11y.buttonsNoName} inputsuz=${a11y.inputsNoLabel}`
    )
    record(`a11y ${p}: tek h1`, a11y.h1Count === 1, `h1=${a11y.h1Count}`)
  }

  // ---------- 14. Güvenlik: dış bağlantı / secret yok ----------
  await page.goto(BASE + '/?page=dashboard', { waitUntil: 'networkidle2' })
  const sec = await page.evaluate(() => {
    const html = document.documentElement.outerHTML
    const externalLinks = [...document.querySelectorAll('a[href^="http"]')]
      .filter((a) => !a.href.startsWith(location.origin))
    // Font, stylesheet, script, preconnect ve img src dahil TÜM dış kaynaklar
    const externalResources = [...document.querySelectorAll(
      'link[href^="http"], script[src^="http"], img[src^="http"], iframe[src^="http"]'
    )].filter((el) => {
      const url = el.getAttribute('href') || el.getAttribute('src') || ''
      return url.startsWith('http') && !url.startsWith(location.origin)
    })
    return {
      secrets: /(api[_-]?key|secret|token|password)\s*[:=]\s*["'][^"']{8,}/i.test(html),
      externalLinks: externalLinks.length,
      externalResources: externalResources.map((el) => el.getAttribute('href') || el.getAttribute('src')),
      totalLinks: document.querySelectorAll('a').length,
    }
  })
  record('Kaynakta gizli anahtar/token yok', !sec.secrets)
  record('Dış bağlantı yok (demo)', sec.externalLinks === 0, `${sec.totalLinks} bağlantı`)
  record(
    'Dış kaynak (font/script/img) yok',
    sec.externalResources.length === 0,
    sec.externalResources.slice(0, 3).join(', ')
  )

  // ---------- 15. Raporlar sayfası ----------
  await page.goto(BASE + '/?page=reports', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Raporlar render', t.includes('Raporlar ve Performans'))
  record(
    'Raporlar: eksik türler mevcut',
    ['İş yükü dağılımı', 'Satış ve teklif takibi', 'Tahsilat takibi',
     'Üretim ve stok uyarıları', 'Müşteri talepleri', 'Zaman tasarrufu']
      .every((s) => t.includes(s))
  )
  record('Raporlar: örnek veri uyarısı', t.includes('gerçek işletme performansı değildir'))

  const kpi = await page.evaluate(() => {
    const body = document.body.innerText
    // "%84" gibi hesaplanmamış sabit metrik kalmadı mı
    return {
      hardcoded84: body.includes('%84'),
      hasComputed: /%\d+/.test(body),
      allActiveLie: body.includes('tümü aktif'),
      englishPriority: /\b(high|critical|medium|low)\b/.test(body),
    }
  })
  record('Raporlar: uydurma %84 kaldırıldı', !kpi.hardcoded84)
  record('Raporlar: hesaplanmış oran var', kpi.hasComputed)
  record('Raporlar: "tümü aktif" yanlış ifadesi yok', !kpi.allActiveLie)
  record('İngilizce öncelik etiketi yok', !kpi.englishPriority)

  // ---------- 16. Klavye erişimi (görev satırı) ----------
  await page.goto(BASE + '/?page=tasks', { waitUntil: 'networkidle2' })
  const rowFocusable = await page.evaluate(() => {
    const row = document.querySelector('tbody tr')
    return row ? row.getAttribute('tabindex') === '0' && row.getAttribute('role') === 'button' : false
  })
  record('Görev satırı klavyeyle erişilebilir', rowFocusable)

  // ---------- 17. Filtre butonlarında aria-pressed ----------
  await page.goto(BASE + '/?page=memory', { waitUntil: 'networkidle2' })
  const pressed = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button[aria-pressed]')]
    return btns.length > 0 && btns.some((b) => b.getAttribute('aria-pressed') === 'true')
  })
  record('Filtre butonlarında aria-pressed', pressed)
} catch (err) {
  record('TEST ÇALIŞMASI', false, String(err))
} finally {
  await browser.close()
}

const failed = results.filter((r) => !r.pass)
console.log('\n' + '─'.repeat(70))
console.log(`${results.length} kontrol, ${failed.length} başarısız`)
process.exit(failed.length ? 1 : 0)
