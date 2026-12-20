# Hermes Görevi — BC-SaaS P3.2 Görev Durumları, İptal Talebi ve Doğrulanmış İptal Sonucu

**Görev ID:** BC-SaaS-P3.2
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `data-model.md` §2 (`task_transition`, `task_event`), `platform-architecture.md` §5, §7, P0

## Amaç

Görev durum geçişleri, iptal talebi ve iptal sonucu kayıtını ekle.

## Kapsam

- Görev durum geçişleri (`task_transition`)
- İptal talebi
- İptal sonucu doğrulaması ve kaydı
- İptal ve fiili durdurma ayrı kaydedilir

## Kapsam dışı

- Dış sistemde geri alınamaz işlemi otomatik geri alma
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/tasks/` — görev durum yönetimi
- `src/approval/` — iptal onay akışı

## Bağımlılıklar

- `data-model.md` §2: `task_transition`, `task_event`
- `platform-architecture.md` §5: görev yaşam döngüsü; §7: iptal, durdurma ve onay semantiği

## Test / Kanıt

- İptal talebi → connector'a iletilir → durum doğrulanır → kayıt
- İptal ve fiili durdurma ayrı kaydedilir
- Tanımsız geçiş → 409 Conflict ve denetim kaydı

## Kabul kriteri

- İptal ve fiili durdurma sonucu ayrı kaydedilir
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
