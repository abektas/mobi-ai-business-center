# Hermes Görevi — BC-SaaS P1.3 Tenant Onboarding, Lisans, Hesap Yönetimi

**Görev ID:** BC-SaaS-P1.3
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** P1.1, `data-model.md` kontrol şeması (`customer`, `installation`, `license`, `support_grant`), P0

## Amaç

Müşteri tenant kaydı, lisans planı, kredi kartı/faturalama meta verisi, hesap durumu (active/suspended/offboarding/closed) yönetimini ekle.

## Kapsam

- Müşteri tenant kaydı
- Lisans planı ve kredi kartı/faturalama meta verisi
- Hesap durumu yönetimi (active/suspended/offboarding/closed)
- Süresi dolan lisans → erişim kısıtlaması

## Kapsam dışı

- Müşteri veritabanı şeması (tenant data plane)
- Hermes kurulumu
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/onboarding/` — tenant kayıt akışı
- `src/billing/` — lisans ve faturalama meta verisi

## Bağımlılıklar

- P1.1 (kimlik, rol)
- `data-model.md` §1: kontrol düzlemi şeması (`customer`, `installation`, `license`, `support_grant`)

## Test / Kanıt

- Tenant oluşturma testi
- Lisans süresi dolduğunda erişim kısıtlaması testi
- Offboarding durumunda veri erişimi kapanır testi

## Kabul kriteri

- Süresi dolan lisans → erişim reddedilir
- Offboarding → veri erişimi kapanır
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
