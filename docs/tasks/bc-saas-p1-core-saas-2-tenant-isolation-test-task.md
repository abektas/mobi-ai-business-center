# Hermes Görevi — BC-SaaS P1.2 Tenant İzolasyon Testleri

**Görev ID:** BC-SaaS-P1.2
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** P1.1, ADR-001 (veri düzlemi izolasyonu), P0

## Amaç

İki tenant arasındaki çapraz erişimin tüm katmanlarda (API, DB, cache, object storage, search, queue, logs) reddedilmesini test et.

## Kapsam

- İki tenant arasındaki çapraz erişim testi
- API seviyesinde tenant izolasyonu
- DB sorgularında tenant kapsamı (RLS/ayrı şema)
- Cache, object storage, search indeksi, kuyruk, log sızıntı testi

## Kapsam dışı

- Müşteri tarafı konnektörü
- Hermes entegrasyonu
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca test)

## Dosya alanı

- `src/tenant/` — tenant izolasyon mantığı
- `tests/security/` — izolasyon güvenlik testleri

## Bağımlılıklar

- P1.1 (kimlik, rol)
- ADR-001: müşteri başına ayrı dağıtım (veri düzlemi)
- `data-model.md` §2: tenant şeması

## Test / Kanıt

- İki tenant, çapraz DB sorgulama → 403/404
- Log sızıntı testi: tenant A'nın logları tenant B'de görünmez
- Cache ve object storage çapraz erişim testi

## Kabul kriteri

- Hiçbir tenant diğerinin görevi, belgesi, onayını görmez
- İzolasyon testi CI'de otomatik çalışır
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
