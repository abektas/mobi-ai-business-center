# Hermes Görevi — BC-SaaS P5.2 Yük, Yedekleme, Felaket Kurtarma, Gözlemlenebilirlik

**Görev ID:** BC-SaaS-P5.2
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** `platform-architecture.md` §12, `roadmap.md` Aşama 7, P0

## Amaç

Yük testi, günlük tam + saatlik artımlı yedekleme, RPO 1 saat / RTO 4 saat ve gözlemlenebilirlik ekle.

## Kapsam

- Yük testi
- Günlük tam + saatlik artımlı yedekleme (kontrol düzlemi)
- RPO 1 saat, RTO 4 saat
- Gözlemlenebilirlik metrikleri

## Kapsam dışı

- Müşteri tarafı yedekleme (müşteri sorumluluğu)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `tests/load/` — yük testleri
- `scripts/backup/` — yedekleme scriptleri

## Bağımlılıklar

- `platform-architecture.md` §12: yedekleme, saklama, hizmet sonlandırma
- `roadmap.md` Aşama 7: test ve canlıya alma

## Test / Kanıt

- Yedekleme geri yükleme tatbakatı
- Gözlemlenebilirlik metrikleri
- RPO 1 saat, RTO 4 saat

## Kabul kriteri

- RPO 1 saat, RTO 4 saat
- Yedekleme başarıyla geri yüklenebilir
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
