# Business Center SaaS — Görev Kayıt Defteri

**Durum:** DRAFT — BAĞIMSIZ İNCELEME TALEBİ AÇIK (İNCELEYİCİ ATANMADI)
**Tarih:** 2026-12-20 (rev. 3 — kanonik sayımlar)
**Task:** P0-H (BC-SaaS-P0-H)
**Kanonik envanter (kanıt: `docs/architecture/business-center-saas-file-inventory-reconciliation.md`):**
- Kapsam A — P0–P5 iş görevleri: **32**
- Kapsam B — koordinasyon dosyaları: **5**
- Kapsam C — BC-SaaS mimari belgeleri: **21**
- Toplam BC-SaaS envanteri (A+B+C): **58**
- D-01 (`mai01-d01-*`): **38** (dokunulmadı)

Eski "37" ve "44" ifadeleri farklı/eksik kapsamları sayıyordu; artık yalnızca yukarıdaki adlandırılmış kapsamlar kullanılır.

---

## 1. P0 — Ürün Sözleşmesi ve Mimari Hizalama

| ID | Path | Amaç | Owner / agent rolü | Bağımlılık | Teslimat | Kabul kriteri özeti | Durum | Uygulama izni |
|---|---|---|---|---|---|---|---|---|
| BC-SaaS-P0 | docs/tasks/bc-saas-p0-core-alignment-task.md | Ürün yönünü mevcut ADR / veri modeli / güvenlik modeli ile tutarlı hale getirme | Mimari | P0-A, P0-B, P0-C | business-center-saas-alignment-report.md | Çelişki matrisi, ADR önerileri, MAI-01 kontrolü | DOCUMENTED — bağımsız review ve gap kapanışı bekliyor | Yok |
| BC-SaaS-P0-A | docs/tasks/bc-saas-p0-a-internal-org-task.md | İç Hermes organizasyonu ve yetki matrisi | Mimari / operasyon | Ürün planı §13 + mevcut güvenlik mimarisi | Hizalama raporu §D-4 | 5 rol, tam rol×görev×araç×veri×bütçe×onay matrisi | DOCUMENTED — matris tamamlandı; bağımsız review bekliyor | Yok |
| BC-SaaS-P0-B | docs/tasks/bc-saas-p0-b-crm-agent-task.md | Müşteri İlişkileri Ajanı mimarisi | Müşteri operasyonu | Ürün planı §14 + veri sınırı ve güvenlik mimarisi | Hizalama raporu §D-5 | CRM ajanı, tenant izolasyonu | DOCUMENTED — saklama/egress ve iletişim izni tamamlandı; bağımsız review bekliyor | Yok |
| BC-SaaS-P0-C | docs/tasks/bc-saas-p0-c-two-zone-console-task.md | İki alanlı SaaS yönetim modeli | Mimari / kimlik | Ürün planı §2–§5, §9, §13–14 + mevcut ADR/güvenlik belgeleri | Hizalama raporu §D-6 | İki alan, rol / veri izolasyonu | DOCUMENTED — sahiplik P0-G'ye net; kimlik kararı açık | Yok |
| BC-SaaS-P0-D | docs/tasks/business-center-saas-p0-d-mai01-workers-integration-task.md | MAI-01 / Workers entegrasyon sözleşmesi | Güvenlik / entegrasyon | Ürün planı §2, §3, §7, §10, §12 | mai01-workers-business-center-integration.md + kaynak denetim raporu | Entegrasyon sözleşmesi, kaynak doğrulama | DOCUMENTED — kaynak BLOCKED (klon/engellenmiş erişim); imzalı talimat ve onay protokolü tamamlandı; bağımsız review bekliyor | Yok |
| BC-SaaS-P0-E | docs/tasks/business-center-saas-p0-e-internal-hermes-operating-model-task.md | İç Hermes işletim modeli | İç operasyon | P0-A, P0-C | mobi-ai-internal-hermes-operating-model.md + console spec | 5 rol, yönetim konsolu, tam işletim matrisi ve escalation | DOCUMENTED — rol matrisi, escalation, onay akışı tamamlandı; bağımsız review bekliyor | Yok |
| BC-SaaS-P0-F | docs/tasks/business-center-saas-p0-f-customer-relations-agent-contract-task.md | Müşteri İlişkileri Ajanı sözleşmesi | Müşteri operasyonu | P0-B, P0-C | 3 mimari belge | CRM sözleşmesi, hafıza sınırı, talep döngüsü, saklama ve iletişim izinleri | DOCUMENTED — saklama/egress, iletişim grant/revoke ve veri yaşam döngüsü tamamlandı; bağımsız review bekliyor | Yok |
| BC-SaaS-P0-G | docs/tasks/business-center-saas-p0-g-two-zone-saas-identity-and-adr-resolution-task.md | İki alanlı kimlik ve ADR çözümlemesi | Mimari / kimlik | P0-C | 2 mimari belge + ADR taslakları | Kimlik / rol / oturum izolasyonu, ADR-002 seçenek ve geçiş kararı | DOCUMENTED — ADR-002 ile merkezi SaaS oturumu ilişkisi seçenekli karar; ADR-11…ADR-14 taslak; bağımsız review bekliyor | Yok |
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

