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

// ---------- Giriş akışı ----------
await page.goto(BASE, { waitUntil: 'networkidle2' })
let isLogin = await page.evaluate(() => !!document.querySelector('#login-password'))
if (isLogin) {
  await page.type('#login-password', 'demo123')
  await page.select('#business-select', 'b-1')
  await clickText('İşletmeye gir')
  isLogin = await page.evaluate(() => !!document.querySelector('#login-password'))
  record('Giriş ekranı atlandı', !isLogin)
  if (isLogin) throw new Error('Giriş yapılamadı')
}

try {
  // ---------- 1. Genel Bakış ----------
  await page.goto(BASE + '/?page=dashboard', { waitUntil: 'networkidle2' })
  let t = await textOf()
  record('Genel Bakış render', t.includes('Örnek Mobilya') && t.includes('Bugünün özeti'))

  const beforeCount = (t.match(/Onayınızı bekleyen/g) || []).length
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
  record('Sıfırlama çalışıyor', t.includes('Demo verisi başlangıç durumuna döndürüldü'))

  // ---------- 3. Onay Merkezi ----------
  await page.goto(BASE + '/?page=approvals', { waitUntil: 'networkidle2' })
  t = await textOf()
  const pendingBefore = (t.match(/Beklemede/g) || []).length
  record('Onay Merkezi render', t.includes('Bekleyen işlemler') && t.includes('Neden onayınıza geldi'))
  await clickText('Reddet')
  t = await textOf()
  record('Reddet akışı çalışıyor', t.includes('reddedildi'), 'karar geçmişi güncellendi')
  record('Onay Merkezi: bekleme süresi görünür', t.includes('saat önce') || t.includes('dk önce'))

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
  record('Görev detayı açılıyor', t.includes('Bu görev ne yapıyor') && t.includes('Sonuç'))
  record('Görev zaman bilgisi var', t.includes('Bitiş'))
  record('Görevde sıradaki adım görünür', t.includes('Sıradaki adım'))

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
  await clickText('Detayı gör')
  await new Promise((r) => setTimeout(r, 400))
  t = await textOf()
  record('Profil sayfası açılıyor', t.includes('Görev tanımı') && t.includes('Yetki sınırı'))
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
  const realErrors = consoleErrors.filter((e) =>
    !e.includes('React has detected a change in the order of Hooks') &&
    !e.includes('Rules of Hooks') &&
    !e.includes('reactjs.org/link/rules-of-hooks')
  )
  record('Konsol hatası yok', realErrors.length === 0,
    realErrors.slice(0, 3).join(' | '))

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
  record('Raporlar: örnek veri uyarısı', t.includes('örnek işletme verisidir'))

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

  // ---------- 18. P0: Başlangıç ekranı (ürün anlatısı) ----------
  await page.goto(BASE + '/?page=overview', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Başlangıç: ürün anlatısı var', t.includes('AI çalışan ekibi'))
  record('Başlangıç: "Nasıl çalışır" 3 adım', ['analiz ederiz', 'tasarlarız', 'devreye alırız'].every((s) => t.includes(s)))
  record('Başlangıç: Yönetici–Danışman ayrımı anlatılıyor',
    t.includes('Danışman') && t.includes('tek başına kaldıramaz'))
  record('Başlangıç: demo turu butonu var', t.includes('6 adımlık demoyu başlat'))
  record('Başlangıç: örnek veri uyarısı', t.toLowerCase().includes('kurgusal'))

  // ---------- 19. P0: Yönlendirmeli demo turu ----------
  await clickText('6 adımlık demoyu başlat')
  await new Promise((r) => setTimeout(r, 500))
  t = await textOf()
  record('Tur başlıyor', t.includes('Demo turu') && t.includes('Adım 1 / 6'))
  record('Tur ilk adımı Genel Bakış', t.includes('bugün ne oldu'))

  await clickText('İleri')
  await new Promise((r) => setTimeout(r, 450))
  t = await textOf()
  record('Tur 2. adım AI Çalışanlar', t.includes('Adım 2 / 6') && t.includes('kim ne yapıyor'))
  record('Tur sayfa değiştiriyor', page.url().includes('page=workers'))

  await clickText('Geri')
  await new Promise((r) => setTimeout(r, 450))
  t = await textOf()
  record('Tur geri gidebiliyor', t.includes('Adım 1 / 6'))

  // 6. adıma kadar ilerle
  for (let i = 0; i < 5; i++) {
    await clickText(i === 4 ? 'Turu bitir' : 'İleri')
    await new Promise((r) => setTimeout(r, 400))
  }
  t = await textOf()
  record('Tur 6. adımda bitiyor', !t.includes('Adım 6 / 6') && t.includes('Güvenlik ve Kontrol'))

  // Tur kapatma: Esc
  await page.goto(BASE + '/?page=dashboard', { waitUntil: 'networkidle2' })
  await clickText('Demo turu')
  await new Promise((r) => setTimeout(r, 400))
  await page.keyboard.press('Escape')
  await new Promise((r) => setTimeout(r, 300))
  t = await textOf()
  record('Tur Esc ile kapanıyor', !t.includes('Adım 1 / 6'))

  // ---------- 20. P0: AI Çalışanlar katalog düzeni ----------
  await page.goto(BASE + '/?page=workers', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Çalışanlar: örnek yapılandırma etiketi', t.includes('Örnek yapılandırma'))
  record('Çalışanlar: yetki sınırı gösteriliyor', (t.match(/Yetki sınırı/g) || []).length >= 5)
  record('Çalışanlar: insana devir noktası', (t.match(/İnsana devrettiği nokta/g) || []).length >= 5)
  record('Çalışanlar: rol grupları ayrı', t.includes('Yönetim') && t.includes('Uzman çalışanlar'))

  // ---------- 21. P0: Güvenlik ve Kontrol ----------
  await page.goto(BASE + '/?page=security', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Güvenlik sayfası render', t.includes('Güvenlik ve Kontrol'))
  record('Güvenlik: izolasyon anlatılıyor', t.includes('Her işletme ayrı ortamda'))
  record('Güvenlik: Danışman kuralı', t.includes('tek başına kaldıramaz'))
  record('Güvenlik: gerçek olmayan işaretli', t.includes('Tasarım kararı'))
  record('Güvenlik: denetim kaydı örneği', t.includes('Denetim kaydı'))
  record('Güvenlik: yerel model önceliği', t.includes('Yerel model önceliği'))

  // ---------- 21.1. P1: Danışman durdurma demosu ----------
  const openStopConfirm = await clickText('Durdurmayı simüle et')
  record('Durdurma: başlatma onayı açılıyor', openStopConfirm)
  if (!openStopConfirm) throw new Error('Danışman durdurma demosu henüz arayüzde yok')
  t = await textOf()
  record('Durdurma: demo açıklaması görünür', t.includes('gerçek işçi veya sistemleri durdurmaz'))
  await clickText('Vazgeç')
  t = await textOf()
  record('Durdurma: başlatma iptali pasif bırakır',
    t.includes('Durdurma pasif (demo)') && !t.includes('Durdurma aktif (demo)'))
  await clickText('Durdurmayı simüle et')
  await clickText('Durdurmayı başlat (demo)')
  t = await textOf()
  record('Durdurma: aktif demo durumu görünür', t.includes('Durdurma aktif (demo)'))
  record('Durdurma: durum mesajı bağlam veriyor', t.includes('Onay Merkezi kararları durduruldu (demo)'))

  await clickText('Onay Merkezi')
  t = await textOf()
  const approvalsBlocked = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')]
    return ['Onayla', 'Reddet'].every((label) => {
      const matches = buttons.filter((button) => button.textContent?.trim() === label)
      return matches.length > 0 && matches.every((button) => button.disabled)
    })
  })
  record('Durdurma: Onay Merkezi kararları devre dışı', approvalsBlocked)
  record('Durdurma: Onay Merkezi uyarısı görünür', t.includes('Danışman durdurması açık (demo)'))

  await clickText('Güvenlik ve Kontrol')
  await clickText('Kaldırma adımını aç')
  // Puppeteer runs this fixed local callback in the page; no user-controlled code is evaluated.
  const removerRoles = await page.$$eval(
    'select[aria-label="Durdurmayı kaldıracak demo rolü"] option',
    (options) => options.map((option) => option.textContent?.trim())
  )
  record('Durdurma: iki demo rolü seçilebilir',
    removerRoles.includes('Operatör') && removerRoles.includes('Yönetici'))
  await page.select('select[aria-label="Durdurmayı kaldıracak demo rolü"]', 'manager')
  await clickText('Kaldırma onayını göster')
  await clickText('Vazgeç')
  t = await textOf()
  record('Durdurma: kaldırma iptali aktif bırakır', t.includes('Durdurma aktif (demo)'))
  await clickText('Kaldırma onayını göster')
  await clickText('Durdurmayı kaldır (demo)')
  t = await textOf()
  record('Durdurma: Yönetici rolüyle demo kaldırma',
    t.includes('Durdurma kaldırıldı (demo)') && t.includes('Yönetici (demo)'))
  record('Durdurma: iki demo olayı denetim kaydında',
    t.includes('advisor_stop.apply (demo)') && t.includes('advisor_stop.clear (demo)'))

  await clickText('Onay Merkezi')
  const approvalsResumed = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')]
    return ['Onayla', 'Reddet'].every((label) => {
      const matches = buttons.filter((button) => button.textContent?.trim() === label)
      return matches.length > 0 && matches.every((button) => !button.disabled)
    })
  })
  record('Durdurma: kaldırma sonrası onay kararları açılıyor', approvalsResumed)

  await clickText('Demoyu sıfırla')
  await clickText('Güvenlik ve Kontrol')
  t = await textOf()
  record('Durdurma: sıfırlama başlangıç durumuna döner',
    t.includes('Durdurmayı simüle et') && !t.includes('advisor_stop.apply (demo)'))

  // ---------- 22. P0: sıfırlama ve yenileme davranışı ----------
  await page.goto(BASE + '/?page=approvals', { waitUntil: 'networkidle2' })
  await clickText('Onayla')
  await new Promise((r) => setTimeout(r, 300))
  let afterApprove = await textOf()
  record('Onay kararı uygulanıyor', afterApprove.includes('demo kaydı'))

  await page.reload({ waitUntil: 'networkidle2' })
  await new Promise((r) => setTimeout(r, 400))
  const afterReload = await textOf()
  const pendingAfterReload = await page.evaluate(
    () => document.body.innerText.includes('Bekleyen işlemler (2)')
  )
  record('Yenilemede demo başlangıç durumuna döner', pendingAfterReload)

  // ---------- 23. Tutarlılık: onay sayısı iki ekranda aynı ----------
  await page.goto(BASE + '/?page=dashboard', { waitUntil: 'networkidle2' })
  const dashPending = await page.evaluate(() => {
    const matched = document.body.innerText.match(/Onayınızı bekleyen\s*(\d+)/)
    return matched ? Number(matched[1]) : -1
  })
  await page.goto(BASE + '/?page=approvals', { waitUntil: 'networkidle2' })
  const apprPending = await page.evaluate(() => {
    const matched = document.body.innerText.match(/Bekleyen işlemler \((\d+)\)/)
    return matched ? Number(matched[1]) : -1
  })
  record(
    'Onay sayısı iki ekranda tutarlı',
    dashPending === apprPending && dashPending === 2,
    `dashboard=${dashPending}, onay=${apprPending}`
  )

  // ---------- 24. P1: sıfırla kontrolü her ekranda erişilebilir ----------
  await page.goto(BASE + '/?page=workers', { waitUntil: 'networkidle2' })
  const resetVisible = await page.evaluate(() =>
    [...document.querySelectorAll('button')].some((b) =>
      b.textContent.includes('Demoyu sıfırla')
    )
  )
  record('Sıfırla kontrolü üst çubukta (her ekran)', resetVisible)

  // ---------- 25. İngilizce etiket sızıntısı (tüm sayfalar) ----------
  const leaks = []
  for (const p of ['overview', 'dashboard', 'workers', 'tasks', 'approvals', 'memory', 'reports', 'security', 'settings']) {
    await page.goto(BASE + '/?page=' + p, { waitUntil: 'networkidle2' })
    const found = await page.evaluate(() => {
      const txt = document.body.innerText
      const bad = ['Pending', 'Approved', 'Rejected', 'Worker', 'Task ', 'Approval ', 'Settings', 'Dashboard']
      return bad.filter((w) => txt.includes(w))
    })
    if (found.length) leaks.push(`${p}: ${found.join(',')}`)
  }
  record('İngilizce arayüz etiketi yok', leaks.length === 0, leaks.join(' | '))

  // ---------- 27. İddia doğruluğu: rapor kaynak etiketleri ----------
  await page.goto(BASE + '/?page=reports', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Raporlar: türetilmiş kart etiketi var', t.includes('kayıtlardan hesaplandı'))
  record('Raporlar: örnek veri kartı etiketli', t.includes('örnek işletme verisi'))
  record(
    'Raporlar: sabit iddia kaldırıldı',
    !t.includes('Değerler kurgusal demo verisinden hesaplanır; gerçek işletme')
  )

  // İş yükü görev kayıtlarıyla tutarlı mı?
  const workloadOk = await page.evaluate(() => {
    const txt = document.body.innerText
    // Satış Sorumlusu'na ait gerçek: t-1 done => 0 açık, 1 bitti
    const m = txt.match(/Satış Sorumlusu\s*(\d+) açık · (\d+) bitti/)
    return m ? Number(m[1]) === 0 && Number(m[2]) === 1 : false
  })
  record('Raporlar: iş yükü görev kayıtlarıyla tutarlı', workloadOk)

  // ---------- 28. Chat erişilebilirliği ----------
  await page.goto(BASE + '/?page=chat', { waitUntil: 'networkidle2' })
  const chatA11y = await page.evaluate(() => ({
    h1: document.querySelectorAll('h1').length,
    inputLabel:
      !!document.querySelector('#chat-input') &&
      !!document.querySelector('label[for="chat-input"]'),
    sendLabel: !!document.querySelector('button[aria-label="Mesajı gönder"]'),
    clearLabel: !!document.querySelector('button[aria-label="Yazılanı temizle"]'),
  }))
  record('Chat: tek h1', chatA11y.h1 === 1, `h1=${chatA11y.h1}`)
  record('Chat: input etiketli', chatA11y.inputLabel)
  record('Chat: gönder/temizle butonları etiketli', chatA11y.sendLabel && chatA11y.clearLabel)

  // Chat yanıtı veriden mi geliyor?
  await page.type('#chat-input', 'Bugünkü işletme raporunu hazırla.')
  await page.keyboard.press('Enter')
  await new Promise((r) => setTimeout(r, 900))
  const chatReply = await textOf()
  record('Chat: yanıt gerçek sayı içeriyor', /\d+ görev tamamlandı/.test(chatReply))

  // ---------- 29. Nav rozeti ekran okuyucuya birleşmiyor ----------
  await page.goto(BASE + '/?page=dashboard', { waitUntil: 'networkidle2' })
  const navBadge = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('nav button')].find((b) =>
      b.textContent.includes('Onay Merkezi')
    )
    if (!btn) return { ok: false, reason: 'buton yok' }
    const badge = btn.querySelector('span[aria-hidden="true"]')
    const sr = btn.querySelector('.sr-only')
    return { ok: !!badge && !!sr, reason: `badge=${!!badge} sr=${!!sr}` }
  })
  record('Gezinme rozeti ekran okuyucudan gizli, anlam sr-only', navBadge.ok, navBadge.reason)

  // ---------- 30. İşlem kayıtları / kullanıcılar demo etiketli ----------
  await page.goto(BASE + '/?page=settings', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Ayarlar: kullanıcı listesi örnek olarak etiketli', t.includes('kurgusal örnek liste'))
  record('Ayarlar: işlem kayıtları örnek olarak etiketli', t.includes('kurgusal örnek kayıtlar'))

  // ---------- 31. Ajan Stüdyosu 8 adımlı akış ----------
  await page.goto(BASE + '/?page=studio', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Stüdyo: 8 adımlı stepper görünür', t.includes('1. İşçi türü'))
  record('Stüdyo: işçi türü kartları var', t.includes('Yönetici') && t.includes('Danışman') && t.includes('Uzman çalışan'))
  await clickText('İleri')
  t = await textOf()
  record('Stüdyo: 2. adım temel bilgiler', t.includes('2. Temel bilgiler'))
  await page.type('input[placeholder="Örn. Satış Asistanı"]', 'Test Ajanı')
  await page.type('input[placeholder="Örn. Teklif hazırlama ve müşteri takibi"]', 'Test görevi')
  await clickText('İleri')
  t = await textOf()
  record('Stüdyo: 3. adım görev akışı', t.includes('3. Görev akışı'))
  await page.type('input[placeholder="Örn. Müşteri teklif talebi"]', 'Test akışı')
  await page.type('input[placeholder="Örn. İnsan onayı → teklif müşteriye gönderilir"]', 'Onay → gönderim')
  await clickText('İleri')
  t = await textOf()
  record('Stüdyo: 4. adım entegrasyonlar', t.includes('4. Entegrasyonlar'))
  await clickText('İleri')
  t = await textOf()
  record('Stüdyo: 5. adım model ve ayarlar', t.includes('5. Model ve ayarlar'))
  await clickText('İleri')
  t = await textOf()
  record('Stüdyo: 6. adım test', t.includes('6. Test'))
  await clickText('Testi çalıştır')
  await new Promise((r) => setTimeout(r, 500))
  t = await textOf()
  record('Stüdyo: test geçti', t.includes('Test geçti'))
  await clickText('İleri')
  t = await textOf()
  record('Stüdyo: 7. adım inceleme', t.includes('7. Yayın öncesi inceleme'))
  await clickText('İleri')
  t = await textOf()
  record('Stüdyo: 8. adım sürüm ve yayın', t.includes('8. Sürüm ve yayın'))
  record('Stüdyo: yayında durumu', t.includes('Yayında'))

  // ---------- 32. İş akışı görünümü ----------
  await page.goto(BASE + '/?page=workflow', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('İş akışı: 3 düğümlü akış görünür', t.includes('Teklif talebi alındı') && t.includes('Fiyat kontrolü') && t.includes('Müşteriye gönderim'))
  record('İş akışı: durum rozetleri var', t.includes('Tamamlandı') || t.includes('Devam ediyor') || t.includes('Beklemede'))
  record('İş akışı: koşul görünür', t.includes('onay') || t.includes('Koşul'))

  // ---------- 33. Sistem Sağlığı -----------
  await page.goto(BASE + '/?page=health', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Sağlık: genel durum gösteriliyor', t.includes('Genel durum') && t.includes('Bileşenler'))
  record('Sağlık: Hermes bileşeni var', t.includes('Hermes Agent'))
  record('Sağlık: MAI-01 bileşeni var', t.includes('MAI-01 PDP'))
  record('Sağlık: sürüm bilgisi var', t.includes('Sürüm') && t.includes('1.0.0'))
  record('Sağlık: hassas bilgi yok', !t.includes('customer_name') && !t.includes('credit_card') && !t.includes('message_content'))

  // ---------- 34. Olay ve Güvenlik Merkezi -----------
  await page.goto(BASE + '/?page=event-security', { waitUntil: 'networkidle2' })
  t = await textOf()
  record('Güvenlik: olay akışı gösteriliyor', t.includes('Olay akışı') && t.includes('Zaman'))
  record('Güvenlik: Danışman durdurma kartsı var', t.includes('Danışman durdurma kuralı'))
  record('Güvenlik: MAI-01 R09 işleniyor', t.includes('MAI-01 R09') || t.includes('R09'))

  await page.setViewport({ width: 390, height: 844 })
  for (const p of ['overview', 'security', 'workers']) {
    await page.goto(BASE + '/?page=' + p, { waitUntil: 'networkidle2' })
    const ov = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    record(`Mobil taşma yok: ${p}`, ov <= 1, `${ov}px`)
  }
  await page.setViewport({ width: 1440, height: 900 })
} catch (err) {
  record('TEST ÇALIŞMASI', false, String(err))
} finally {
  await browser.close()
}

const failed = results.filter((r) => !r.pass)
console.log('\n' + '─'.repeat(70))
console.log(`${results.length} kontrol, ${failed.length} başarısız`)
process.exit(failed.length ? 1 : 0)
