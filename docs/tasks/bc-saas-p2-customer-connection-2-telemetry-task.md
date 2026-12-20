# Hermes Görevi — BC-SaaS P2.2 Ajan Envanteri, Heartbeat, Health, Sürüm Telemetrisi

**Görev ID:** BC-SaaS-P2.2
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `data-boundary.md` §3 (asgari telemetri), `data-model.md` §2 (`agent`), P0

## Amaç

Müşteri tarafındaki ajanların merkeze asgari metadata gönderimini ekle (kimlik, rol, durum, sürüm).

## Kapsam

- Ajan kimliği, rolü, durumu, sürümü merkeze gönderimi
- Heartbeat ve health raporu
- Asgari telemetri (görev metni, dosya, restricted içerik gönderilmez)

## Kapsam dışı

- Görev metni, dosya, restricted içerik (merkeze aktarılamaz)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `connector/events/` — olay bildirimi
- `src/telemetry/` — telemetri

## Bağımlılıklar

- `data-boundary.md` §3: merkeze gönderilebilen asgari telemetri
- `data-model.md` §2: `agent` tablosu

## Test / Kanıt

- Heartbeat gönderimi testi
- Restricted alan (görev metni) gönderilmez testi
- Merkezde yalnızca asgari metadata görünür

## Kabul kriteri

- Merkezde yalnızca asgari metadata görünür; restricted alan yok
- Her telemetri alanı için amaç, hassasiyet, saklama süresi tanımlı
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
