# Hermes Görevi — BC-SaaS P5.4 Erişilebilirlik, Mobil Kullanım ve Müşteri Kabul Testleri

**Görev ID:** BC-SaaS-P5.4
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `roadmap.md` Aşama 7, `platform-architecture.md` §11 (mobil), P0

## Amaç

Erişilebilirlik, mobil kullanım ve müşteri kabul testleri ekle.

## Kapsam

- Erişilebilirlik (tek `h1`, etiketli buton/girdi, kontrast ≥ 4.5:1)
- Mobil (390px) görünüm
- Müşteri kabul testi

## Kapsam dışı

- Canlı üretim dağıtımı (kullanıcı onayı gerekli)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `tests/a11y/` — erişilebilirlik testleri
- `tests/e2e/` — uçtan uca testler

## Bağımlılıklar

- `roadmap.md` Aşama 7: test ve canlıya alma
- `platform-architecture.md` §11: mobil saha kullanımı

## Test / Kanıt

- Erişilebilirlik denetimi geçer
- Mobil görünüm (390px)
- Müşteri kabul testi imzalanır

## Kabul kriteri

- Erişilebilirlik denetimi geçer (tek `h1`, etiketli buton/girdi, kontrast ≥ 4.5:1)
- Müşteri kabul testi imzalanır
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
