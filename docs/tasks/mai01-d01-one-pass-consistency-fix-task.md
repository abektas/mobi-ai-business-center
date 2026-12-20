# MAI-01 D-01 — Tek Geçiş Tutarlılık Düzeltmesi

## Amaç
D-01 onay paketindeki somut çelişkileri tek düzeltme geçişinde gider. Yeni karar veya mimari üretme; asıl projeye odaklan. Bu görev belge tutarlılığıyla sınırlıdır.

## Kaynak
- Başlangıç: `5e8fe01f61694f5461f1d19782502542b96fe41a`
- Önceki dal: `feature/mai01-d01-final-approval-package`
- Öncelikli dosyalar:
  - `docs/architecture/mai01-trusted-server-and-data-architecture.md`
  - `docs/tasks/mai01-d01-implementation-breakdown.md`
  - `docs/tasks/mai01-d01-final-approval-package.md`
  - `docs/tasks/mai01-d01-final-consistency-review-report.md`
  - `docs/tasks/mai01-d01-r12-final-blocker-closure-report.md`

## Tek seferde yapılacak düzeltmeler
1. **Karar 1 / restricted veri:** Restricted içerik müşteri ortamından çıkmaz; yalnız müşteri ortamındaki yerel model kullanılır. Bulut modele istisna ancak ayrı, açık insan kararı VE veri sınıflandırması/politika revizyonuyla mümkündür. Mimari §8/§9, breakdown ve onay paketinde aynı kesinlikte olsun.
2. **Karar 2 / break-glass:** Önceden yetkilendirilmiş insan, MFA, açık gerekçe, dar kapsam, kısa süre, tek kullanım ve değiştirilemez audit şartlarını tutarlı yaz. Mevcut 4 saat TTL ve owner/auditor kayıtlarıyla çelişme; yeni TTL/onay modeli icat etme. Ekran/operasyon ayrıntısı kapsam dışında kalabilir.
3. **Karar 3 / PDP sürümü:** Tenant başına pin, imzalı sürüm/politika manifesti, doğrulama, onaysız otomatik yükseltme yasağı ve uyuşmazlıkta fail-closed hükümlerini koru. Eski “PDP sürüm stratejisi açık karar” kayıtlarını kapat; yalnız operasyon ayrıntıları açık kalsın.
4. **Karar 4 / human_authorities:** Servis hesabı, ajan (Yönetici dahil) veya platform operatörü kendi kendine insan yetkisi oluşturamaz. Yetki önceden yetkilendirilmiş insan tarafından oluşturulmalı; kritik yetki ve Danışman stop kaldırmada MFA/PDP R09 doğrulaması korunmalı. Şema/entegrasyon ayrıntısı D-02/D-04'e kalabilir, temel politika açık karar olarak kalmasın.
5. **Karar 5 / agent_keys:** Rotasyon süresi/penceresi için kanıtsız sabit değer belirleme. Eski “24h” açık karar kayıtlarını, sürenin seçilmediği ve operasyonel parametre olduğu şeklinde düzelt. Revoked semantiğini değiştirme.
6. **Karar 6 / request_hash:** RFC 8785/JCS, canonical UTF-8 byte hash, NFC/NFD normalizasyonu yok ve `1e10 → 10000000000` örneğini aynen koru.
7. **Karar 7 / merkezî-tenant:** Tenant-initiate outbound mTLS, tenant'a bağlı dar kapsamlı/denetlenebilir kanal; merkezî kontrol düzlemi tenant DB'ye bağlanmaz, DB credential almaz, keyfî uzaktan komut çalıştırmaz. Eski protokol seçimi açık kararını kapat; WebSocket seçeneğini yeniden karar konusu yapma.

## Açık kalabilecek konular
- KOBİ iki kişi kuralı / 24 saat itiraz: D-04.
- IdP yokluğunda MFA teknik entegrasyonu: D-02.
- Break-glass ekranı ve operasyonel destek akışı: operasyon/D-02.
- RPO/RTO sayıları, hosting işletimi, VPS/DB maliyeti: operasyon/ürün planlaması.
- PDP yükseltme operasyonu ve sürüm geçmişi saklama süresi: operasyon.
Bu başlıkları karara bağlanmış yedi temel politikayla karıştırma. Onaylı kararları “AÇIK” listelerinde bırakma.

## R12 — aynen korunacak
RFC 8785/JCS örneği ve byte hash; tenant başına zorunlu tenant_id ve tenant_identity FK; migration DOWN PROHIBITED; audit yazımında pg_advisory_xact_lock zorunlu; fail-closed ve tenant izolasyonu hükümleri. R12 kapanmış bulgularını açma veya zayıflatma. Somut çelişki varsa raporla.

## Sınırlar
- Yalnız yukarıdaki belge düzeltmeleri. Yeni karar, gereksinim, mimari, kapsam veya kozmetik yeniden yazım yok.
- Kod/SQL/migration/şema/test kodu/altyapı/Docker/CI-CD/deployment/canlı sistem değişikliği yok.
- D-02…D-08 uygulaması yok. PR/merge/main push yok.
- D-01 insan onayı verme yetkisi yok.

## Tek geçiş ve bitirme kuralı
Yalnız **bir düzeltme geçişi + bir doğrulama geçişi** yap. Son kontrolde yedi kararın izlenebilirliğini, R12 hükümlerini ve kapsam dışı başlıkları doğrula. Yeni veya biçimsel kusur görürsen ikinci düzeltme turu açma; rapora not et. Yalnız yedi karardan biri veya R12 güvenlik hükmü gerçekten ihlal edilmişse BLOCKED de. Aynı bulgu için tekrar tekrar revizyon, alt görev veya karar döngüsü oluşturma.

## Teslim
Mimari, breakdown, onay paketi ve tutarlılık raporunu gerçek duruma göre güncelle. Kısa raporda değişen dosyaları, tek doğrulama sonucunu, R12 kontrolünü ve kalan kapsam dışı işleri belirt.
- `READY_FOR_HUMAN_APPROVAL`: Yedi karar tutarlı ve R12 korunmuşsa.
- `BLOCKED`: Yalnız somut güvenlik/karar çelişkisi giderilemiyorsa.
READY_FOR_HUMAN_APPROVAL, D-01 insan onayı veya D-02 uygulama izni değildir.

**Kabul:** Tek turda yedi karar çelişkisiz; eski açık kayıtlar doğru sınıflandırılmış; R12 hükümleri korunmuş; kapsam dışı konular ayrılmış; iş bitirilmiş olmalı.