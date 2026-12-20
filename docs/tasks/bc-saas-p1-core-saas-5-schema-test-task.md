# Hermes Görevi — BC-SaaS P1.5 Kontrol Düzlemi Şema Testi (CI)

**Görev ID:** BC-SaaS-P1.5
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `data-model.md` §1, `data-boundary.md` §5, P0

## Amaç

Kontrol düzleminde müşteri belgesi, görev metni, restricted içerik yok — CI'da otomatik test ekle.

## Kapsam

- Kontrol düzlemi şema testi CI pipeline adımı
- Kontrol şemasına müşteri belge ekleme → test kırmızı
- CI'da şema testi başarısız olursa pipeline durur

## Kapsam dışı

- Veri düzlemi şeması (zaten `data-model.md` §2'de tanımlı)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca test)

## Dosya alanı

- `tests/schema/` — kontrol düzlemi şema testleri
- `scripts/` — CI schema test scripti

## Bağımlılıklar

- `data-model.md` §1: kontrol düzlemi şeması (`customer`, `installation`, `license`, `health_sample`, `support_grant`, `support_ticket`)
- `data-boundary.md` §5: kontrol düzlemi ile veri düzlemi ayrımı

## Test / Kanıt

- Kontrol şemasına müşteri belge ekleme → test kırmızı
- CI pipeline'da şema testi başarısızsa durur

## Kabul kriteri

- CI'da şema testi otomatik çalışır
- Kontrol düzleminde müşteri içeriği tespit edilirse pipeline durur
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
