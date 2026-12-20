# Hermes Görevi — BC-SaaS P0-A İç Hermes Organizasyonu ve Yetki Matrisi

**Görev ID:** BC-SaaS-P0-A
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Ana plan:** docs/architecture/business-center-saas-product-plan.md (§13)
**Bağımlılık:** Ürün planı §13 ve mevcut platform/security belgeleri. P0 ana hizalama raporu referans girdisidir; P0 kapanışına bağımlı değildir.

## Amaç

İç Hermes organizasyonunun 5 rolünün (Yönetici, Ürün/Yazılım, Operasyon, Araştırma/İş Geliştirme, Danışman) görev, araç, hafıza, bütçe ve insan onay sınırlarını tanımlamak.

## Kapsam

- Yönetici Hermes: koordinasyon; politika/insan yetkisi yok
- Ürün ve Yazılım Hermes: GitHub görevleri, dokümantasyon, test/kanıt ve release hazırlığı
- Operasyon Hermes: onboarding, kurulum/sürüm/sağlık, destek ve servis talepleri
- Araştırma ve İş Geliştirme Hermes: pazar ve fırsat araştırması
- Danışman Hermes: MAI-01 bağımsız güvenlik/politika kontrolü ve stop
- İç ajanların müşteri ortamlarına erişimi sınırlı, tenant-bound ve denetlenebilir
- Kimlik, profil, araç izinleri, hafıza, sırlar, bütçe, görev kapsamı ve audit ayrımı

## Kapsam dışı

- D-01 / D-01.1 dosyaları, görevleri, kabul kriterleri veya CI iş akışlarının değiştirilmesi
- Uygulama kodu, SQL migration, API endpoint, UI, deployment veya altyapı değişikliği
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı ve dokümantasyon)

## Dosya alanı

- `docs/architecture/business-center-saas-alignment-report.md` (ADR-12 bölümüne eklenecek)

## Bağımlılıklar

- Ürün planı §13; `platform-architecture.md`; `security-threat-model.md`
- `platform-architecture.md` §13 (iç operasyon)
- `security-threat-model.md` (Danışman stop, onay semantiği)

## Test / Kanıt

- 5 iç Hermes rolü tanımlanmış
- Her rol için görev, araç, hafıza, bütçe ve insan onay sınırı belirlenmiş
- İç ajanın müşteri ortamlarına erişimi sınırlı, tenant-bound ve denetlenebilir
- Kritik değişiklik, yayınlama, harcama ve müşteri verisine erişim MAI-01 ve insan onayına tabi

## Kabul kriteri

- İç Hermes organizasyon şeması ve yetki matrisi yazılmış
- Her rolün görev, araç, hafıza, bütçe ve insan onay sınırları tanımlanmış
- D-01 ve D-01.1 dosyalarında değişiklik yok
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
