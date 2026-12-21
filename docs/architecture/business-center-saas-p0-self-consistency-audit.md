# Business Center SaaS — P0 Self-Consistency Audit

**Status:** SELF_REVIEW_COMPLETE — INDEPENDENT REVIEW REQUIRED
**Date:** 2026-12-20 (rev. 2 — P0 zorunlu teknik düzeltme)
**Branch:** `feature/business-center-saas-product-plan`
**Scope:** Product plan §§1–18, P0 task set, task register, P1–P5 task dependencies and acceptance criteria.
**Important:** This is a self-consistency audit by the document authoring workflow, not an independent architecture or security review. It does not approve implementation.

---

## 1. Executive result

| Area | Result | Evidence / reason |
|---|---|---|
| P0 task inventory (Scope A) | PASS | 32 P0–P5 task files, enumerated by explicit path list; verified with `git cat-file` against HEAD. |
| Coordination files (Scope B) | PASS | 5 coordination files, all present at HEAD. |
| P0 architecture documents (Scope C) | PASS | 21 BC-SaaS architecture documents, all present at HEAD. |
| Total BC-SaaS inventory (A+B+C) | PASS | 58 files; reproducible count via `docs/scripts/count_p0_inventory.sh HEAD`. |
| P0 dependency graph | PASS after correction | P0 core and P0-A/B/C previously formed a circular dependency. Task dependencies/register were corrected so P0-A/B/C are parallel work packages and P0-H is the aggregate closure gate. |
| P0-A…P0-G coverage | PARTIAL | Draft architecture deliverables exist, but acceptance evidence and cross-document decisions still require review. See Section 13 findings (F-01…F-07). |
| P0-D Workers provenance | BLOCKED / PARTIAL | Source found on `work/mobi-ai-architecture-review` at `cf18a7984cb29931564ef8f7844d8b15af3ac02c`, not on main. Current HEAD CI evidence not verified; integration is a proposal, not a live implementation. |
| P1–P5 readiness | BLOCKED | Task files exist, but register implementation permission remains “Yok”. P1–P5 must not start before P0 closure and explicit human approval. |
| Independent review | REQUIRED | No independent reviewer has reviewed this package. |
| D-01 / D-01.1 | VERIFIED UNCHANGED AGAINST BASELINE | All 38 D-01/D-01.1-related paths in the current tree match baseline commit `10184e45d00e1a6001baec64f6aeae5b5c17dd47` by blob SHA; no additions, removals or content changes. `git diff 6003db3c1cb535e4f6df8551448bea2e4b59a00c..HEAD` shows no `mai01-d01*` path. |
| Tenant Office visual concept | DRAFT / OPEN | Visual task is separate; further user reference images are pending. It does not block the non-visual P0 audit. |

## 2. P0 dependency and inventory corrections

### 2.1 Circular dependency

The previous graph had:
- P0 core task depending on P0-A, P0-B and P0-C.
- P0-A, P0-B and P0-C each depending on P0 core.

This was circular. The task definitions and register were corrected:
- P0 core is based on the product plan and existing architecture source documents.
- P0-A/B/C are parallel specialist work packages, not prerequisites for starting the P0 core analysis.
- P0-H remains the integrated closure gate over P0 and P0-A…P0-G.

### 2.2 Exact counts (canonical scopes)

The current repository tree was enumerated by explicit path list (not regex):

| Scope | Count | Contents |
|---|---|---|
| A — P0–P5 task files | 32 | P0: 9 + P1: 5 + P2: 4 + P3: 5 + P4: 4 + P5: 4 + UX: 1 |
| B — Coordination files | 5 | plan-alignment, gap-closure, reconciliation, task-register, independent-review-request |
| C — BC-SaaS architecture documents | 21 | plan, alignment-report, readiness, progress, self-audit, inventory, cross-audit, kimlik ×2, two-zone, retention, CRM ×3, workers ×3, iç Hermes ×3, ofis konsepti |
| **A+B+C total** | **58** | BC-SaaS inventory |
| D-01/D-01.1 (`mai01-d01-*`) | 38 | Unchanged against baseline |

The `count_p0_inventory.sh` script verifies all counts fail-closed (commit reference validation, per-scope expected counts, cross-scope duplicate detection, D-01 diff protection). Negative tests (invalid base SHA, invalid target SHA, missing path, duplicate path, wrong expected count) all exit non-zero.

The previous register's "31 task files + 1 alignment report = 32" count was incorrect; it mixed scopes and under-counted coordination and architecture files. The canonical count is A=32, B=5, C=21, total 58.

## 3. Cross-document findings and repairs

