# Hermes Görevi — BC-SaaS P5.1 Bağımsız Güvenlik İncelemesi ve Tenant İzolasyon Saldırı Testleri

**Görev ID:** BC-SaaS-P5.1
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `security-threat-model.md` §4 (S-01…S-12), `roadmap.md` Aşama 6, P0

## Amaç

Bağımsız güvenlik incelemesi ve tenant izolasyon saldırı testleri (S-01…S-14) yap.

## Kapsam

- S-01…S-14 güvenlik testleri (iki tenant çapraz erişim denemesi dahil)
- Bağımsız inceleme (kodu yazmayan ajan)

## Kapsam dışı

- Kod değişikliği (yalnızca test)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `tests/security/` — güvenlik saldırı testleri

## Bağımlılıklar

- `security-threat-model.md` §4: kötüye kullanım senaryoları (S-01…S-12)
- `roadmap.md` Aşama 6: güvenlik ve bağımsız inceleme

## Test / Kanıt

- 8 senaryo hepsi DENY/beklenen davranışla kapanır
- Bağımsız inceleme "yayına engel bulgu yok" der

## Kabul kriteri

- Engelli güvenlik bulgu yok; bulgular önem sırasına göre düzeltilmiş
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
