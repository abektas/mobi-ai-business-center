# MAI-01 — D-01 İnsan Onayı ve D-01.1 Uygulama Görevi

**Repo:** `abektas/mobi-ai-business-center`
**Dal:** `feature/mai01-d01-approval-and-d011`
**Onay dayanağı:** Kullanıcının 2026-12-20 tarihli açık beyanı: “D1 onayını veriyorum devam et.”
**Önceki kritik yol raporu:** `docs/tasks/mai01-main-project-critical-path-report.md` (commit `763d9a94d4f381af69525fe5df553add148587d6`)

## 1. İnsan kararı kaydı

**D-01 tasarım onayı: VERİLDİ.**

Bu karar, MAI-01 D-01 tasarım paketinin insan tarafından onaylandığını kaydeder. Önceki `READY_FOR_HUMAN_APPROVAL` durumu bu karar itibarıyla kapanmıştır.

**Uygulama kapsamı:** İlk olarak yalnızca **D-01.1 — Proje İskeleti, Config ve CI/CD** yürütülecektir. D-01.1 teslimi incelenip kabul edilmeden D-01.2…D-01.13 görevlerine geçilmez.

**Açıkça verilmemiş izinler:**
- D-02…D-08 için uygulama izni verilmemiştir.
- `main` dalına yazma, PR açma, merge veya canlı deployment izni verilmemiştir.
- Müşteri ortamına, gerçek Cloudflare hesabına veya üretim sırlarına erişim izni verilmemiştir.
- D-01 onayı, mevcut MAI-01 kararlarını değiştirme veya yeni politika/yetki icat etme yetkisi vermez.

## 2. Hermes görevi — D-01.1

D-01.1'i mevcut repository üzerinde uygula. Önce D-01 onay paketi, mimari sözleşmeler ve kritik yol raporunu oku; bunlar arasında çelişki veya açık teknoloji seçimi varsa varsayım yapma. Sadece D-01.1 için zorunlu en küçük kararı verilebiliyorsa gerekçesini belgeleyip ilerle; aksi durumda ilgili alt işi `BLOCKED` olarak raporla.

### Kapsam
1. API/servis için ayrı `business-center-api/` proje iskeleti oluştur; mevcut frontend SPA'yı bozma.
2. Node.js 22 + TypeScript ESM çalışma temelini kur.
3. Lint, typecheck, unit test ve build komutlarını tanımla.
4. GitHub Actions CI: lint, typecheck, test, build; bağımlılık ve secret taraması.
5. Docker için multi-stage, non-root imaj temelini hazırla. Güvenli ve desteklenen taban imaj seçimini belgele.
6. Üretim ortamında mock PDP kullanımını kesin olarak engelleyen build/start guard ekle. `NODE_ENV=production` iken mock PDP etkinleştirilirse süreç/build başarısız olmalı.
7. Secret tarama ve dependency audit eşiklerini CI'ya ekle; yüksek/kritik açıklar sessizce geçmemeli.
8. Kurulum ve geliştirme talimatlarını kısa README ile belgele.

### Sınırlar
- D-01.2 kapsamındaki veritabanı şeması/migration veya tenant provisioning uygulamasına başlama.
- D-01.3…D-01.13 kapsamındaki kimlik, gateway, PDP entegrasyonu, görev/onay API'si, Danışman stop, audit, Vault, gözlemlenebilirlik, güvenlik sertleştirme ve dağıtım otomasyonunu uygulama.
- Gerçek kimlik bilgisi, gerçek müşteri verisi, gerçek Cloudflare, canlı servis veya dış sisteme bağlantı kullanma.
- Mock servisler yalnızca test/geliştirme sınırında kalmalı; production fallback oluşturma.
- Onaylı MAI-01/R12 hükümlerini aynen koru. Özellikle tenant izolasyonu, fail-closed, RFC 8785/JCS, migration DOWN yasağı ve audit kilidi hükümlerini gevşetme.
- D-02…D-08'e geçme; bu görev bunlar için yetki değildir.

### Doğrulama
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` başarılı olmalı.
- Docker image build edilmeli; container non-root kullanıcıyla çalışmalı.
- Production + mock PDP kombinasyonu negatif testle reddedilmeli.
- Secret/dependency taraması çalışmalı ve sonuçlar raporlanmalı.
- Mevcut SPA testleri ve build'i gerilememeli.
- Test çıktıları gerçek çalıştırmadan raporlanmalı; çalıştırılmayan kontrol başarılı gösterilmemeli.

### Teslim
- Yalnızca bu dalda çalış.
- Değişiklikleri commit ve bu dala push et; PR/merge/main yok.
- `docs/tasks/mai01-d01-1-completion-report.md` oluştur: değişen dosyalar, mimari kararlar, gerçek komut/test çıktıları, bilinen riskler ve sonraki bağımlı görev.
- Tek uygulama turu ve tek doğrulama turu yap; kozmetik döngü başlatma.
- Son durum: `READY_FOR_INDEPENDENT_REVIEW` veya `BLOCKED`.