| ID | Finding | Severity | Action / disposition |
|---|---|---|---|
| AUD-01 | P0 dependency cycle | High | Corrected in P0 core, P0-A/B/C task definitions and task register. |
| AUD-02 | Inventory file count off by one | Medium | Corrected to canonical scopes: A=32, B=5, C=21, total 58; D-01=38 unchanged. |
| AUD-03 | P1.1 said PDP already exists in `mobi_platform`, implying it is available in the Business Center repository | High | Corrected. MAI-01/Workers is a separate customer-side component; source provenance remains subject to P0-D. |
| AUD-04 | P3.4 said Danışman stop could be removed with “owner approval” | Critical | Corrected to require only the pre-authorized human reversal procedure under existing MAI-01 decisions; generic owner approval/UI action is insufficient. |
| AUD-05 | P5.1 covered S-01…S-08 while the alignment plan defines S-01…S-14 | Medium | Corrected task scope to S-01…S-14. |

## 4. P0 zorunlu teknik düzeltme bulguları — Section A…G (rev. 5)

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

## 5. Remaining gaps / decisions

### G-01 — P0-D source and integration evidence
Workers source is not present in the inspected main branch; it was found on a work branch. Current branch CI status, release/tag status, deployable package provenance and live API/mTLS interoperability remain unverified. Keep integration implementation blocked until source ownership, supported branch/release, and contract tests are evidenced.

### G-02 — ADR and identity decision
ADR-11…ADR-14 remain proposals. ADR-002 customer OIDC primary / local fallback must not be silently replaced by a central identity broker. P1.1 remains blocked until the authorized human resolves the identity architecture and P0-H is accepted.

### G-03 — P1.3 payment data boundary
“Credit card/billing metadata” is too broad. The design must explicitly prohibit storage of raw PAN, CVV or full card credentials in the Business Center control plane; retain only payment-provider customer/payment-method references and permitted billing metadata. This needs to be added to the task/data model before implementation.

### G-04 — P1.2 database isolation mechanism
The task lists RLS / separate schema but does not settle which data belongs to the central control plane versus customer data plane. Do not treat this as permission to centralize customer data. ADR-001 and the tenant data boundary remain authoritative pending a documented decision.

### G-05 — P4.3 support grant duration
The task's “default 4 hours” is a proposed value, not an approved policy. Mark it as a configurable proposal pending human approval; access must remain scoped, customer-approved, time-limited, revocable and audited.

### G-06 — P5.2 recovery objectives
RPO 1 hour / RTO 4 hours are proposed service targets. They require business/SLA approval and tested evidence; they are not yet accepted requirements.

### G-07 — P5.3 retention periods
A flat two-year retention rule must not override data-class-specific retention, legal requirements, customer contract, minimization, or deletion obligations. Each record class needs a justified retention basis and offboarding/deletion evidence.

### G-08 — Task status labels
Several P1–P5 task files say `READY_FOR_EXECUTION`, while the task register says implementation permission is “Yok”. This is ambiguous. Treat every P1–P5 item as planned but blocked until P0 closure and explicit human approval; do not infer authorization from the task header.

### G-09 — Independent review
This audit is not independent. A separate reviewer must examine the P0 package, especially source provenance, identity/ADR resolution, data egress, approval semantics, stop/reversal, tenant isolation and retention.

## 6. P1–P5 dependency gate

- P1: blocked by P0-H closure, identity ADR resolution and explicit implementation approval.
- P2: blocked by P0-D source/contract evidence and explicit implementation approval.
- P3: blocked by P0-E/F/G operational contracts, MAI-01 approval semantics and explicit implementation approval.
- P4: blocked by P0-D/P0-E operational and provisioning contracts, support-grant policy and explicit implementation approval.
- P5: blocked by P0-H closure; independent security review and approved service/retention objectives are prerequisites.

Task files are planning artifacts, not execution authorization.

## 7. Protected boundaries

This audit does not authorize or perform:
- Application code, SQL, migration, API, UI, infrastructure or deployment work.
- PR creation, merge or protected-branch changes.
- ADR acceptance.
- Any D-01/D-01.1 modification or D-01.2 start.
- Customer-system access or customer-data retrieval.
- P1–P5 implementation.

MAI-01 remains the sole policy authority on the customer side. DENY and REQUIRE_APPROVAL do not start execution. Danışman stop remains in force until a reversal permitted by existing MAI-01 decisions is performed by an authorized human.

## 8. Required next steps

1. Independent architecture/security review of P0 deliverables.
2. Resolve G-01…G-08 with evidence or explicit human decisions.
3. Independent reviewer should re-check D-01/D-01.1 baseline hashes as part of the review.
4. Only after independent review and human approval, reclassify eligible P1–P5 tasks for execution.
5. Keep Tenant Office visual design provisional until the user supplies the remaining reference images.