## 5. P4 — Mobi AI Servis / Kurulum Operasyonu

| ID | Path | Amaç | Bağımlılık | Durum | Uygulama izni |
|---|---|---|---|---|---|
| BC-SaaS-P4.1 | docs/tasks/bc-saas-p4-mobi-ai-operations-1-catalog-task.md | Ajan katalog / paketleri ve sürümlü manifestler | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P4.2 | docs/tasks/bc-saas-p4-mobi-ai-operations-2-service-request-task.md | Müşteri için ajans kurulum / değişiklik talebi | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P4.3 | docs/tasks/bc-saas-p4-mobi-ai-operations-3-provisioning-task.md | Güvenli provisioning, rollout, rollback ve destek erişim akışı | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P4.4 | docs/tasks/bc-saas-p4-mobi-ai-operations-4-reports-task.md | Kurulum ve servis operasyon raporları | P0-D | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |

---

## 6. P5 — Üretim Sertleştirme ve Ölçek

| ID | Path | Amaç | Bağımlılık | Durum | Uygulama izni |
|---|---|---|---|---|---|
| BC-SaaS-P5.1 | docs/tasks/bc-saas-p5-production-hardening-1-security-review-task.md | Bağımsız güvenlik incelemesi ve tenant izolasyon saldırı testleri | P0-H | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P5.2 | docs/tasks/bc-saas-p5-production-hardening-2-backup-dr-task.md | Yük, yedekleme, felaket kurtarma, gözlemlenebilirlik | P0-H | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P5.3 | docs/tasks/bc-saas-p5-production-hardening-3-export-delete-task.md | Veri saklama, dışa aktarma, offboarding ve silme kanıtı | P0-H | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |
| BC-SaaS-P5.4 | docs/tasks/bc-saas-p5-production-hardening-4-accessibility-task.md | Erişilebilirlik, mobil kullanım ve müşteri kabul testleri | P0-H | PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL | Yok |

---

## 7. UX / Tasarım Girdisi (Uygulama izni yok)

| ID | Path | Amaç | Bağımlılık | Durum | Uygulama izni |
|---|---|---|---|---|---|
| BC-UX-OFFICE-01 | docs/tasks/tenant-office-digital-workforce-visual-task.md | Kiracı ofis / dijital iş gücü görsel konsepti | Ürün planı §13–17 | DESIGN_INPUT / NOT_APPROVED_FOR_IMPLEMENTATION | Yok |

---

## 7.5 Koordinasyon dosyaları (Kapsam B — 5 dosya)

