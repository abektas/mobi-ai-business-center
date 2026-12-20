# Hermes Görevi — BC-SaaS P2.1 Müşteri Connector Enrollment, mTLS, Sertifika Yenileme/İptal

**Görev ID:** BC-SaaS-P2.1
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Bağımlılık:** ADR-004 (konnektör), `platform-architecture.md` §9, P0

## Amaç

Müşteri ortamındaki konnektör kaydı, mTLS sertifikası, yenileme ve iptal altyapısını ekle.

## Kapsam

- Müşteri ortamındaki konnektör kaydı (enrollment)
- Tenant-bound mTLS sertifikası
- Sertifika yenileme
- Sertifika iptal
- Bağlantı müşteri tarafından başlatılır (outbound)

## Kapsam dışı

- Müşteri sunucu kurulumu
- Docker yapılandırması
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı)

## Dosya alanı

- `connector/` — konnektör servisi
- `scripts/enroll/` — enrollment scriptleri

## Bağımlılıklar

- ADR-004: konnektör servisi (dar REST, 6 uç)
- `platform-architecture.md` §9: Hermes entegrasyonu

## Test / Kanıt

- mTLS bağlantı doğrulaması
- İptal edilen sertifika → bağlantı reddedilir
- Merkeze gelen talimat imzalı ve süreli

## Kabul kriteri

- Bağlantı müşteri tarafından başlatılır (outbound mTLS)
- Merkeze gelen talimat yalnızca imzalı, şeması tanımlı, süreli ve tenant'a bağlı mesaj olabilir
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
