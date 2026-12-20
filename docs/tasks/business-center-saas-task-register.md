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
| BC-SaaS-P0 | docs/tasks/bc-saas-p0-core-alignment-task.md | Ürün yönünü mevcut ADR / veri modeli / güvenlik modeli ile tutarlı hale getirme | Mimari | P0-A, P0-B, P0-C | business-center-saas-alignment-report.md | Çelişki matrisi, ADR önerileri, MAI-01 kontrolü | DOCUMENTED — bağımsız review ve gap kapanışı bekliyor | Yok |
| BC-SaaS-P0-A | docs/tasks/bc-saas-p0-a-internal-org-task.md | İç Hermes organizasyonu ve yetki matrisi | Mimari / operasyon | Ürün planı §13 + mevcut güvenlik mimarisi | Hizalama raporu §D-4 | 5 rol, tam rol×görev×araç×veri×bütçe×onay matrisi | GAP — roller tanımlı, zorunlu matris teslim edilmemiş | Yok |
| BC-SaaS-P0-B | docs/tasks/bc-saas-p0-b-crm-agent-task.md | Müşteri İlişkileri Ajanı mimarisi | Müşteri operasyonu | Ürün planı §14 + veri sınırı ve güvenlik mimarisi | Hizalama raporu §D-5 | CRM ajanı, tenant izolasyonu | PARTIAL — P0-F detaylandırıyor; saklama/egress kararları açık | Yok |
| BC-SaaS-P0-C | docs/tasks/bc-saas-p0-c-two-zone-console-task.md | İki alanlı SaaS yönetim modeli | Mimari / kimlik | Ürün planı §2–§5, §9, §13–14 + mevcut ADR/güvenlik belgeleri | Hizalama raporu §D-6 | İki alan, rol / veri izolasyonu | PARTIAL — P0-G ile sahiplik net; kimlik kararı açık | Yok |
| BC-SaaS-P0-D | docs/tasks/business-center-saas-p0-d-mai01-workers-integration-task.md | MAI-01 / Workers entegrasyon sözleşmesi | Güvenlik / entegrasyon | Ürün planı §2, §3, §7, §10, §12 | mai01-workers-business-center-integration.md + kaynak denetim raporu | Entegrasyon sözleşmesi, kaynak doğrulama | PARTIAL — kaynak çalışma dalında; main/release, güncel CI ve sözleşme ayrıntıları açık | Yok |
| BC-SaaS-P0-E | docs/tasks/business-center-saas-p0-e-internal-hermes-operating-model-task.md | İç Hermes işletim modeli | İç operasyon | P0-A, P0-C | mobi-ai-internal-hermes-operating-model.md + console spec | 5 rol, yönetim konsolu, tam işletim matrisi ve escalation | GAP — belge gereksinimleri listeliyor, matris/akış/KPI kanıtı tamam değil | Yok |
| BC-SaaS-P0-F | docs/tasks/business-center-saas-p0-f-customer-relations-agent-contract-task.md | Müşteri İlişkileri Ajanı sözleşmesi | Müşteri operasyonu | P0-B, P0-C | 3 mimari belge | CRM sözleşmesi, hafıza sınırı, talep döngüsü, saklama ve iletişim izinleri | PARTIAL — sabit saklama süreleri gerekçesiz; iletişim izni kanıt/iptal semantiği eksik | Yok |
| BC-SaaS-P0-G | docs/tasks/business-center-saas-p0-g-two-zone-saas-identity-and-adr-resolution-task.md | İki alanlı kimlik ve ADR çözümlemesi | Mimari / kimlik | P0-C | 2 mimari belge + ADR taslakları | Kimlik / rol / oturum izolasyonu, ADR-002 seçenek ve geçiş kararı | GAP — merkezi SaaS kimliği ile müşteri OIDC ilişkisi çözülmemiş | Yok |
| BC-SaaS-P0-H | docs/tasks/business-center-saas-p0-h-integrated-readiness-and-independent-review-task.md | Birleşik hazırlık ve bağımsız inceleme | P0 kapanış | P0-A…P0-G | integrated-readiness-review.md + task register | Tüm P0 tamamlandı, D-01 dokunulmadı, bağımsız inceleme | BLOCKED — P0-A/D/E/F/G gap'leri ve bağımsız review açık | Yok |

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