| # | Path | Rol | Durum |
|---|---|---|---|
| 1 | docs/tasks/business-center-saas-plan-alignment-task.md | Orijinal hizalama görevi | TAMAMLANDI (taslak çıktı) |
| 2 | docs/tasks/business-center-saas-p0-gap-closure-hermes-task.md | P0 gap-closure görevi | UYGULANDI (6003db3) |
| 3 | docs/tasks/business-center-saas-p0-reconciliation-and-independent-review-task.md | Birleşik tutarlılık + inceleme hazırlığı | UYGULANIYOR (bu görev) |
| 4 | docs/tasks/business-center-saas-task-register.md | Bu kayıt defteri | AKTİF |
| 5 | docs/tasks/business-center-saas-p0-independent-review-request.md | Bağımsız inceleme talebi + paket | **AÇIK — İNCELEYİCİ ATANMADI** |

> **Dışlanan meta-görev:** `docs/tasks/business-center-saas-p0-final-evidence-verification-task.md` (bu doğrulama görevi) envantere dahil edilmemiştir; B kapsamı 5 olarak kalır. Bu dosya yalnızca envanterin doğrulanmasını yürür, Scope A/B/C'de sayılmaz.

---

## 8. Açık Çakışmalar ve Sahiplik

| Çakışan görev | Açıklama | Karar |
|---|---|---|
| P0-C vs P0-G | İkisi de iki alanlı model / Yönetim Konsolu | P0-G sahipli; P0-C planlama kapsamında |
| P0-A vs P0-E | İkisi de iç Hermes organizasyonu | P0-E sahipli; P0-A planlama kapsamında |
| P0-B vs P0-F | İkisi de Müşteri İlişkileri Ajanı | P0-F sahipli; P0-B planlama kapsamında |

---

## 9. P1–P5 → P0 Bağımlılık Kapıları

| P0 grubu | P1 | P2 | P3 | P4 | P5 |
|---|---|---|---|---|---|
| P0-C (ikili alan) | Kapalı | — | — | — | — |
| P0-G (kimlik) | Kapalı | — | — | — | — |
| P0-D (connector / mTLS) | — | Kapalı | — | Kapalı | — |
| P0-F (CRM ajanı) | — | — | Kapalı | — | — |
| P0-E (iç operasyon) | — | — | Kapalı | — | — |
| P0-H (tüm P0) | — | — | — | — | Kapalı |

---

## 10. Tutarlılık Notu

Önceki raporlarda üç farklı toplam sayı kullanıldı: "17 görev / 21 dosya", "37 dosya" ve "44 dosya". Üçü de farklı/eksik kapsamları sayıyordu ve hiçbiri tekrarlanabilir yöntemle üretilmemişti. Bu tutarsızlık `docs/architecture/business-center-saas-file-inventory-reconciliation.md` içinde `git ls-tree` kanıtıyla kapatıldı: **Kapsam A=32, B=5, C=21, A+B+C=58, D-01=38**. Bundan böyle kapsamı adlandırılmamış toplam sayı kullanılmaz.

### 10.1 Doğrulama kanıtları (bu görev)

- **Envanter sayımı:** `docs/scripts/count_p0_inventory.sh` (repo içinde, tekrarlanabilir betik) ile A=32, B=5, C=21, A+B+C=58 yeniden üretildi. Tüm 58 dosya `git cat-file` ile commit HEAD'te doğrulandı. Betik `docs/.hermes/cache/scratch/` dışında repo içinde kalıcıdır.
- **"35 regex" ifadesi:** commit `24170b1`'de regex `bc-saas-p[0-5]|business-center-saas-p[0-5]-|tenant-office-digital-workforce-visual-task` 32 Scope A dosyası + 3 Scope B koordinasyon dosyası (gap-closure, reconciliation, independent-review-request) = 35 verebildi. "B" etiketi yanlıdı: regex 5'den sadece 3'ünü yakalar. `HEAD`'de (`f9d49f7`) `final-evidence-verification-task.md` eklendiğiyle regex 36 olur. Doğru sayım: açık liste A=32, B=5, C=21, toplam 58.
- **D-01/D-01.1 diff:** `git diff --name-only 6003db3c1cb535e4f6df8551448bea2e4b59a00c HEAD` → boş. `mai01-d01` ailesi hiçbir yolda değişiklik göstermedi. D-01 dosya sayısı HEAD'te 38 (değişmedi).

