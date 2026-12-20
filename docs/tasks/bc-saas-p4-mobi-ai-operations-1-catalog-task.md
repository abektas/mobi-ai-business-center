# Hermes Görevi — BC-SaaS P4.1 Ajan Katalog/Paketleri ve Sürümlü Manifestler

**Görev ID:** BC-SaaS-P4.1
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `platform-architecture.md` §8 (beceri yaşam döngüsü), `data-model.md` §2 (`agent_manifest`), P0

## Amaç

Ajan paketleri, manifest sürümleri ve imzalı yayın altyapısını ekle.

## Kapsam

- Ajan katalog/paketleri
- Manifest sürümleri (değiştirilemez)
- İmzalı yayın (checksum, PDP doğrular)

## Kapsam dışı

- Müşteri tarafında ajan kurulumu (Mobi AI yapar)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/catalog/` — ajan kataloğu
- `scripts/packaging/` — paketleme ve imzalama

## Bağımlılıklar

- `platform-architecture.md` §8: beceri yaşam döngüsü
- `data-model.md` §2: `agent_manifest` (checksum, PDP doğrular)

## Test / Kanıt

- Manifest checksum doğrulaması
- Sürüm düşürme → DENY
- Yayınlanan manifest immutable

## Kabul kriteri

- Yayınlanan manifest immutable; checksum PDP tarafından doğrulanır
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
