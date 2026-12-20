# Hermes Görevi — BC-SaaS P4.4 Kurulum ve Servis Operasyon Raporları

**Görev ID:** BC-SaaS-P4.4
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `platform-architecture.md` §9, `data-model.md` §1 (`installation`, `health_sample`), P0

## Amaç

Müşteri kurulum envanteri, sürüm, bağlantı sağlığı; servis SLA ve lisans görünümü ekle.

## Kapsam

- Müşteri kurulum envanteri
- Sürüm ve bağlantı sağlığı (ok/degraded/down)
- Servis SLA ve lisans görünümü

## Kapsam dışı

- Müşteri veritabanına doğrudan erişim
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/operations/` — operasyon raporları
- `src/reports/` — raporlar

## Bağımlılıklar

- `platform-architecture.md` §9: Mobi AI operasyon alanı
- `data-model.md` §1: `installation`, `health_sample` (kontrol düzlemi şeması)

## Test / Kanıt

- Kurulum envanteri listesi
- Sağlık durumu (ok/degraded/down)
- Raporlar gerçek veri modelinden; uydurma sayı yok

## Kabul kriteri

- Raporlar gerçek veri modelinden; uydurma sayı yok
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
