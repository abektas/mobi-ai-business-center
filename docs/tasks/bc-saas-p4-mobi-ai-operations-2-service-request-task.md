# Hermes Görevi — BC-SaaS P4.2 Müşteri İçin Ajan Kurulum/Değişiklik Talebi

**Görev ID:** BC-SaaS-P4.2
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `business-center-saas-product-plan.md` §5, §9; `platform-architecture.md` §8, P0

## Amaç

Müşterinin yeni ajan/entegrasyon/değişiklik talebi açmasını ve ilerlemeyi izlemesini sağla.

## Kapsam

- Müşteri yeni ajan/entegrasyon/değişiklik talebi
- Talep ilerleme izleme (açık/İşlemde/tamamlandı/reddedildi)
- Müşteri teknik yapılandırması yok

## Kapsam dışı

- Müşteri teknik yapılandırması
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/service-requests/` — talep yönetimi
- `src/notifications/` — durum bildirimleri

## Bağımlılıklar

- `business-center-saas-product-plan.md` §5: müşteri ve Mobi AI iş akışı
- `platform-architecture.md` §8: beceri, araç, entegrasyon

## Test / Kanıt

- Talep oluşturma → Mobi AI kuyruğu → durum güncellemesi
- Talep durumu (açık/İşlemde/tamamlandı/reddedildi) görünür

## Kabul kriteri

- Talep durumu görünür
- Müşteri teknik yapılandırması değiştirilemez
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
