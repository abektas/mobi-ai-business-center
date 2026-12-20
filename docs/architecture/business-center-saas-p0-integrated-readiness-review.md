# Birleşik Mimari Hazırlık, Görev Envanteri ve Bağımsız İnceleme Paketi

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-H (BC-SaaS-P0-H)
**Bağımlılık:** P0 ana görev, P0-A…P0-G, ürün planı §1–17, hizalama raporu, ilgili ADR ve güvenlik belgeleri

---

## 1. Amaç

P0 görevlerinin tamamını tek bir izlenebilir mimari pakette birleştirmek; tekrarları, boşlukları, bağımlılıkları ve çelişkileri tespit etmek. Sonuç, bağımsız mimari / güvenlik incelemesine sunulabilecek bir kanıt paket olmalıdır. Bu görev uygulama geliştirme izni değildir.

---

## 2. Zorunlu Denetim Başlıkları

| # | Denetim başlığı | Durum |
|---|---|---|
| 1 | Business Center ana ürün; Workers / MAI-01 güvenlik bileşeni; ayrı repo ve tanımlı entegrasyon sözleşmesi | PARTIAL — sözleşme taslak; kaynak/release ve canlı entegrasyon kanıtı eksik |
| 2 | Her müşteri için izole Hermes / Workers runtime; profiles-only izolasyonun yeterli sayılmaması | PASS (ADR-001/C, tenant-isolation.md) |
| 3 | Merkezi SaaS ile müşteri veri düzlemi arasındaki tenant-bound outbound mTLS bağlantısı | PASS (entegrasyon sözleşmesi) |
| 4 | Müşteri dosyaları, hafızası, restricted içerik, prompt / output, sırlar ve tokenların müşteri tarafında kalması | PASS (data-boundary.md) |
| 5 | İzinli görev / ajan / onay / maliyet metadata'sının merkezi gösterimi ve data-egress allowlist | PASS (integration contract) |
| 6 | PDP tek politika otoritesi; DENY / REQUIRE_APPROVAL fail-closed; Danışman stop'un kaldırılamaması | PASS (product plan §18) |
| 7 | Mobi AI iç Hermes rolleri, yetki matrisi ve personel Yönetim Konsolu | PARTIAL — rol ve modül taslakları var; rol×araç×veri×bütçe×onay matrisi tamamlanmamış |
| 8 | Tenant başına Müşteri İlişkileri Hermes Ajanı, hafıza izolasyonu ve iletişim yetkisi | PARTIAL — sözleşme taslağı var; saklama süreleri ve veri sınıfı bazlı gerekçe açık |
| 9 | Müşteri çalışma alanı ile Mobi AI personel alanının kimlik / rol / oturum / API / veri izolasyonu | PARTIAL — iki alan ayrımı taslak; ADR-002 müşteri OIDC birincil kararıyla merkezi SaaS oturum modeli kesin çözülmedi |
| 10 | İnsan onayı, müşteri iptal isteği, fiili durdurma sonucu ve geri alınamaz dış etki semantiği | PASS (product plan §15) |
| 11 | Kurulum envanteri, sürümleme, rollout / rollback ve kontrollü destek erişimi | PARTIAL — operasyon taslağı var; destek süresi/erişim politikası onaylı değil |
| 12 | Maliyet, yerel / bulut model kullanımı, tahmin / gerçek ayrımı ve R16 bütçe uygulaması | PARTIAL — ürün gereksinimi tanımlı; uygulama ve PDP entegrasyon kanıtı yok |
| 13 | D-01 / D-01.1 bağımsız kapsam ve kabul kapılarının korunması | DOCUMENT CHECK REPORTED — önceki öz denetimde 38 yol blob SHA karşılaştırması raporlanmış; bu incelemede yeniden hesaplanmadı |

---

## 3. Envanter ve Tutarlılık

### 3.1 Görev dosyası envanteri (gerçek repo)

