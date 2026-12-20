# BC-SaaS — Dosya Envanteri ve Sayım Uzlaştırma Raporu

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION
**Tarih:** 2026-12-20
**Görev:** BC-SaaS-P0 Birleşik Tutarlılık Düzeltmesi — Madde 1
**Referans commit:** `6003db3c1cb535e4f6df8551448bea2e4b59a00c` (bu rapor `d8e2c8f` üzerinde yazıldı)
**Dal:** `feature/business-center-saas-product-plan`

---

## 1. Sorun

Önceki belgelerde aynı "dosya sayısı" ifadesi farklı sayılarla kullanıldı:

| Rapor | İddia | Kaynak |
|---|---|---|
| Task register | "Toplam görev: 32 / Toplam dosya: 37 (32 görev + 5 mimari)" | commit 6003db3 |
| Integrated readiness review | "Toplam envanter dosyası: 32 + 12 = 44" | commit 6003db3 |
| Progress report §8 | "P0 9 + P1 5 + P2 4 + P3 5 + P4 4 + P5 4 + UX 1 = 32 görev dosyası; 4 yeni mimari belge + hizalama raporu = 5 mimari belge; toplam 37" | commit 6003db3 |

Üç sayı üç farklı kapsamı karıştırdı: (a) yalnızca yeni yazılan mimari belgeler, (b) BC-SaaS ile ilişkili tüm mimari belgeler, (c) koordinasyon dosyaları. Tahminle uzlaştırılmadı; aşağıda gerçek Git ağacından tekrarlanabilir envanter kullanıldı.

## 2. Envanter yöntemi (tekrarlanabilir)

```bash
git -C mobi-ai-business-center ls-tree -r --name-only <SHA> docs/tasks/
git -C mobi-ai-business-center ls-tree -r --name-only <SHA> docs/architecture/
```

Commit `d8e2c8f` (bu görevin başlangıcı) için gerçek sayılar:

| Kapsam | Sayı | Not |
|---|---|---|
| Toplam depo dosyası | 201 | kod, config, docs dahil |
| `docs/` ağacı | 118 | docs/, design/, tasks/, architecture/ |
| `docs/tasks/` | 81 | BC-SaaS + D-01 + diğer |
| `docs/architecture/` | 33 | BC-SaaS + genel mimari |
| D-01 (`mai01-d01-*`) dosyaları | 38 | değişmedi (bkz. §5) |

## 3. Kapsam tanımları (kanonik)

Bundan böyle BC-SaaS belgelerinde yalnızca aşağıdaki adlandırılmış kapsamlar kullanılacak; çıplak "dosya sayısı" ifadesi kullanılmayacak.

### Kapsam A — P0–P5 iş görevleri (32 dosya)

| Alt grup | Sayı | Dosyalar |
|---|---|---|
| P0 (bc-saas-p0-*) | 4 | core-alignment, a-internal-org, b-crm-agent, c-two-zone-console |
| P0 (business-center-saas-p0-*) | 5 | d-mai01-workers, e-internal-hermes, f-customer-relations, g-two-zone-saas-identity, h-integrated-readiness |
| P1 | 5 | core-saas-1…5 |
| P2 | 4 | customer-connection-1…4 |
| P3 | 5 | customer-workspace-1…5 |
| P4 | 4 | mobi-ai-operations-1…4 |
| P5 | 4 | production-hardening-1…4 |
| UX | 1 | tenant-office-digital-workforce-visual-task |
| **Toplam A** | **32** | |

### Kapsam B — BC-SaaS koordinasyon dosyaları (5 dosya)

| # | Dosya |
|---|---|
| 1 | docs/tasks/business-center-saas-plan-alignment-task.md |
| 2 | docs/tasks/business-center-saas-p0-gap-closure-hermes-task.md |
| 3 | docs/tasks/business-center-saas-p0-reconciliation-and-independent-review-task.md |
| 4 | docs/tasks/business-center-saas-task-register.md |
| 5 | docs/tasks/business-center-saas-p0-independent-review-request.md (bu görevde eklenir) |

### Kapsam C — BC-SaaS mimari belgeleri (21 dosya)

