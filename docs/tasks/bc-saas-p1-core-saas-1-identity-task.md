# Hermes Görevi — BC-SaaS P1.1 Kimlik, MFA, Tenant Üyeliği, Roller

**Görev ID:** BC-SaaS-P1.1
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** ADR-002 ve ADR-11 kararlarının yetkili insan tarafından netleştirilmesi; P0-H kapanışı ve açık uygulama onayı. Bu görev tanımı tek başına uygulama izni değildir.

## Amaç

Merkezi Business Center SaaS'a kimlik doğrulama, MFA, tenant üyeliği ve rol atama (owner/admin/approver/auditor/operator/viewer) altyapısını ekle.

## Kapsam

- Müşteri tenant kaydı ve oturum yönetimi
- MFA (multi-factor authentication) kaydı ve doğrulama
- Rol matrisi: owner, admin, approver, auditor, operator, viewer
- Rol atama ve yetki denetimi (RBAC)
- Kimlik doğrulama başarısızsa hiçbir yetki kuralı çalıştırılmaz

## Kapsam dışı

- Müşteri tarafı Hermes yapılandırması
- MAI-01 PDP bu görevin kapsamı dışındadır ve müşteri tarafında ayrı bileşendir. Business Center deposunda mevcut kabul edilmez; Workers kaynak/branch/release durumu P0-D kanıtına göre ayrıca doğrulanır.
- Veri düzlemi (tenant DB, kova, token dizini)
- Müşteri teknik yapılandırma değişikliği

## Dosya alanı

- `src/auth/` — kimlik doğrulama, MFA
- `src/tenant/` — tenant yönetimi, oturum
- `src/rbac/` — rol tabanlı erişim denetimi

## Bağımlılıklar

- ADR-002: müşteri OIDC birincil, yerel hesap yedek
- ADR-11: merkezi Business Center arayüzü
- `data-model.md` §1: kontrol düzlemi şeması (`customer`, `role_assignment`)

## Test / Kanıt

- 6 rol × 6 eylem = 36 durum testi (rol matrisi)
- MFA kayıt ve doğrulama testi
- Kimlik doğrulama başarısızlık testi (hiçbir yetki çalıştırılmaz)

## Kabul kriteri

- Kimlik doğrulama başarısızsa hiçbir yetki kuralı çalıştırılmaz
- 6 rolün hepsi tanımlı ve test edildi
- MFA kaydı ve doğrulama çalışıyor
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