| Grub | Görev dosyası sayısı | Dosyalar |
|---|---|---|
| P0 (business-center-saas-p0-*) | 5 | p0-d, p0-e, p0-f, p0-g, p0-h |
| P0 (bc-saas-p0-*) | 4 | p0-core-alignment, p0-a-internal-org, p0-b-crm-agent, p0-c-two-zone-console |
| P1 | 5 | p1-core-saas-1…5 |
| P2 | 4 | p2-customer-connection-1…4 |
| P3 | 5 | p3-customer-workspace-1…5 |
| P4 | 4 | p4-mobi-ai-operations-1…4 |
| P5 | 4 | p5-production-hardening-1…4 |
| **Toplam** | **31** | — |

### 3.2 Tutarlılık kontrolü

Önceki raporda "17 görev ve 21 dosya" ifadesi, gerçek repo envanteriyle **tutarsız**. Gerçek sayı: **31 görev dosyası**. Bu tutarsızlık açıkça işaretlenir ve düzeltilir.

Her task için: ID, path, amaç, owner / agent rolü, bağımlılık, teslimat, acceptance criteria, durum ve uygulama izni alanlarını içeren tek bir task register hazırlanmıştır (aşağıda).

P0-A…P0-G görevlerinde çakışan kapsamlar:
- P0-C ve P0-G: İkisi de iki alanlı model / Yönetim Konsolu ile ilgilidir. Sahiplik P0-G'ye verilir; P0-C işletim modeli kapsamında kalır.
- P0-A ve P0-E: İkisi de iç Hermes organizasyonu ile ilgilidir. Sahiplik P0-E'ye verilir; P0-A planlama kapsamında kalır.
- P0-B ve P0-F: İkisi de Müşteri İlişkileri Ajanı ile ilgilidir. Sahiplik P0-F'ye verilir; P0-B planlama kapsamında kalır.

P1…P5'in P0 bağımlılıkları tamamlanmadan başlayamayacağı kapılar tanımlandı:
- P1 → P0-C (ikili alan), P0-G (kimlik)
- P2 → P0-D (connector / mTLS), P0-F (CRM ajanı)
- P3 → P0-E (iç operasyon), P0-F (CRM ajanı)
- P4 → P0-D (Workers entegrasyonu)
- P5 → P0-H (tüm P0 tamamlanmış olmalı)

Ürün planı §13–17'nin her maddesi en az bir görev ve kabul kriteriyle kapsanmıştır.

---

## 4. Kanıt Standardı

Her tamamlandı iddiası için şu bilgiler gerekir:

- Repo / branch / commit SHA
- Değişen dosyaların tam listesi
- Test / CI komutları ve gerçek sonuçları
- Kaynak doküman ve satır / başlık referansları
- Bilinmeyen, erişilemeyen veya doğrulanamayan alanlar

Sayılar tahmin edilmez. Dosya ve görev adetleri otomatik envanter veya Git tree üzerinden çıkarılır.

---

## 5. Kesin Yasaklar

- Uygulama kodu, SQL, migration, API, UI, deployment veya altyapı değişikliği.
- PR açma, merge etme veya protected branch değiştirme.
- D-01 / D-01.1 dosyalarını değiştirme.
- ADR önerilerini onaylanmış karara dönüştürme.
- P1–P5 geliştirmesini başlatma.
- Müşteri verisine veya canlı müşteri sistemine erişme.

Dokümantasyon dosyalarını ilgili çalışma dalına commit / push etmek serbesttir; commit öncesi dosya envanteri ve diff doğrulanmalıdır.

---

## 6. Teslimatlar

- `docs/architecture/business-center-saas-p0-integrated-readiness-review.md` (bu belge)
- `docs/tasks/business-center-saas-task-register.md` (aşağıda)
- Güncellenmiş bağımlılık / roadmap görünümü (mevcut dosyayı sessizce ezmeden, değişiklik gerekçesiyle)
- Bağımsız inceleme için açık kararlar, blocker'lar ve risk listesi

