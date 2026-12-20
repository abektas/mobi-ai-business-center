# Hermes Görevi — BC-SaaS P4.3 Güvenli Provisioning, Rollout, Rollback ve Destek Erişim Akışı

**Görev ID:** BC-SaaS-P4.3
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `platform-architecture.md` §4.2, §9, ADR-009, ADR-010, `roadmap.md` Aşama 5, P0

## Amaç

İmzalı paket yayınlama, aşamalı güncelleme, rollback ve süreli destek erişim (break-glass) akışını ekle.

## Kapsam

- İmzalı paket yayınlama
- Aşamalı güncelleme (müşteri onayıyla)
- Rollback
- Süreli destek erişimi (varsayılan 4 saat, kapsam sınırlı, müşteri onaylı)

## Kapsam dışı

- Müşteri sunucu erişimi
- Shell/terminal
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `src/provisioning/` — sağlama ve güncelleme
- `src/support/` — destek erişimi

## Bağımlılıklar

- `platform-architecture.md` §4.2: Danışman durdurma; §9: Mobi AI operasyon alanı
- ADR-009: sürüm ve güncelleme (imzalı imaj + aşamalı dağıtım)
- ADR-010: merkezi erişim (sıfır, süreli destek erişimi)

## Test / Kanıt

- Destek erişimi süreli (varsayılan 4 saat); süre bitince kapanır
- Oturum kaydedilir
- Müşteri onayıyla destek erişimi

## Kabul kriteri

- Destek erişimi müşteri onayıyla; süresi bittiğinde erişim yok
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
