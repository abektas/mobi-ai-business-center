# Hermes Görevi — BC-SaaS P5.3 Veri Saklama, Dışa Aktarma, Offboarding ve Silme Kanıtı

**Görev ID:** BC-SaaS-P5.3
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `platform-architecture.md` §12, `data-boundary.md` §4, `security-threat-model.md` T-20, P0

## Amaç

Veri saklama (denetim 2 yıl, görev 2 yıl), dışa aktarım, offboarding ve kriptografik silme + sertifika ekle.

## Kapsam

- Veri saklama (denetim kaydı 2 yıl, görev verisi 2 yıl)
- Müşteri verisi dışa aktarımı (JSONL + belge arşivi)
- Offboarding
- Kriptografik silme + silme sertifikası

## Kapsam dışı

- Hukuki danışmanlık (avukat görüşü gerekli)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `scripts/export/` — dışa aktarım
- `scripts/delete/` — silme

## Bağımlılıklar

- `platform-architecture.md` §12: yedekleme, saklama, hizmet sonlandırma
- `data-boundary.md` §4: veri dışa aktarım ve saklama
- `security-threat-model.md` T-20: hizmet sonunda veri kalıntısı

## Test / Kanıt

- Müşteri verisi dışa aktarımı (JSONL + belge arşivi)
- Silme sertifikası üretilir
- Offboarding sonrası müşteri verisi erişilemez

## Kabul kriteri

- Offboarding sonrası müşteri verisi erişilemez
- Silme sertifikası üretilir
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
