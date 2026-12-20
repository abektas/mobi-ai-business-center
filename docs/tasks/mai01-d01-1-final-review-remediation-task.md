# MAI-01 D-01.1 — Son İnceleme Bulguları Düzeltme Görevi

**Repo:** `abektas/mobi-ai-business-center`  
**Dal:** `feature/mai01-d01-approval-and-d011`  
**Başlangıç noktası:** Mevcut dal HEAD'i (D-01.1 düzeltme teslimi)  
**Durum:** `READY_FOR_HERMES`  
**Amaç:** D-01.1 bağımsız incelemesinde kalan teknik ve kanıt eksiklerini kapatmak.

## 1. Yetki ve sınırlar

Bu görev, yalnızca D-01.1 inceleme bulgularının giderilmesi için verilmiştir.

- Yalnızca mevcut dalda çalış; commit ve aynı dala push et.
- `main`, PR, merge ve deployment yok.
- D-01.2 veya D-01.3…D-01.13 başlatma.
- D-02…D-08'e geçme.
- Frontend SPA'yı ve D-01.1 kapsamı dışındaki dosyaları değiştirme.
- Gerçek müşteri verisi, üretim sırrı, canlı servis veya gerçek Cloudflare bağlantısı kullanma.
- MAI-01 kararlarını ve R12 hükümlerini gevşetme.
- Teknoloji/bağımlılık yükseltmesi breaking change veya mimari karar gerektiriyorsa varsayım yapma; ilgili maddeyi `BLOCKED` olarak raporla.

## 2. Zorunlu düzeltmeler

### A. CI test/build sıralaması
- `business-center-api/.github/workflows/ci.yml` içindeki test job'u, `dist/index.js` kullanan testlerden önce `npm run build` çalıştırmalı.
- Testler temiz GitHub runner ortamında, başka job'un artefaktına veya önceden var olan `dist/` klasörüne bağımlı olmadan çalışmalı.
- Gerekirse test ve build adımlarını tek job'da doğru sıraya al; en küçük güvenilir çözümü seç.
- Workflow YAML ve komut yollarını doğrula.

### B. Production başlatma testinin gerçek doğrulaması
- “Production without MOCK_PDP starts successfully” testi yalnızca bekleme ve süreç öldürme yapmamalı.
- Sunucunun gerçekten dinlemeye başladığını ve beklenen health/HTTP yanıtını verdiğini doğrula.
- Test sonunda child process ve açılan kaynaklar her koşulda kapatılmalı; timeout/hata durumları test başarısızlığı üretmeli.
- Mock guard negatif testi `NODE_ENV=production MOCK_PDP=true` durumunda exit code 1 ve beklenen hata kanıtını doğrulamaya devam etmeli.

### C. Dependency audit / Zod güvenlik bulgusu
- Önce güncel `npm audit --json` ve ilgili advisory bilgisini doğrula.
- Etkilenen Zod sürüm aralığını, kullanılan API uyumluluğunu ve uygulanabilir güvenli sürümü belirle.
- Güvenli, uyumlu ve testlerle doğrulanabilir yükseltme mümkünse package.json ve lockfile'ı birlikte güncelle.
- `npm audit fix --force` kullanma; major/breaking değişikliği onaysız yapma.
- Uyumlu düzeltme mümkün değilse açığı sessizce bastırma, audit eşiğini gevşetme veya CI adımını kaldırma. Tam advisory, etki, seçenekler ve neden engellendiğini raporla; bu durumda görev `BLOCKED` kalır.
- CI'daki dependency audit gerçek sonucu üretmeli ve yüksek/kritik bulguları başarısız saymalı.

### D. GitHub Actions kanıtı
- Düzeltmeleri push ettikten sonra bu dal için gerçek `push` workflow çalışmasını doğrula.
- Lint, typecheck, test, build, secret scan, dependency audit, Docker build ve mock guard kontrollerinin sonuçlarını ayrı ayrı raporla.
- Bir workflow/job çalışmadıysa veya sonuç alınamadıysa PASS yazma.
- CI başarısızsa nedenini gider; kapsam dışı bir karar gerekiyorsa `BLOCKED` raporla.

### E. Tamamlama raporunun doğruluğu
- `docs/tasks/mai01-d01-1-completion-report.md` dosyasını son gerçek durumla güncelle.
- Tarih, son teslim commit SHA'sı, Node.js sürümü, test komutları ve audit bulguları doğru olmalı.
- Eski/çelişkili komut çıktıları ve artık geçerli olmayan PASS iddialarını kaldır veya tarihsel olarak açıkça işaretle.
- Gerçek komut çıktıları ile GitHub Actions run bağlantılarını ekle.
- Yerel çalıştırma ile CI çalıştırmasını birbirinden ayır.

## 3. Kabul ölçütleri

Aşağıdakilerin tamamı kanıtlanmadan `READY_FOR_INDEPENDENT_REVIEW` yazma:

1. Test job'u temiz runner'da build/test sırasını doğru uygular.
2. Production sunucu başlatma testi gerçek HTTP yanıtını doğrular ve child process'i güvenli kapatır.
3. Zod/dependency audit bulgusu güvenli şekilde çözülmüş ve audit temizdir; aksi durumda açıkça `BLOCKED`.
4. GitHub Actions push run'ı mevcut son commit için tamamlanmıştır.
5. Gerekli CI job'larının tümü başarılıdır; secret scan ve Docker build dahil.
6. Tamamlama raporundaki commit SHA ve tarih son gerçek teslimle eşleşir.
7. Frontend SPA'da değişiklik/regresyon yoktur; mümkün değilse çalıştırılmayan kontroller açıkça belirtilir.

## 4. Teslim

- Değişiklikleri yalnızca bu dala commit/push et.
- `docs/tasks/mai01-d01-1-completion-report.md` dosyasını güncelle.
- Bu görev dosyasına yapılanları, commit SHA'yı, workflow run URL'sini ve kalan riskleri ekle.
- Son durum yalnızca `READY_FOR_INDEPENDENT_REVIEW` veya `BLOCKED` olabilir.
- D-01.2'ye geçme; bağımsız inceleme ve ayrı insan kabulü bekle.
