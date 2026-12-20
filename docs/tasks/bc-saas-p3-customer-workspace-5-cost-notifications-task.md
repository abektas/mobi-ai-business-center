# Hermes Görevi — BC-SaaS P3.5 Maliyet, Bütçe ve Bildirimler

**Görev ID:** BC-SaaS-P3.5
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `data-model.md` §2 (`model_usage`), `platform-architecture.md` §13, `business-center-saas-product-plan.md` §8, P0

## Amaç

Ajan/model/görev bazında token, API, yerel/bulut maliyeti; bütçe ve uyarı ekle.

## Kapsam

- Maliyet takibi (token, API, yerel/bulut)
- Bütçe ve uyarı limitleri
- Maliyet rakamı kaynağı, para birimi, fiyat sürümü, tahmin/gerçek ayrımı

## Kapsam dışı

- Müşteri teknik model yönlendirme ayarı (Mobi AI yönetir)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/cost/` — maliyet takibi
- `src/notifications/` — bildirimler

## Bağımlılıklar

- `data-model.md` §2: `model_usage` tablosu
- `platform-architecture.md` §13: maliyet modeli
- `business-center-saas-product-plan.md` §8: maliyet modeli

## Test / Kanıt

- Maliyet rakamı kaynağı, para birimi, fiyat sürümü, tahmin/gerçek ayrımı gösterilir
- Bütçe tavanı aşıldığında uyarı
- R16 (bütçe) müşteri tarafında uygulanır

## Kabul kriteri

- Maliyet rakamları kaynağı, para birimi, fiyat sürümü ve tahmin/gerçek ayrımıyla gösterilir
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
