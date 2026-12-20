# Hermes Görevi — BC-SaaS P2.4 Bağlantı Kopması, Tekrar Oynatma, Sıra/Kimlik Doğrulama

**Görev ID:** BC-SaaS-P2.4
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `business-center-saas-product-plan.md` §2.3, `platform-architecture.md` §9.2, P0

## Amaç

mTLS bağlantı kopması, görev kuyruğunda kalma, tekrar oynatma ve kimlik doğrulama davranışlarını ekle.

## Kapsam

- mTLS bağlantı kopması işleme
- Görev kuyruğunda kalma (bağlantı kopması sırasında)
- Tekrar oynatma (replay) davranışı
- Sıra ve kimlik doğrulama

## Kapsam dışı

- Müşteri ağ altyapısı
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `connector/` — konnektör bağlantı yönetimi
- `tests/integration/` — bağlantı entegrasyon testleri

## Bağımlılıklar

- `business-center-saas-product-plan.md` §2.3: bağlantı modeli
- `platform-architecture.md` §9.2: konnektör

## Test / Kanıt

- Bağlantı kopması → görevler yerelde kuyruğa alınır
- Bağlantı geri döndüğünde işleme devam eder
- Kritik eylem belirsizlikte fail-closed

## Kabul kriteri

- Kritik eylem belirsizlikte fail-closed; kuyruk korunur
- Tekrar oynatma güvenli (onay tüketilmişse reddedilir)
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
