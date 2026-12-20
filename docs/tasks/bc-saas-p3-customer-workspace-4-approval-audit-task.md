# Hermes Görevi — BC-SaaS P3.4 Onay/Ret, Danışman Stop Görünümü ve Audit

**Görev ID:** BC-SaaS-P3.4
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `platform-architecture.md` §4, §6, §10; `security-threat-model.md` T-02, T-06, T-07; MAI-01 stop/reversal kararları; P0-H kapanışı ve açık uygulama onayı

## Amaç

Onay/ret işlemleri, Danışman durdurma görünümü ve denetim kaydı ekle.

## Kapsam

- Onay/ret işlemleri
- Danışman durdurma görünümü
- Denetim kaydı (audit_log, yalnızca INSERT)

## Kapsam dışı

- PDP politikası yazma (zaten `mobi_platform` ile var)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/approval/` — onay/ret akışı
- `src/audit/` — denetim kaydı

## Bağımlılıklar

- `platform-architecture.md` §4: Danışman durdurma; §6: onay motoru; §10: denetim ve gözlemlenebilirlik
- `security-threat-model.md` T-02, T-06, T-07

## Test / Kanıt

- Onay tek kullanımlık (R14/R15)
- Danışman stop yalnızca mevcut MAI-01 kararlarında önceden yetkilendirilmiş insan reversal prosedürüyle kaldırılabilir; genel owner onayı veya müşteri UI işlemi tek başına yeterli değildir.
- `audit_log` yalnızca INSERT; `prev_hash` zinciri

## Kabul kriteri

- Reddedilen her eylem `rule_id` ile denetim kaydında görünür
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
