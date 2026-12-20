# P0-H — Birleşik Mimari Hazırlık, Görev Envanteri ve Bağımsız İnceleme Paketi

**Görev ID:** BC-SaaS-P0-H  
**Öncelik:** P0 — P0 kapanış kapısı  
**Durum:** READY_FOR_HERMES  
**Bağımlılıklar:** P0 ana görev, P0-A…P0-G, ürün planı §1–17, hizalama raporu, ilgili ADR ve güvenlik belgeleri.

## 1. Amaç

P0 görevlerinin tamamını tek bir izlenebilir mimari pakette birleştir; tekrarları, boşlukları, bağımlılıkları ve çelişkileri tespit et. Sonuç, bağımsız mimari/güvenlik incelemesine sunulabilecek bir kanıt paketi olmalıdır. Bu görev uygulama geliştirme izni değildir.

## 2. Zorunlu denetim başlıkları

1. Business Center ana ürün; Workers/MAI-01 güvenlik bileşeni; ayrı repo ve tanımlı entegrasyon sözleşmesi.
2. Her müşteri için izole Hermes/Workers runtime; profiles-only izolasyonun yeterli sayılmaması.
3. Merkezi SaaS ile müşteri veri düzlemi arasındaki tenant-bound outbound mTLS bağlantısı.
4. Müşteri dosyaları, hafızası, restricted içerik, prompt/output, sırlar ve tokenların müşteri tarafında kalması.
5. İzinli görev/ajan/onay/maliyet metadata'sının merkezi gösterimi ve data-egress allowlist.
6. PDP tek politika otoritesi; DENY/REQUIRE_APPROVAL fail-closed; Danışman stop'un kaldırılamaması.
7. Mobi AI iç Hermes rolleri, yetki matrisi ve personel Yönetim Konsolu.
8. Tenant başına Müşteri İlişkileri Hermes Ajanı, hafıza izolasyonu ve iletişim yetkisi.
9. Müşteri çalışma alanı ile Mobi AI personel alanının kimlik/rol/oturum/API/veri izolasyonu.
10. İnsan onayı, müşteri iptal isteği, fiili durdurma sonucu ve geri alınamaz dış etki semantiği.
11. Kurulum envanteri, sürümleme, rollout/rollback ve kontrollü destek erişimi.
12. Maliyet, yerel/bulut model kullanımı, tahmin/gerçek ayrımı ve R16 bütçe uygulaması.
13. D-01/D-01.1 bağımsız kapsam ve kabul kapılarının korunması.

## 3. Envanter ve tutarlılık

- Ürün planı, hizalama raporu, P0 ana görev, P0-A…P0-G ve P1…P5 görev dosyalarının gerçek repo envanterini çıkar.
- Dosya sayısı, görev sayısı ve raporda beyan edilen sayıların birebir tutarlı olduğunu kanıtla.
- Önceki rapordaki 17/22 görev ve 21 dosya sayısı tutarsızlığını yeniden kontrol et; mevcut gerçek dosya listesiyle açıklığa kavuştur.
- Her task için ID, path, amaç, owner/agent role, bağımlılık, teslimat, acceptance criteria, durum ve uygulama izni alanlarını içeren tek bir task register hazırla.
- P0-A…P0-G görevlerinde çakışan kapsamları belirle; tek sahiplik ve bağımlılık öner.
- P1…P5'in P0 bağımlılıkları tamamlanmadan başlayamayacağı kapıları tanımla.
- Ürün planı §13–17'nin her maddesinin en az bir görev ve kabul kriteriyle kapsandığını doğrula.

## 4. Kanıt standardı

Her tamamlandı iddiası için:
- Repo/branch/commit SHA.
- Değişen dosyaların tam listesi.
- Test/CI komutları ve gerçek sonuçları.
- Kaynak doküman ve satır/başlık referansları.
- Bilinmeyen, erişilemeyen veya doğrulanamayan alanlar.

Sayıları tahmin etme. Dosya ve görev adetlerini otomatik envanter veya Git tree üzerinden çıkar.

## 5. Kesin yasaklar

- Uygulama kodu, SQL, migration, API, UI, deployment veya altyapı değişikliği.
- PR açma, merge etme veya protected branch değiştirme.
- D-01/D-01.1 dosyalarını değiştirme.
- ADR önerilerini onaylanmış karara dönüştürme.
- P1–P5 geliştirmesini başlatma.
- Müşteri verisine veya canlı müşteri sistemine erişme.

Dokümantasyon dosyalarını ilgili çalışma dalına commit/push etmek serbesttir; commit öncesi dosya envanteri ve diff doğrulanmalıdır.

## 6. Teslimatlar

- `docs/architecture/business-center-saas-p0-integrated-readiness-review.md`
- `docs/tasks/business-center-saas-task-register.md`
- Güncellenmiş bağımlılık/roadmap görünümü (mevcut dosyayı sessizce ezmeden, değişiklik gerekçesiyle).
- Bağımsız inceleme için açık kararlar, blocker'lar ve risk listesi.

## 7. Kabul kriterleri

- Planın §1–17 kapsamı görev ve kabul kriterlerine izlenebilir biçimde bağlanmıştır.
- Tüm task/file adetleri gerçek repo envanteriyle tutarlıdır.
- P0-A…P0-G tekrarları ve boşlukları çözülmüş veya açıkça işaretlenmiştir.
- MAI-01 ve müşteri veri sınırları korunmuştur.
- D-01/D-01.1 dosyaları ve kabul kapıları değişmemiştir.
- Hiçbir uygulama işi başlatılmamış; P1–P5 blokeli kalmıştır.
- Sonuç bağımsız mimari ve güvenlik incelemesine hazırdır.