BC-SaaS planı kapsamında yazılmış veya BC-SaaS kararı üreten mimari belgeler (bu görev commit'i sonrası):

| # | Dosya |
|---|---|
| 1 | business-center-saas-product-plan.md |
| 2 | business-center-saas-alignment-report.md |
| 3 | business-center-saas-p0-integrated-readiness-review.md |
| 4 | business-center-saas-p0-progress-report.md |
| 5 | business-center-saas-p0-self-consistency-audit.md |
| 6 | business-center-saas-file-inventory-reconciliation.md (bu dosya) |
| 7 | business-center-identity-and-session-model.md |
| 8 | business-center-identity-options-and-adr-resolution.md |
| 9 | business-center-two-zone-access-model.md |
| 10 | customer-data-retention-and-communication-permissions.md |
| 11 | customer-relations-agent-contract.md |
| 12 | customer-relations-memory-and-data-boundary.md |
| 13 | customer-request-lifecycle.md |
| 14 | mai01-workers-business-center-integration.md |
| 15 | mai01-workers-signed-command-and-approval-protocol.md |
| 16 | mai01-workers-source-provenance-audit.md |
| 17 | mobi-ai-internal-hermes-operating-model.md |
| 18 | mobi-ai-internal-hermes-permission-and-operating-matrix.md |
| 19 | mobi-ai-management-console-spec.md |
| 20 | tenant-office-digital-workforce-visual-concept.md |
| 21 | business-center-saas-p0-cross-audit-findings.md (bu görevde eklendi — çapraz denetim) |

Bu görevde eklenen: 6 (envanter) ve 21 (cross-audit) — toplam C = 21 (bu görev commit'i sonrası).

### Kapsam D — Referans alınan genel mimari belgeler (yalnızca okundu; BC-SaaS envanterine sayılmaz)

adr.md, tenant-isolation.md, security-threat-model.md, data-boundary.md, data-model.md, platform-architecture.md, roadmap.md, mai01-integration.md, mai01-business-center-integration-architecture.md, mai01-trusted-server-and-data-architecture.md, README.md, ASAMA2-TESLIM-RAPORU.md, mimari-sunum.html, furniture-workflows.md.

## 4. Sayı uzlaştırması

| Eski ifade | Ne kastediyordu | Doğru kanonik karşılığı |
|---|---|---|
| "32 görev dosyası" | Kapsam A | **32 (Kapsam A)** ✓ doğru |
| "37 toplam dosya (32+5)" | Kapsam A + yalnızca yeni/yakın yazılmış 5 mimari belge | eksik kapsam; artık kullanılmayacak |
| "44 toplam envanter (32+12)" | Kapsam A + eksik listelenmiş 12 mimari belge | eksik/yanlış liste; artık kullanılmayacak |
| "5 mimari belge" | matrix, retention, identity-options, signed-command-protocol, alignment-report | Kapsam C'nin alt kümesi |

**Kanonik sayılar (bu görev commit'i sonrasında geçerli):**
- Kapsam A: **32** görev dosyası
- Kapsam B: **5** koordinasyon dosyası
- Kapsam C: **21** BC-SaaS mimari belgesi (bu görevde eklenen 2 dosyayla: envanter + cross-audit)
- **Toplam BC-SaaS envanteri (A+B+C): 58**
- D-01 dosyaları: **38** (dokunulmadı, §5)

## 5. D-01 / D-01.1 dokunulmazlık kanıtı

`git diff 6003db3 HEAD --name-only` çıktısında hiçbir `mai01-d01*` dosyası yoktur. D-01 ailesi 38 dosya olarak aynıdır:

```bash
git ls-tree -r --name-only HEAD | grep -c 'mai01-d01'   # → 38
```

Bu görev ve önceki gap-closure görevi yalnızca `docs/architecture/business-center-saas-*`, `docs/architecture/mobi-ai-*`, `docs/architecture/customer-*`, `docs/architecture/mai01-workers-*`, `docs/architecture/business-center-identity-*`, `docs/architecture/business-center-two-zone-*`, `docs/architecture/tenant-office-*` ve `docs/tasks/bc-saas-*`, `docs/tasks/business-center-saas-*`, `docs/tasks/tenant-office-*` dosyalarını değiştirdi.

## 6. '35 regex' ifadesinin aciklamasi

Kullanilan regex: `bc-saas-p[0-5]|business-center-saas-p[0-5]-|tenant-office-digital-workforce-visual-task`

| Durum | Regex eslesme sayisi | Aciklama |
|---|---|---|
| Commit `24170b1` (onceki teslimat) | 35 | 32 Scope A gorev dosyasi + 3 Scope B koordinasyon dosyasi (gap-closure, reconciliation, independent-review-request). final-evidence-verification-task.md henuz yoktu. |
| Commit `HEAD` (`f9d49f7`) | 36 | Yukaridaki 35 + final-evidence-verification-task.md (bu dogrulama aracı). |

Kacinilmaz sonuc: regex **Scope B'nin 5 dosyasindan sadece 3'unu** yakalar. Kalan 2'si (`business-center-saas-plan-alignment-task.md`, `business-center-saas-task-register.md`) `p[0-5]-` kalipine uymadigi icin eslesmez. Dolayisiyla "35 = 32 A + 3 B" ifadesinin "B" kismi yanlidir; dogru okunmus "35 = 32 A + 3 (B'nin 3'usu)"dur. Su anki HEAD'de 36 olur.

Duzgun sayim yontemi: bu dosyanin basindaki acik Scope A/B/C dosya listeleri (A=32, B=5, C=21, toplam 58). Regex eslesme sayisi asla dosya sayisi yerine kullanilmaz.

## 7. Kural

Bundan böyle üç raporun hiçbiri kapsamı adlandırılmamış "toplam dosya sayısı" vermeyecek. Sayım verirken "Kapsam A=32 / B=5 / C=21 / A+B+C=58 / D-01=38 (dokunulmadı)" formatı kullanılacak.