### 10.2 Değişen dosyalar (6003db3..HEAD)

1. docs/architecture/business-center-identity-options-and-adr-resolution.md
2. docs/architecture/business-center-saas-file-inventory-reconciliation.md
3. docs/architecture/business-center-saas-p0-cross-audit-findings.md
4. docs/architecture/business-center-saas-p0-integrated-readiness-review.md
5. docs/architecture/business-center-saas-p0-progress-report.md
6. docs/architecture/customer-data-retention-and-communication-permissions.md
7. docs/architecture/mai01-workers-signed-command-and-approval-protocol.md
8. docs/tasks/business-center-saas-p0-final-evidence-verification-task.md
9. docs/tasks/business-center-saas-p0-independent-review-request.md
10. docs/tasks/business-center-saas-p0-reconciliation-and-independent-review-task.md
11. docs/tasks/business-center-saas-task-register.md

D-01/D-01.1 dosyası hiçbiri değil.


---

## 11. P0-H ayrıntılı kabul kriteri denetimi — 2026-12-20

> **Rev. 3 notu (birleşik tutarlılık görevi):** Bu bölümün aşağıdaki "Açık kabul kriteri boşlukları" listesi P0 gap-closure öncesi durumu yansıtır. Güncel kanıt durumları için: `business-center-saas-p0-cross-audit-findings.md` (F-1…F-6), `business-center-saas-file-inventory-reconciliation.md` (sayılar), `business-center-saas-p0-independent-review-request.md` §4 (P0 kabul kriteri kanıt tablosu) ve §8 (birleşik açık karar listesi). Özet: P0-A/B/C/E/F/G DOCUMENTED (bulgularla), P0-D PARTIAL (main/CI NOT VERIFIED), P0-H **BLOCKED — inceleyici atanmadı**.

Bu kayıt defterindeki P0 durumları, yalnızca dokümanların varlığına göre değil, görevlerin kendi zorunlu teslimat ve kabul kriterlerine göre güncellenmiştir. P0 görev dosyalarındaki `READY_FOR_EXECUTION` / `READY_FOR_HERMES` başlıkları tarihsel görev başlangıç etiketidir; P0-H kapanış veya uygulama izni anlamına gelmez.

### Açık kabul kriteri boşlukları
- **P0-A / P0-E:** Beş rol için görev × araç × veri kapsamı × bütçe × insan onayı × audit matrisi tamamlandı; Danışman stop'unun teknik enforcement yolu, escalation ve release approval zinciri operasyonel akış düzeyinde belgelendi.
- **P0-D:** Çalışma dalındaki kaynak varlığı not edildi; main/release desteği ve güncel HEAD CI kanıtı yok. Entegrasyon taslağında imza algoritması/anahtar yaşam döngüsü, approval token tek kullanımlılık ve yeniden PDP değerlendirmesi, replay store, event ordering/gap recovery, offline queue güvenliği ve idempotency kapsamı normatif sözleşme seviyesinde belgelendi.
- **P0-F:** İki yıllık hafıza/telemetri saklama değerleri `PENDING_HUMAN_LEGAL_APPROVAL` olarak işaretlendi; her veri sınıfı için amaç, hukuki/sözleşmesel dayanak, veri sahibi, erişim, silme/hold ve müşteri onayı tanımlanır. İletişim yetkisi için grant/revoke, kanal doğrulaması, alıcı allowlist, frekans limiti ve audit alanları tanımlanır.
- **P0-G:** "Merkezi SaaS oturumu" ile ADR-002 "müşteri OIDC birincil / yerel hesap yedek" yaklaşımı arasında açık seçenek kararı ve oturum akışı tanımlanır. Merkezi kimlik, federasyon, MFA sorumluluğu, hesap kurtarma ve personel/müşteri ayrımı netleştirilir. "MFA zorunlu" ifadesinin IdP tarafından mı yoksa SaaS tarafından mı enforce edildiği açıklanır.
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

