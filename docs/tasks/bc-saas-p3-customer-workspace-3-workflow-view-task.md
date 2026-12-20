# Hermes Görevi — BC-SaaS P3.3 Görsel Workflow/Agent Activity Görünümü

**Görev ID:** BC-SaaS-P3.3
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `platform-architecture.md` §4 (Yönetici-Danışman-Uzman), `roadmap.md` Aşama 3, P0

## Amaç

Ajanlar arası iş akışı, görev düğümleri, devirler, bekleme ve onay kapıları; salt okunur operasyon görünümü ekle.

## Kapsam

- Ajanlar arası iş akışı görünümü
- Görev düğümleri, devirler, bekleme ve onay kapıları
- Salt okunur operasyon görünümü (Hermes'in ham terminali değil)

## Kapsam dışı

- Hermes ham terminali
- Uzaktan masaüstü
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/workflow/` — iş akışı görünümü
- `src/components/` — UI bileşenleri

## Bağımlılıklar

- `platform-architecture.md` §4: Yönetici-Danışman-Uzman organizasyonu
- `roadmap.md` Aşama 3: tasarım ve prototip

## Test / Kanıt

- Workflow görünümü gerçek veri modeline karşılık gelir
- İşlevsiz buton yok (kaldırılır veya "yakında" etiketlenir)
- Görsel çalışma alanı Hermes'in ham terminali değil

## Kabul kriteri

- Görsel çalışma alanı Hermes'in ham terminali veya uzaktan masaüstü değildir
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