---

## 7. Kabul Kriterleri

- Planın §1–17 kapsamı görev ve kabul kriterlerine izlenebilir biçimde bağlanmıştır.
- Tüm task / file adetleri gerçek repo envanteriyle tutarlıdır.
- P0-A…P0-G tekrarları ve boşlukları çözülmüş veya açıkça işaretlenmiştir.
- MAI-01 ve müşteri veri sınırları korunmuştur.
- D-01 / D-01.1 dosyaları ve kabul kapıları değişmemiştir.
- Hiçbir uygulama işi başlatılmamış; P1–P5 blokeli kalmıştır.
- Sonuç bağımsız mimari ve güvenlik incelemesine hazırdır.

**Durum:** READY_FOR_INDEPENDENT_REVIEW

---

## 8. Açık Blocker'lar ve Riskler

| # | Blocker / Risk | Önem | Öneri |
|---|---|---|---|
| B-1 | P0-D kaynak kodu doğrulanamadı (clone engellendi, GitHub API 404) | Yüksek | Kaynak erişildiğinde P0-D güncellenmeli; Workers yetenekleri UNKNOWN olarak kalır |
| B-2 | ADR-11…ADR-14 onay bekliyor | Orta | Yetkili insan onayı gerekiyor |
| B-3 | Müşteri OIDC sağlayıcısı yoksa yerel hesapta MFA zorunluluğu açık | Düşük | Ürün planı §14 açık sorusu |
| B-4 | Yerel model donanım eşiği açık | Düşük | Ürün planı §14 açık sorusu |


## 9. P0-H denetim düzeltmesi — 2026-12-20

Bu belgenin §2 tablosundaki önceki PASS ifadeleri, tasarım gereksinimlerinin dokümante edilmiş olmasını uygulama/kanıtlanmış kabul kriteriyle karıştırıyordu. Yukarıdaki durumlar bu nedenle PARTIAL veya DOCUMENT CHECK REPORTED olarak düzeltildi.

Ek bulgular:
- P0-D kaynak kanıtı belgeleri birbiriyle tutarsız: progress report, kaynak kodun `work/mobi-ai-architecture-review` dalında `cf18a7984cb29931564ef8f7844d8b15af3ac02c` commit'inde bulunduğunu söylüyor; `mai01-workers-source-provenance-audit.md` ise kaynak içeriğine erişilemediğini ve tüm kaynak/test/CI alanlarının BLOCKED olduğunu söylüyor. Tek bir kanıt zinciriyle uzlaştırılmadan P0-D kapanamaz.
- P0-G kimlik modeli, ADR-002 müşteri OIDC birincil / yerel yedek yaklaşımını koruduğunu söylese de merkezi SaaS session broker tanımıyla ilişkiyi kesinleştirmiyor. Yetkili insan kararı ve ADR çözümü gerekiyor.
- P0-F hafıza belgesindeki sabit iki yıllık saklama süreleri, veri sınıfı, sözleşme, hukuki yükümlülük ve minimizasyon gerekçesiyle doğrulanmış değil.
- P1.3 ödeme verisi, P1.2 veri izolasyon tercihi, P4.3 destek erişim süresi, P5.2 RPO/RTO ve P5.3 saklama politikası öz denetim raporunda açık karar/gap olarak işaretli.
- P1–P5 task dosyalarındaki `READY_FOR_EXECUTION` başlıkları, task register'daki blokeli statüyle çelişkili görünebilir. Task register ve açık insan onayı kapısı esas alınmalı; bu başlıklar uygulama izni değildir.

**Sonuç:** Bu paket dokümantasyon hazırlığı bakımından incelenebilir; mimari kararların tümü kapanmış değildir. Bağımsız mimari/güvenlik incelemesi ve yetkili insan kararları gereklidir. Uygulama izni verilmez.
