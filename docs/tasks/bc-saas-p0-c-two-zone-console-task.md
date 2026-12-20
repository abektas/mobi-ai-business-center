# Hermes Görevi — BC-SaaS P0-C İki Alanlı SaaS Yönetim Modeli

**Görev ID:** BC-SaaS-P0-C
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Ana plan:** docs/architecture/business-center-saas-product-plan.md (§13.2, §14)
**Bağımlılık:** Ürün planı §2–§5, §9, §13–14 ve mevcut ADR/security belgeleri. P0 ana hizalama raporu referans girdisidir; P0 kapanışına bağımlı değildir.

## Amaç

Mobi AI Yönetim Konsolu ile müşteri çalışma alanının rol, veri ve erişim sınırlarını tanımlamak. İki alanlı modelde rol, API, veri ve oturum sınırları ayrıdır; Mobi AI personel rolü müşteri rolüyle birleştirilmez.

## Kapsam

- Mobi AI Yönetim Konsolu: yalnızca yetkili Mobi AI personeli; SaaS health, tenant onboarding, müşteri Hermes envanteri, iç ajan görevleri, GitHub/CI kanıtları, destek, sürüm, maliyet ve audit
- Müşteri çalışma alanı: yalnızca ilgili tenant; dijital çalışanlar, görevler, izinli sonuçlar, onaylar, maliyet, raporlar ve servis talepleri
- Rol, API, veri ve oturum sınırları ayrıdır
- Yönetim Konsolu keyfi shell, terminal, müşteri DB erişimi veya remote command sağlamaz

## Kapsam dışı

- D-01 / D-01.1 dosyaları, görevleri, kabul kriterleri veya CI iş akışlarının değiştirilmesi
- Uygulama kodu, SQL migration, API endpoint, UI, deployment veya altyapı değişikliği
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı ve dokümantasyon)

## Dosya alanı

- `docs/architecture/business-center-saas-alignment-report.md` (ADR-14 bölümüne eklenecek)

## Bağımlilikler

- Ürün planı §2–§5, §9, §13–14; `platform-architecture.md`; `security-threat-model.md`
- `platform-architecture.md` §9 (Mobi AI operasyon alanı)
- `security-threat-model.md` (tenant izolasyon, PDP)

## Test / Kanıt

- Yönetim Konsolu ve müşteri çalışma alanı ayrı roller/izin/veri erişim sınırlarına sahiptir
- Mobi AI personel rolü müşteri rolüyle birleştirilmez
- Yönetim Konsolu keyfi shell, terminal, müşteri DB erişimi veya remote command sağlamaz

## Kabul kriteri

- İki konsol alanının kimlik/rol/veri izolasyonu ve test senaryoları tanımlanmış
- D-01 ve D-01.1 dosyalarında değişiklik yok
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
