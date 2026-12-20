# Hermes Görevi — BC-SaaS P2.3 Görev Durum Olayları ve Güvenli Sonuç Özetleri

**Görev ID:** BC-SaaS-P2.3
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `data-model.md` §2 (`task`, `task_event`, `approval_request`), `data-boundary.md` §3, P0

## Amaç

Görev durum değişiklikleri, onay durumları, hata kodları ve güvenli sonuç özetlerini (veri sınıfına göre) merkeze gönder.

## Kapsam

- Görev durum değişiklik olayı
- Onay durumu olayı
- Hata kodu olayı
- Güvenli sonuç özeti (veri sınıfına göre aktarım izni)

## Kapsam dışı

- Tam görev çıktısı, dosya, belge (merkeze aktarılamaz)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `connector/events/` — olay bildirimi
- `src/telemetry/` — telemetri

## Bağımlılıklar

- `data-model.md` §2: `task`, `task_event`, `approval_request`
- `data-boundary.md` §3: merkeze gönderilebilen asgari telemetri

## Test / Kanıt

- Görev başarılı → durum olayı merkeze
- Restricted içerik özeti → aktarılmaz
- Her telemetri alanı için veri sınıfı tanımlı

## Kabul kriteri

- Her telemetri alanı için amaç, hassasiyet, saklama süresi tanımlı
- Varsayılanı belirsiz veri aktarılmaz
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