## 5. P0-H ayrıntılı kabul kriteri denetimi — 2026-12-20

Bu kayıt defterindeki P0 durumları, yalnızca dokümanların varlığına göre değil, görevlerin kendi zorunlu teslimat ve kabul kriterlerine göre güncellenmiştir. P0 görev dosyalarındaki `READY_FOR_EXECUTION` / `READY_FOR_HERMES` başlıkları tarihsel görev başlangıç etiketidir; P0-H kapanış veya uygulama izni anlamına gelmez.

### Açık kabul kriteri boşlukları
- **P0-A / P0-E:** Beş rolün açıklaması mevcut; ancak her rol için görev × araç × veri kapsamı × bütçe × insan onayı × audit matrisi doldurulmuş teslimat olarak bulunmuyor. Danışman stop'unun teknik enforcement yolu, escalation ve release approval zinciri de operasyonel akış düzeyinde tamamlanmalı.
- **P0-D:** Çalışma dalındaki kaynak varlığı not edildi; main/release desteği ve güncel HEAD CI kanıtı yok. Entegrasyon taslağında imza algoritması/anahtar yaşam döngüsü, approval token tek kullanımlılık ve yeniden PDP değerlendirmesi, replay store, event ordering/gap recovery, offline queue güvenliği ve idempotency kapsamı normatif sözleşme seviyesinde tamamlanmalı.
- **P0-F:** İki yıllık hafıza/telemetri saklama değerleri öneri olarak ayrıştırılmalı; her veri sınıfı için amaç, hukuki/sözleşmesel dayanak, veri sahibi, erişim, silme/hold ve müşteri onayı tanımlanmalı. İletişim yetkisi için grant/revoke, kanal doğrulaması, alıcı allowlist, frekans limiti ve audit alanları eksik.
- **P0-G:** “Merkezi SaaS oturumu” ile ADR-002 “müşteri OIDC birincil / yerel hesap yedek” yaklaşımı arasında açık bir seçenek kararı ve oturum akışı yok. Merkezi kimlik, federasyon, MFA sorumluluğu, hesap kurtarma ve personel/müşteri ayrımı netleştirilmeli. “MFA zorunlu” ifadesinin IdP tarafından mı yoksa SaaS tarafından mı enforce edildiği açıklanmalı.
- **P0-H:** Yukarıdaki maddeler kapatılmadan ve bağımsız mimari/güvenlik incelemesi yapılmadan READY/CLOSED verilemez.

### P1–P5 bağımlılık değerlendirmesi
- P1.1 kimlik/MFA → P0-G ve ADR-002 kararı.
- P1.2 tenant izolasyonu → kontrol düzlemi / müşteri veri düzlemi sahipliği ve tenant veri modeli kararı.
- P1.3 onboarding/billing → ödeme sağlayıcı token/reference modeli; ham PAN/CVV saklanmaması şartı.
- P2.1–P2.4 → P0-D imzalı connector sözleşmesi, sertifika yaşam döngüsü ve replay/offline davranışı.
- P3.1–P3.5 → P0-E görev/onay/audit/maliyet yetki matrisi ve P0-F müşteri talep/iletişim sınırı.
- P4.1–P4.4 → P0-D paket imza/sürüm uyumluluğu ve P0-E kontrollü operasyon modeli.
- P5.1–P5.4 → P0-H kapanışı, onaylı veri saklama/RPO/RTO hedefleri ve bağımsız test planı.

**Sonuç:** P0-H BLOCKED. P1–P5 görevleri planlı/blokeli kalır. Uygulama izni yoktur.
