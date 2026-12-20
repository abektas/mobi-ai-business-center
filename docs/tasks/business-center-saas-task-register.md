# Business Center SaaS — Görev Kayıt Defteri

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-H (BC-SaaS-P0-H)
**Toplam görev:** 31
**Toplam dosya:** 32 (31 görev dosyası + 1 hizalama raporu)

---

## 1. P0 — Ürün Sözleşmesi ve Mimari Hizalama

| ID | Path | Amaç | Owner / agent rolü | Bağımlılık | Teslimat | Kabul kriteri özeti | Durum | Uygulama izni |
|---|---|---|---|---|---|---|---|---|
| BC-SaaS-P0 | docs/tasks/bc-saas-p0-core-alignment-task.md | Ürün yönünü mevcut ADR / veri modeli / güvenlik modeli ile tutarlı hale getirme | Mimari | P0-A, P0-B, P0-C | business-center-saas-alignment-report.md | Çelişki matrisi, ADR önerileri, MAI-01 kontrolü | READY | Yok |
| BC-SaaS-P0-A | docs/tasks/bc-saas-p0-a-internal-org-task.md | İç Hermes organizasyonu ve yetki matrisi | Mimari / operasyon | Ürün planı §13 + mevcut güvenlik mimarisi | Hizalama raporu §D-4 | 5 rol, yetki matrisi | READY_FOR_REVIEW | Yok |
| BC-SaaS-P0-B | docs/tasks/bc-saas-p0-b-crm-agent-task.md | Müşteri İlişkileri Ajanı mimarisi | Müşteri operasyonu | Ürün planı §14 + veri sınırı ve güvenlik mimarisi | Hizalama raporu §D-5 | CRM ajanı, tenant izolasyonu | READY_FOR_REVIEW | Yok |
| BC-SaaS-P0-C | docs/tasks/bc-saas-p0-c-two-zone-console-task.md | İki alanlı SaaS yönetim modeli | Mimari / kimlik | Ürün planı §2–§5, §9, §13–14 + mevcut ADR/güvenlik belgeleri | Hizalama raporu §D-6 | İki alan, rol / veri izolasyonu | READY_FOR_REVIEW | Yok |
| BC-SaaS-P0-D | docs/tasks/business-center-saas-p0-d-mai01-workers-integration-task.md | MAI-01 / Workers entegrasyon sözleşmesi | Güvenlik / entegrasyon | Ürün planı §2, §3, §7, §10, §12 | mai01-workers-business-center-integration.md + kaynak denetim raporu | Entegrasyon sözleşmesi, kaynak BLOCKED | READY_FOR_HERMES | Yok |
| BC-SaaS-P0-E | docs/tasks/business-center-saas-p0-e-internal-hermes-operating-model-task.md | İç Hermes işletim modeli | İç operasyon | P0-A, P0-C | mobi-ai-internal-hermes-operating-model.md + console spec | 5 rol, yönetim konsolu | READY_FOR_HERMES | Yok |
| BC-SaaS-P0-F | docs/tasks/business-center-saas-p0-f-customer-relations-agent-contract-task.md | Müşteri İlişkileri Ajanı sözleşmesi | Müşteri operasyonu | P0-B, P0-C | 3 mimari belge | CRM sözleşmesi, hafıza sınırı, talep döngüsü | READY_FOR_HERMES | Yok |
| BC-SaaS-P0-G | docs/tasks/business-center-saas-p0-g-two-zone-saas-identity-and-adr-resolution-task.md | İki alanlı kimlik ve ADR çözümlemesi | Mimari / kimlik | P0-C | 2 mimari belge + ADR taslakları | Kimlik / rol / oturum izolasyonu | READY_FOR_HERMES | Yok |
| BC-SaaS-P0-H | docs/tasks/business-center-saas-p0-h-integrated-readiness-and-independent-review-task.md | Birleşik hazırlık ve bağımsız inceleme | P0 kapanış | P0-A…P0-G | integrated-readiness-review.md + task register | Tüm P0 tamamlandı, D-01 dokunulmadı | READY_FOR_HERMES | Yok |

---

## 2. P1 — Merkezi SaaS Temel

| ID | Path | Amaç | Bağımlılık | Durum | Uygulama izni |
|---|---|---|---|---|---|
| BC-SaaS-P1.1 | docs/tasks/bc-saas-p1-core-saas-1-identity-task.md | SaaS giriş, MFA, tenant üyeliği, roller | P0 | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P1.2 | docs/tasks/bc-saas-p1-core-saas-2-tenant-isolation-test-task.md | Tenant izolasyon testleri | P0 | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P1.3 | docs/tasks/bc-saas-p1-core-saas-3-onboarding-task.md | Tenant onboarding, lisans, hesap yönetimi | P0 | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P1.4 | docs/tasks/bc-saas-p1-core-saas-4-env-separation-task.md | Demo / staging / production veri ayrımı | P0 | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P1.5 | docs/tasks/bc-saas-p1-core-saas-5-schema-test-task.md | Kontrol düzlemi şema testi (CI) | P0 | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |

---

## 3. P2 — Müşteri Bağlantısı ve Ajan Görünürlüğü