---

### 10.3 Section A…G zorunlu teknik düzeltme bulguları (rev. 5)

| ID | Önceki durum | Yapılan düzeltme | Doğrulama | Kalan risk | Yeni durum | Sorumlu |
|---|---|---|---|---|---|---|
| F-01 | Envanter betiği sabit yoldu; B/C sayısı otomatik doğrulanmıyordu; D-01 sayısı manuel | `docs/scripts/count_p0_inventory.sh` yeniden yazıldı: dinamik repo yolu, B/C beklenen-değer kontrolü, D-01 otomatik sayım, fail-closed diff | `count_p0_inventory.sh HEAD` → A=32, B=5, C=21, toplam 58, D-01=38, diff boş | Betik yeni dosyalar eklendiğinde listeleri güncellemeyi unutabilir | DÜZELTİLDİ | Hermes |
| F-02 | Negatif test yok | 5 negatif test (geçersiz base SHA, geçersiz target SHA, D-01 grep, duplicate path, missing path) | Tüm negatif testler çıkış kodu 1 döndürdü | Negatif test senaryoları kısımlı | DÜZELTİLDİ | Hermes |
| F-03 | P0-D imza algoritması, anahtar yaşam döngüsü, offline queue kontrolleri yüksek seviyedeydi | `mai01-workers-signed-command-and-approval-protocol.md` rev.2: Ed25519 varsayılan önerisi, anahtar rotasyon/iptal, replay store, atomik tüketim, event ordering, gap detection, egress negatif testleri | Belge inceleme; uygulama kodu yok | Algoritma seçimi henüz PROPOSED (insan kararı) | DÜZELTİLDİ (öneri olarak) | Hermes |
| F-04 | P0-F saklama süresinde "2 yıl" gibi sabit varsayılan vardı | `customer-data-retention-*` ve `customer-relations-memory-*` rev.2: tüm süreler `PENDING_HUMAN_LEGAL_APPROVAL`; grant/revoke durum makinesi; test kriterleri CI-01…CI-10 | Belge inceleme; kod yok | Saklama süresi henüz insan kararı | DÜZELTİLDİ | Hermes |
| F-05 | P0-G Q-1…Q-10 sadece soru sahibi ile sınırlıydı | `business-center-identity-options-and-adr-resolution.md` rev.3: her Q için mevcut durum, güvenlik etkisi, seçenekler, öneri, karar sahibi; karar matrisi eklendi | Belge inceleme; kod yok | Tüm Q kararları OPEN | DÜZELTİLDİ | Hermes |
| F-06 | İç Hermes matrisinde detaylı allow/deny/onay yoktu; break-glass eksikti | `mobi-ai-internal-hermes-permission-and-operating-matrix.md` rev.2: detaylı izin matrisi, break-glass (iki kişili onay), Danışman stop teknik enforcement | Belge inceleme; kod yok | Break-glass POLICY henüz PROPOSED | DÜZELTİLDİ | Hermes |
| F-07 | Workers kaynak/CI kanıtı eski phrasing ileydi | `mai01-workers-source-provenance-audit.md` rev.2: entegrasyon durumu özeti, main/release/CI BLOCKED, kaynak main'e taşınmayacak | `git ls-remote` kanıtı; kaynak erişimi engelli | Kaynak/CI hâlâ NOT_VERIFIED | GÜNCELLENDİ | Hermes |

**Tüm bulgular öneri niteliğinde; hiçbiri insan kararı gerektiren bir değeri kesinleştirmedi.** ADR'ler hâlâ taslak; P1–P5 blokeli; P0-H `BLOCKED`. Resmi bağımsız inceleyici atanmamış.

