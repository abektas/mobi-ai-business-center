# Hermes Görevi — BC-SaaS P1.4 Demo/Staging/Production Veri Ayrımı

**Görev ID:** BC-SaaS-P1.4
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `data-model.md` §5, `roadmap.md` Aşama 4, P0

## Amaç

Üç ortam (demo/staging/production) ayrımını ekle; demo verisi production veritabanına yazamaz; arayüzde "DEMO MODU" şeridi.

## Kapsam

- Üç ortam ayrımı (demo, staging, production)
- Demo verisi production veritabanına yazamaz (ayrı anahtar, ayrı DB)
- Arayüzde her sayının kaynağı (demo | live) işaretli
- Karışık gösterim yasak

## Kapsam dışı

- Gerçek müşteri verisi yükleme
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/env/` — ortam yapılandırması
- `tests/` — ortam ayrımı testleri

## Bağımlılıklar

- `data-model.md` §5: seed verisi ile gerçek veri ayrımı
- `roadmap.md` Aşama 4: demo/staging/production ayrımı

## Test / Kanıt

- Demo anahtarı ile production DB'ye yazma → hata
- Her sayının kaynağı (demo | live) işaretli
- Karışık gösterim yok testi

## Kabul kriteri

- Demo verisi production veritabanına yazılamıyor
- Her ekranda gösterilen her sayının kaynağı (`demo | live`) işaretli
- Hiçbir ekran "varmış gibi" davranmaz
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