| ID | Path | Amaç | Bağımlılık | Durum | Uygulama izni |
|---|---|---|---|---|---|
| BC-SaaS-P2.1 | docs/tasks/bc-saas-p2-customer-connection-1-enrollment-task.md | Connector enrollment, mTLS, sertifika yenileme / iptal | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P2.2 | docs/tasks/bc-saas-p2-customer-connection-2-telemetry-task.md | Ajan envanteri, heartbeat, health, sürüm telemetrisi | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P2.3 | docs/tasks/bc-saas-p2-customer-connection-3-task-events-task.md | Görev durum olayları ve güvenli sonuç özetleri | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P2.4 | docs/tasks/bc-saas-p2-customer-connection-4-reconnect-task.md | Bağlantı kopması, tekrar oynatma, sıra / kimlik doğrulama | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |

---

## 4. P3 — Müşteri Operasyon Çalışma Alanı

| ID | Path | Amaç | Bağımlılık | Durum | Uygulama izni |
|---|---|---|---|---|---|
| BC-SaaS-P3.1 | docs/tasks/bc-saas-p3-customer-workspace-1-task-queue-task.md | Talimat / görev oluşturma ve güvenli kuyruk | P0-E | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P3.2 | docs/tasks/bc-saas-p3-customer-workspace-2-cancel-task.md | Görev durumları, iptal talebi ve doğrulanmış iptal sonucu | P0-E | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P3.3 | docs/tasks/bc-saas-p3-customer-workspace-3-workflow-view-task.md | Görsel workflow / agent activity görünümü | P0-E | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P3.4 | docs/tasks/bc-saas-p3-customer-workspace-4-approval-audit-task.md | Onay / ret, Danışman stop görünümü ve audit | P0-E | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P3.5 | docs/tasks/bc-saas-p3-customer-workspace-5-cost-notifications-task.md | Maliyet, bütçe ve bildirimler | P0-E | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |

---

## 4. P4 — Mobi AI Servis / Kurulum Operasyonu

| ID | Path | Amaç | Bağımlılık | Durum | Uygulama izni |
|---|---|---|---|---|---|
| BC-SaaS-P4.1 | docs/tasks/bc-saas-p4-mobi-ai-operations-1-catalog-task.md | Ajan katalog / paketleri ve sürümlü manifestler | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P4.2 | docs/tasks/bc-saas-p4-mobi-ai-operations-2-service-request-task.md | Müşteri için ajans kurulum / değişiklik talebi | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P4.3 | docs/tasks/bc-saas-p4-mobi-ai-operations-3-provisioning-task.md | Güvenli provisioning, rollout, rollback ve destek erişim akışı | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P4.4 | docs/tasks/bc-saas-p4-mobi-ai-operations-4-reports-task.md | Kurulum ve servis operasyon raporları | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |

---

## 4. P5 — Üretim Sertleştirme ve Ölçek

| ID | Path | Amaç | Bağımlılık | Durum | Uygulama izni |
|---|---|---|---|---|---|
| BC-SaaS-P5.1 | docs/tasks/bc-saas-p5-production-hardening-1-security-review-task.md | Bağımsız güvenlik incelemesi ve tenant izolasyon saldırı testleri | P0-H | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P5.2 | docs/tasks/bc-saas-p5-production-hardening-2-backup-dr-task.md | Yük, yedekleme, felaket kurtarma, gözlemlenebilirlik | P0-H | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P5.3 | docs/tasks/bc-saas-p5-production-hardening-3-export-delete-task.md | Veri saklama, dışa aktarma, offboarding ve silme kanıtı | P0-H | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P5.4 | docs/tasks/bc-saas-p5-production-hardening-4-accessibility-task.md | Erişilebilirlik, mobil kullanım ve müşteri kabul testleri | P0-H | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |

---

## 4. Açık Çakışmalar ve Sahiplik

| Çakışan görev | Açıklama | Karar |
|---|---|---|
| P0-C vs P0-G | İkisi de iki alanlı model / Yönetim Konsolu | P0-G sahipli; P0-C planlama kapsamında |
| P0-A vs P0-E | İkisi de iç Hermes organizasyonu | P0-E sahipli; P0-A planlama kapsamında |
| P0-B vs P0-F | İkisi de Müşteri İlişkileri Ajanı | P0-F sahipli; P0-B planlama kapsamında |

---

## 4. P1…P5 → P0 Bağımlılık Kapıları

| P0 grubu | P1 | P2 | P3 | P4 | P5 |
|---|---|---|---|---|---|
| P0-C (ikili alan) | Kapalı | — | — | — | — |
| P0-G (kimlik) | Kapalı | — | — | — | — |
| P0-D (connector / mTLS) | — | Kapalı | — | Kapalı | — |
| P0-F (CRM ajanı) | — | — | Kapalı | — | — |
| P0-E (iç operasyon) | — | — | Kapalı | — | — |
| P0-H (tüm P0) | — | — | — | — | Kapalı |

---

## 4. Tutarlılık Notu

Önceki raporda "17 görev ve 21 dosya" ifadesi gerçek repo envanteriyle **tutarsızdır**. Gerçek sayı: **31 görev dosyası**. Bu tutarsızlık açıkça işaretlenmiştir ve bu kayıt defteriyle düzeltilmiştir.
