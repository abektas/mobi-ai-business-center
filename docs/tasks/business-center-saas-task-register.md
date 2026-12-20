# Business Center SaaS — P0–P5 Görev Envanteri

**Durum:** DRAFT — P0-H bağımsız incelemesi için envanter girdisi  
**Dal:** `feature/business-center-saas-product-plan`  
**Kaynak:** GitHub recursive tree; yalnızca `docs/tasks/` altındaki Business Center SaaS P0–P5 dosyaları.

## 1. Sayım özeti

| Faz | Görev dosyası | Kapsam |
|---|---:|---|
| P0 | 9 | Mimari hizalama ve uygulama öncesi hazırlık |
| P1 | 5 | Temel SaaS, kimlik, tenant izolasyonu |
| P2 | 4 | Müşteri bağlantısı ve telemetri |
| P3 | 5 | Müşteri çalışma alanı |
| P4 | 4 | Mobi AI operasyonları |
| P5 | 4 | Üretim sertleştirme |
| **Toplam** | **31** | P0–P5 |

Bu sayım yalnızca aşağıdaki 31 görev dosyasını kapsar. Depodaki diğer MAI-01 D-01/D-01.1 görevleri, genel denetim raporları ve `business-center-saas-plan-alignment-task.md` bu P0–P5 toplamına dahil değildir.

## 2. P0 — Mimari hazırlık (9)

| ID | Dosya | Kapsam |
|---|---|---|
| P0 | `bc-saas-p0-core-alignment-task.md` | Ana mimari/ürün yönü hizalaması |
| P0-A | `bc-saas-p0-a-internal-org-task.md` | İç Hermes organizasyonu |
| P0-B | `bc-saas-p0-b-crm-agent-task.md` | Tenant başına müşteri ilişkileri ajanı |
| P0-C | `bc-saas-p0-c-two-zone-console-task.md` | İki alanlı Business Center |
| P0-D | `business-center-saas-p0-d-mai01-workers-integration-task.md` | MAI-01 / Workers entegrasyon sözleşmesi ve kaynak provenance |
| P0-E | `business-center-saas-p0-e-internal-hermes-operating-model-task.md` | İç Hermes işletim modeli ve personel konsolu |
| P0-F | `business-center-saas-p0-f-customer-relations-agent-contract-task.md` | Müşteri ilişkileri ajanı sözleşmesi |
| P0-G | `business-center-saas-p0-g-two-zone-saas-identity-and-adr-resolution-task.md` | İki alan, kimlik/oturum ve ADR çözümlemesi |
| P0-H | `business-center-saas-p0-h-integrated-readiness-and-independent-review-task.md` | Birleşik envanter, tutarlılık ve bağımsız inceleme |

P0-A/B/C ile P0-E/F/G arasında kasıtlı konu örtüşmesi vardır: A/B/C temel ürün kararlarını, E/F/G ise işletim sözleşmesi ve kabul edilebilir ayrıntıları tamamlar. Aynı konuyu iki ayrı kabul edilmiş karar gibi sayma; P0-H sahiplik ve tekrarları kapatmalıdır.

## 3. P1 — Core SaaS (5)

1. `bc-saas-p1-core-saas-1-identity-task.md`
2. `bc-saas-p1-core-saas-2-tenant-isolation-test-task.md`
3. `bc-saas-p1-core-saas-3-onboarding-task.md`
4. `bc-saas-p1-core-saas-4-env-separation-task.md`
5. `bc-saas-p1-core-saas-5-schema-test-task.md`

## 4. P2 — Customer connection (4)

1. `bc-saas-p2-customer-connection-1-enrollment-task.md`
2. `bc-saas-p2-customer-connection-2-telemetry-task.md`
3. `bc-saas-p2-customer-connection-3-task-events-task.md`
4. `bc-saas-p2-customer-connection-4-reconnect-task.md`

## 5. P3 — Customer workspace (5)

1. `bc-saas-p3-customer-workspace-1-task-queue-task.md`
2. `bc-saas-p3-customer-workspace-2-cancel-task.md`
3. `bc-saas-p3-customer-workspace-3-workflow-view-task.md`
4. `bc-saas-p3-customer-workspace-4-approval-audit-task.md`
5. `bc-saas-p3-customer-workspace-5-cost-notifications-task.md`

## 6. P4 — Mobi AI operations (4)

1. `bc-saas-p4-mobi-ai-operations-1-catalog-task.md`
2. `bc-saas-p4-mobi-ai-operations-2-service-request-task.md`
3. `bc-saas-p4-mobi-ai-operations-3-provisioning-task.md`
4. `bc-saas-p4-mobi-ai-operations-4-reports-task.md`

## 7. P5 — Production hardening (4)

1. `bc-saas-p5-production-hardening-1-security-review-task.md`
2. `bc-saas-p5-production-hardening-2-backup-dr-task.md`
3. `bc-saas-p5-production-hardening-3-export-delete-task.md`
4. `bc-saas-p5-production-hardening-4-accessibility-task.md`

## 8. Zorunlu bağımlılık kapıları

- P0-H tamamlanmadan P1 uygulaması başlamaz.
- P0-G kimlik/zone önerileri insan tarafından karara bağlanmadan P1-1 kimlik uygulaması nihai tasarım sayılmaz.
- P0-D Workers kaynak dalı/release ve entegrasyon sözleşmesi netleşmeden P2 bağlantı/telemetri gerçek PDP entegrasyonu olarak sunulmaz.
- P0-F müşteri ilişkileri ajanı hafıza/iletişim sınırları onaylanmadan müşteri verisi toplanmaz veya canlı iletişim kanalı bağlanmaz.
- P0-E personel konsolu ve iç Hermes yetki modeli onaylanmadan iç ajanlara yeni araç/tenant erişimi verilmez.
- P1–P5 uygulaması ayrı görev onayı ve ilgili MAI-01/D-01 kapıları korunarak yürütülür.

## 9. Kanıt ve durum sınırlaması

Bu dosya GitHub tree üzerinden dosya varlığı/sayımını kaydeder; tek başına her görevin tamamlandığını veya kabul edildiğini göstermez. P0-A/B/C ve P1–P5 görevlerinin içerik/kabul kriteri denetimi P0-H'nin kalan işidir. P0-D/E/F/G taslak mimari teslimatları ayrı ayrı bağımsız incelemeye tabidir.

**D-01/D-01.1:** Bu envanter onları kapsam dışı bırakır; dosyalarına müdahale yetkisi vermez.
