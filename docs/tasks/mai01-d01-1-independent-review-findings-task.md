# MAI-01 D-01.1 — Bağımsız İnceleme Bulguları ve Düzeltme Görevi

**İncelenen dal:** `feature/mai01-d01-approval-and-d011`
**İnceleme başlangıç HEAD'i:** `6625752fcb5206aef113607438ebebe02c856a9e`
**İnceleme sonucu:** `BLOCKED`
**Kapsam:** Yalnızca D-01.1 bağımsız inceleme bulgularının giderilmesi. D-01.2 ve sonraki işler kapsam dışıdır.

## 1. Doğrulanmış olumlu noktalar

- GitHub Actions Run #6 (`50651963166`) başarıyla tamamlanmış; 8 job PASS.
- CI'nın test ettiği `d514f99` commit'i ile `c1b11b7` aynı tree SHA'yı (`1136f22f0ffdfddf1a50cb2fdfd1f2abf8fec1e2)) taşıyor.
- API TypeScript/ESM iskeleti, production mock guard, gerçek HTTP testi ve non-root multi-stage Dockerfile mevcut.
- D-01.1 görev sınırları açık; D-01.2'ye geçiş insan kabulüne bağlanmış.

## 2. Bloklayıcı bulgular

### IR-01 — Tam bağımlılık ağacı için güvenlik taraması eksik

**Kanıt:** `.github/workflows/mai01-d011-api-ci.yml` içindeki `dependency-audit` job yalnızca `npm audit --production` çalıştırıyor. Tamamlama raporu §3.1'de daha önceki tam `npm install` audit çıktısında 12 bulgu (5 moderate, 7 high) olduğunu kaydediyor; bu bulguların güncel lockfile üzerinde kapandığını gösteren yeni tam-audit kanıtı yok.

**Neden bloklayıcı:** D-01.1 görev dosyası secret/dependency tarama eşiklerinin CI'da olmasını ve yüksek/kritik açıkların sessizce geçmemesini şart koşuyor. Yalnızca production bağımlılıklarını taramak, geliştirme/CI bağımlılık ağacındaki yüksek/kritik bulguları görünmez bırakıyor.

**Gerekli düzeltme:** Güncel lockfile üzerinde tam `npm audit` çalıştır; sonuçları raporla. CI'da tüm bağımlılık ağacını tarayan, high/critical bulguları başarısız kılan kontrol ekle. İstisna gerekiyorsa paket, advisory, gerekçe, kapsam ve bitiş/yeniden değerlendirme koşulunu açıkça kaydet; genel sessiz bypass kullanma.

### IR-02 — Mevcut frontend SPA regresyon kontrolleri CI'da yok

**Kanıt:** İncelenen workflow sekiz job'ında yalnızca `business-center-api/` içinde `npm ci`, lint/typecheck/test/build/audit ve Docker işlemleri var. Repo kökündeki mevcut SPA için `npm test` ve `npm run build` çalıştıran bir job görünmüyor. Tamamlama raporunda 73/73 ve build başarısı yerel/tarihsel kanıt olarak belirtilmiş.

**Neden bloklayıcı:** D-01.1 görev dosyasındaki doğrulama ölçütü mevcut SPA testleri ve build'inin gerilememesini istiyor. Bu koruma tekrarlanabilir CI kapısı olarak sağlanmamış.

**Gerekli düzeltme:** Workflow'a repo kökü SPA test ve build job'ı ekle (mevcut proje komutlarını/lockfile'ını esas al). CI çıktısında bu kontrollerin geçtiğini doğrula. Mevcut SPA dosyalarını gereksiz yere değiştirme.

## 3. Dokümantasyon düzeltmesi

### IR-03 — API README güncel uygulamayla çelişiyor

**Kanıt:** `business-center-api/README.md` hâlâ Node 20, `node:20-alpine`, eski `.github/workflows/ci.yml` yolu ve `node --experimental-strip-types --test` komutunu belgeliyor. Gerçek `package.json` Node >=22 ve `tsx src/index.test.ts` kullanıyor; Dockerfile Node 22; etkin workflow repo kökünde `.github/workflows/mai01-d011-api-ci.yml`.

**Gerekli düzeltme:** README'yi gerçek dosya yolları, Node 22, script komutları ve Docker yapılandırmasıyla eşleştir. Bu belge düzeltmesi D-01.1 kapsamındadır.

## 4. İnceleme dışı / not edilen hususlar

- `package.json` içinde `zod` production dependency olarak tanımlı; mevcut `src/index.ts` içinde kullanılmıyor. Docker runtime aşaması `node_modules` kopyalamıyor. Mevcut giriş noktası bu paketi import etmediği için bu incelemede doğrudan çalışma hatası kanıtlanmadı; ileride runtime import eklenirse imajda modül bulunmayacaktır. Ya gereksiz bağımlılığı kaldır ya da runtime bağımlılıklarını production imajına güvenli şekilde dahil et ve Docker smoke test ekle.
- README ve workflow tutarsızlığı IR-03 altında ele alınmalıdır; kozmetik ek düzenleme yapılmamalıdır.
- İmzalı commit/attestation gerekliliği D-01.1 görevinde tanımlı değil; bu incelemede yeni bir kabul koşulu olarak eklenmedi.

## 5. Düzeltme sınırları

- Yalnızca `feature/mai01-d01-approval-and-d011` dalında çalış.
- Sadece IR-01, IR-02 ve IR-03'ü, gerekiyorsa yukarıdaki Docker runtime notunu, en küçük değişiklikle gider.
- D-01.2 tenant şeması, SQL, migration, provisioning veya sonraki D-01 alt işlerine başlama.
- `main`, PR, merge, deployment, gerçek müşteri/Cloudflare/üretim bağlantısı yok.
- Değişikliklerden sonra CI'yı yeniden çalıştır ve gerçek run/job sonuçlarını raporla.
- Sonuç otomatik kabul değildir; düzeltmelerden sonra yeniden bağımsız inceleme ve insan kabulü gerekir.

**Şimdiki karar:** D-01.1 kabul edilmedi; durum `BLOCKED`. D-01.2 başlatılmayacaktır.
