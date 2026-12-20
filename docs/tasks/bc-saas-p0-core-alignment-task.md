# Hermes Görevi — BC-SaaS P0 Mimarinin Ürün Yönü İle Tutarlı Hale Getirilmesi

**Görev ID:** BC-SaaS-P0
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Ana plan:** docs/architecture/business-center-saas-product-plan.md
**Bağımlılık:** Ürün planı ve mevcut mimari kaynak belgeleri. P0-A/B/C paralel uzmanlık iş paketleridir; P0-H birleşik kapanış kapısıdır.

## Amaç

SaaS ürün yönünü (bölümler 1–17) mevcut ADR, veri modeli, güvenlik modeli ve roadmap ile tutarlı hale getir. Kontrol düzlemi / müşteri veri düzlemi sorumluluklarını kesinleştir. Tenant identity, tenant isolation, data egress ve connector sözleşmelerini tanımla. D-01/D-01.1 kapsamını değiştirmeden bağımlılıkları haritala.

## Kapsam

- Ürün yönünün mevcut mimari belgelerle tutarlılığının denetlenmesi
- Kontrol düzlemi ve müşteri veri düzlemi sorumluluklarının kesinleştirilmesi
- Tenant identity, tenant isolation, data egress ve connector sözleşmelerinin tanımlanması
- D-01/D-0.1 kapsamının değiştirilmemesinin doğrulanması

## Kapsam dışı

- D-01 / D-01.1 dosyaları, görevleri, kabul kriterleri veya CI iş akışlarının değiştirilmesi
- Uygulama kodu, SQL migration, API endpoint, UI, deployment veya altyapı değişikliği
- D-01.2 başlatma
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı ve dokümantasyon)

## Dosya alanı

- `docs/architecture/business-center-saas-alignment-report.md` (güncellenmiş)

## Bağımlılıklar

- `business-center-saas-product-plan.md` (bölümler 1–18)
- P0-A/B/C çıktıları bu temel hizalama çalışmasına paralel uzmanlık girdileridir; karşılıklı yürütme bağımlılığı oluşturmaz.
- `platform-architecture.md`, `adr.md`, `data-model.md`, `security-threat-model.md`, `tenant-isolation.md`, `data-boundary.md`, `roadmap.md`

## Test / Kanıt

- Çelişki matrisi yazılmış (C-01…C-11)
- ADR önerileri yazılmış (ADR-11, ADR-12, ADR-13, ADR-14)
- Veri sorumluluk matrisi yazılmış
- Veri akış diyagramı yazılmış
- Güvenlik tehditleri ve test gereksinimleri yazılmış (S-01…S-14)
- MAI-01 tutarlılık kontrolü yazılmış
- D-01/D-01.1 dosyalarında değişiklik olmadığı doğrulanmış

## Kabul kriteri

- Mimari çelişki matrisi ve önerilen ADR taslakları yazılmış
- MAI-01 güvenlik ilkeleri için açık bir tutarlılık kontrolü sunulmuş
- D-01 ve D-01.1 dosyalarında değişiklik olmadığı doğrulanmış
- Herhangi bir kod/altyapı/deployment değişikliği yapılmamış
- Durum: READY_FOR_INDEPENDENT_REVIEW
