# Hermes Görevi — BC-SaaS P3.1 Talimat/Görev Oluşturma ve Güvenli Kuyruk

**Görev ID:** BC-SaaS-P3.1
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `data-model.md` §2 (`workflow`, `task`), `platform-architecture.md` §5, P0

## Amaç

Müşteri görev oluşturma, talimat, öncelik ve güvenli kuyruğa alınma akışını ekle.

## Kapsam

- Müşteri görev oluşturma
- Talimat ve öncelik
- Güvenli kuyruğa alınma (PDP'den önce)

## Kapsam dışı

- Müşteri teknik yapılandırma
- Hermes kurulumu
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/tasks/` — görev oluşturma ve yönetim
- `src/queue/` — güvenli kuyruk

## Bağımlılıklar

- `data-model.md` §2: `workflow`, `task` tabloları
- `platform-architecture.md` §5: görev yaşam döngüsü

## Test / Kanıt

- Görev oluşturma → kuyrukta görünür
- Öncelik sıralaması
- Görev PDP'den geçmeden kuyruğa alınamaz

## Kabul kriteri

- Görev PDP'den geçmeden kuyruğa alınamaz
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
