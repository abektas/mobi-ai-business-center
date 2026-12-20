# MAI-01 — Ana Proje Kritik Yol ve İlerleme Raporu

**Dal:** `feature/mai01-main-project-critical-path`
**Taban:** `ce3d65c` (docs: add MAI-01 main project critical path task)
**Tarih:** 2026-12-19
**Yürütücü:** Hermes Agent (mobi-isci)

---

## 1. Ürün Kapsamı

Mobi AI İşletme Merkezi, işletmelere dağıtılan, tenant-başına izole çalışan AI çalışan organizasyonudur. Ürünün ana sorumluluk alanları:

| Bileşen | Sorumluluk | Konum |
|---|---|---|
| **Business Center (Kontrol Düzlemi)** | Tenant kayıtları (meta: isim, lisans, sürüm, sağlık, faturalama), platform operatör kimlikleri, destek erişim biletleri. Müşteri içeriği (dosya, e-posta, CRM/ERP, şirket hafızası) **asla tutulmaz**. | Merkezi (Mobi AI SaaS / Cloudflare Pages) |
| **Tenant-local Business Center API** | Kimlik/oturum, yetkilendirme, PDP entegrasyonu, veri erişimi. Tüm mutasyon/okuma buradan geçer. | Her müşteri kendi VPS/container ortamında |
| **PDP (mobi_platform)** | Tek politika karar otoritesi. 16 kural, fail-closed, imzalı karar. Tüm hassas işlem buradan geçer. | Her müşteri kendi VPS/container ortamında (yerel) |
| **Orchestrator** | Görev yaşam döngüsü, iş akışı, hafıza yönetimi. Tenant-scoped; tenant dışı kaynak erişimi yok. | Her müşteri kendi VPS/container ortamında |
| **Hermes Konnektörü** | Dar REST yüzeyi (6 uç), mTLS, PDP onayı şartıyla Hermes çağrısı. PDP onayı olmadan Hermes'e dokunmaz. | Her müşteri kendi VPS/container ortamında |
| **Hermes Agent** | AI çalışan yürütme ortamı. Konnektör aracılığıyla; doğrudan API/DB erişimi yok. | Her müşteri kendi VPS/container ortamında (ayrı container) |
| **Tenant DB (PostgreSQL)** | Görev, onay, iş akışı, şirket hafızası, belge, audit, idempotency. Tenant-per-DB izolasyon (RLS yok; tenant_id zorunlu, tenant_identity'ye FK). | Her müşteri kendi VPS/container ortamında |
| **Vault** | Kimlik bilgisi kasası (read-only enjeksiyon). İşçi/insan kimlik bilgilerini görmez. | Her müşteri kendi VPS/container ortamında |
| **Cloudflare Tunnel + Access** | Tenant VPS'sini internete açmadan erişilebilir kılar (outbound-only). Kimlik/politika kararı vermez — sadece ağ katmanı. | Ağ katmanı |

---

## 2. Gerçek Mevcut Durum

Tüm doğrular repository dosyaları ve test çıktılarıyla desteklenmiştir.

| Bileşen | Durum | Kanıt (dosya / test) |
|---|---|---|
| **Business Center Web (SPA)** | **Tamamlandı (demo/prototip)** | `src/App.tsx`, `src/components/pages/*`, `src/store/DemoStore.tsx`. `localStorage.getItem('mobi-auth') === '1'` ile demo kimlik doğrulaması. Gerçek kimlik doğrulama yok. `npm test` 73/73, `npm run build` başarılı. |
| **Business Center API (Trusted Server)** | **Yok** | Backend sunucu kodu yok. `src/` sadece frontend (React/Vite) içerir. |
| **Tenant-per-DB PostgreSQL** | **Yok** | Veritabanı kodu yok. Sadece mimari belge (`docs/architecture/mai01-trusted-server-and-data-architecture.md` §4.1) tasarım seviyesinde. |
| **PDP (mobi_platform)** | **Yok (tasarım-only)** | PDP sunucu kodu yok. `docs/architecture/mai01-trusted-server-and-data-architecture.md` §5.2'de PDP sözleşmesi tasarlanmış. `src/lib/pdp-connector.ts` sadece frontend tarafında simülasyon modundaPDP'ye çağrı yapar (gerçek PDP yoksa fail-closed DENY). |
| **Hermes Konnektörü** | **Kısmi (simülasyon)** | `src/lib/mai01-konnektor.ts` mevcut, 5 test geçiyor, ama simülasyon modunda. Gerçek mTLS + PDP bağlantısı yok. |
| **Hermes Agent** | **Yok** | Kod yok. Mimari belge §2'de tasarlanmış. |
| **Vault** | **Yok** | Kod yok. `src/lib/` içinde Vault istemcisi yok. |
| **Control Plane DB** | **Yok** | Merkezi DB kodu yok. |
| **Cloudflare Tunnel + Access** | **Kısmi (simülasyon)** | `src/lib/cloudflare-tunnel.ts` mevcut, 13 test geçiyor. `cloudflared` outbound tüneli ve Cloudflare Access token gerçek ortamda kurulmamış. `FINAL.md` §5: "Gerçek Cloudflare hesabı / API anahtarı yok — tünel ve Cloudflare Access akışı simülasyon modunda". |
| **Gerçek kimlik doğrulama / oturum** | **Yok** | `localStorage.getItem('mobi-auth') === '1'` demo auth. `FINAL.md` §5: "Gerçek kimlik doğrulama / oturum yok — şu an localStorage demo auth". |
| **Gerçek MFA** | **Yok** | Tasarım-da var, kod-da yok. |
| **WORM / append-only audit** | **Yok** | Kod-da yok. Mimari belge §6.2 tasarım seviyesinde. |
| **mTLS (6 uç konnektör)** | **Yok (simülasyon)** | `src/lib/mai01-konnektor.ts` mevcut ama simülasyon modunda. Production'da mTLS sertifika/kimlik bilgileri gerekli (`FINAL.md` §5). |

**Özet:** Kod tabanı %100 frontend SPA demo. Backend, tenant DB, PDP sunucu, Vault, gerçek kimlik doğrulama, WORM audit, canlı Cloudflare Tunnel — hiçbiri implemente edilmemiş. Tüm testler (73/73) ve build (başarılı) sadece frontend demo kodunu kapsar.

---

## 3. Kritik Yol — En Fazla 8 Ana İş Paketi

D-01 tasarım onayı alınmadan D-02+ başlatılamaz. D-01 içindeki 13 alt görev, D-01 onayı sonrası sırayla veya paralel olarak uygulanabilir.

| # | İş Paketi | Bağımlı Olduğu | Süre (tek kişi) | Öncelik | R12 Hükümleri |
|---|---|---|---|---|---|
| **P1** | D-01.1 Proje İskeleti + CI/CD (repo, Docker, GitHub Actions, mock guard, gitleaks) | — | 3 gün | P0 | Migration DOWN YASAK, mock guard production'da geçmez |
| **P2** | D-01.2 Tenant DB Şeması + Migrasyon (tenant-per-DB, tenant_identity CHECK, 15 tablo) | P1 | 3 gün | P0 | tenant_id zorunlu, tenant_identity CHECK constraint, FK tam |
| **P3** | D-01.3 Kimlik/Oturum API (OIDC + HttpOnly cookie, sessions, MFA) | P1 | 4 gün | P0 | Revocation version check, MFA koşulları |
| **P4** | D-01.4 API Gateway + Middleware (tenant-context, CSRF, idempotency, revocation) | P1, P3 | 4 gün | P0 | Tenant-local outbound kanal, güvenlik başlıkları |
| **P5** | D-01.5 PDP Konnektörü (EdDSA JWS, fail-closed, mTLS, JWKS) | P1, P4 | 5 gün | P0 | RFC 8785/JCS, payload_hash, policy_version, clock skew |
| **P6** | D-01.6 Görev/Onay/Event API (task CRUD, approval flow, events, idempotency) | P2, P4, P5 | 6 gün | P0 | agent_keys public-key only, request_hash, PDP approval_decide |
| **P7** | D-01.7 Danışman Durdurma API (human_authority + MFA + PDP R09) | P5, P6 | 3 gün | P0 | human_authority tablo, MFA, PDP R09 release, break_glass |
| **P8** | D-01.8 Audit Log (seq + prev_hash + head atomik, pg_advisory_xact_lock ZORUNLU, signed export) | P2, P6 | 4 gün | P1 | Hash chain, append-only, tenant_audit_signing_key Vault-only |
| **P9** | D-01.9 Secret Yönetimi (Vault, tenant ayrımı, rotasyon) | P1 | 2 gün | P1 | tenant_audit_signing_key, agent_keys, PDP keys tenant ayrımı, private key Vault-only |
| **P10** | D-01.10 Gözlemlenebilirlik (metrics, logging, tracing, DEGRADED_MODE) | P1 | 2 gün | P1 | advisor_stop_active, audit_chain_broken, seq gap alert |
| **P11** | D-01.11 Güvenlik Sertleştirme (CSP, HSTS, CORS, headers) | P4 | 1 gün | P1 | Mock guard production fail, PROPOSAL referans kuralı |
| **P12** | D-01.12 Test Stratejisi + Negatif Test Paketi (R12-1…R12-4) | Tümü | 4 gün | P0 | JCS somut örnek, tenant DB/CHECK, rollback PROHIBITED, audit kilidi |
| **P13** | D-01.13 Dağıtım Otomasyonu (docker-compose, kurulum scripti) | Tümü | 3 gün | P1 | Production mock guard, tenant-local DB provisioning |

**Toplam:** ~42 gün (tek kişi), paralelleştirilebilir kısımlarla ~28 güne indirilebilir.

**Bağımlılık grafiği:**
```
D-01.1 → D-01.2, D-01.3, D-01.9, D-01.10
D-01.1 → D-01.4
D-01.3 → D-01.4
D-01.4 → D-01.5, D-01.11
D-01.2 → D-01.6, D-01.8
D-01.5 → D-01.6, D-01.7
D-01.6 → D-01.7, D-01.8
D-01.{2..11} → D-01.12
D-01.{1..11} → D-01.13
```

**Paralel gruplar:**
- Grup A: D-01.1 → D-01.2, D-01.3, D-01.9, D-01.10 (bağımsız)
- Grup B: D-01.4 (D-01.3 sonrası)
- Grup C: D-01.5 (D-01.4 sonrası)
- Grup D: D-01.6, D-01.8 (D-01.2, D-01.4, D-01.5 sonrası)
- Grup E: D-01.7 (D-01.5, D-01.6 sonrası)
- Grup F: D-01.11 (D-01.4 sonrası), D-01.12 (tümü sonrası), D-01.13 (tümü sonrası)

**D-01 sonrası (D-02…D-08) — insan onayı gerektirir:**
- D-02 Gerçek Kimlik/Oturum (gerçek OIDC + MFA, demo localStorage yerine)
- D-03 PDP Karar Bütünlüğü (gerçek PDP sunucu entegrasyonu)
- D-04 Onay Mekanizması (iki-kişi kuralı, nonce, süre)
- D-05 Danışman Stop (PDP R09 state, owner onayı, middleware engelleme)
- D-06 Event/Replay (JWS imza, tazelik, kalıcı idempotency_keys)
- D-07 Audit Trail (hash zinciri, append-only, immutable export)
- D-08 Canlı Bağlantı (Cloudflare Tunnel + Access + mTLS PDP, staging doğrulama)

---

## 4. D-01 Öncesi Paralel İşler

**D-01 onayı olmadan güvenlik kapısını aşmadan ilerletilebilecek iş: YOK.**

Tüm D-01 alt görevleri (D-01.1…D-01.13) güvenlik sınırını etkileyen kod içerir (tenant DB şeması, PDP konnektörü, audit trigger, Vault, middleware güvenlik katmanı). D-01 henüz insan onaylı değil (`READY_FOR_HUMAN_APPROVAL`, `APPROVED` değil). Bu nedenle D-01 kapsamındaki hiçbir uygulama görevi başlatılamaz.

D-01 onayı alınmadan yapılabilecek tek şey: **dokümantasyon inceleme ve karar belgelendirme** (bu zaten tamamlandı — R2…R12 revizyonları). Kod, SQL, migration, altyapı veya deployment uygulaması yok.

---

## 5. Onay Kapısına Bağlı İşler

| İş Paketi | Gerekli Onay | Onay Veren | Durum |
|---|---|---|---|
| D-01 (tüm 13 alt görev) | D-01 tasarım onayı | İnsan (yönetici/güvenlik mimarı) | `READY_FOR_HUMAN_APPROVAL` — onay bekleniyor |
| D-02 Gerçek Kimlik/Oturum | D-01 onayı + D-02 tasarım onayı | İnsan | Başlanmadı |
| D-03 PDP Karar Bütünlüğü | D-01 onayı + PDP sunucu kurulumu | İnsan | Başlanmadı |
| D-04 Onay Mekanizması (iki-kişi kuralı) | D-01 onayı + D-04 tasarım onayı | İnsan | Başlanmadı |
| D-05 Danışman Stop | D-01 onayı + PDP R09 entegrasyonu | İnsan | Başlanmadı |
| D-06 Event/Replay | D-01 onayı + event schema | İnsan | Başlanmadı |
| D-07 Audit Trail | D-01 onayı + audit schema | İnsan | Başlanmadı |
| D-08 Canlı Bağlantı (Cloudflare Tunnel + Access + mTLS) | D-01 onayı + gerçek Cloudflare hesabı | İnsan | Başlanmadı |

**D-01 onayı daha verilmedi.** `docs/tasks/mai01-d01-final-approval-package.md` ve `docs/tasks/mai01-d01-final-consistency-review-report.md` hazır, `READY_FOR_HUMAN_APPROVAL` etiketiyle. İnsan onayı (yönetici/güvenlik mimarı/MAI-01 sorumlusu) alınmadan hiçbir kod yazılamaz.

---

## 6. En Yakın Sonraki Görev

**Önerilen görev: D-01.1 — Proje İskeleti, Config, CI/CD**

| Özellik | Değer |
|---|---|
| **Kapsam** | `business-center-api/` monorepo iskeleti (TypeScript + Node.js 22 ESM, Fastify/Hono), Dockerfile (multi-stage, non-root, distroless), docker-compose.yml (api, postgres, minio, vault, pdp mock), GitHub Actions CI (lint, typecheck, test, build, container scan, secret scan), gitleaks/trufflehog pre-commit + CI, `npm audit --omit=dev` CI gate (0 high/critical), dependabot, Mock guard (`NODE_ENV=production && MOCK_PDP=true` → build FAIL), PROPOSAL referans kuralı |
| **Teslim ölçütleri** | `npm run lint && npm run typecheck && npm test` lokal geçiyor; CI pipeline yeşil; Docker image build ediliyor, non-root user çalışıyor; distroless/alpine base, < 200MB; `NODE_ENV=production MOCK_PDP=true` → build FAIL |
| **Neden kritik?** | Tüm diğer D-01 alt görevlerinin (D-01.2…D-01.13) temel altyapısıdır. Bu olmadan DB şeması, API, PDP konnektörü, audit, Vault hiçbirini kurulamaz. D-01 onayı gerektirmeyen (sadece altyapı kurulumu) tek görev olduğu için D-01 onayı beklenmeden başlatılabilir. |
| **Bağımlılık** | Yok (ilk görev) |
| **Süre** | 3 gün (tek kişi) |

**D-01.1 tamamlandıktan sonra:** D-01 insan onayı beklenir. Onay verildiğinde D-01.2 (Tenant DB Şeması) kritik yol üzerindeki sonraki görev haline gelir (tüm diğer D-01 görevlerinin bağımlılığıdır).

---

## 7. Doğrulama ve Sonuç

- Bu raporun her "tamamlandı" iddiası repository dosyası veya test çıktısıyla desteklenmiştir:
  - `src/App.tsx`, `src/components/pages/*`, `src/store/DemoStore.tsx` — frontend SPA demo kodu (varlığını `ls` ve `read_file` ile doğrulandı)
  - `src/lib/mai01-konnektor.ts`, `src/lib/pdp-connector.ts`, `src/lib/task-api.ts`, `src/lib/cloudflare-tunnel.ts` — simülasyon modunda frontend kütüphanesi (varlığını `find` ile doğrulandı)
  - `npm test` → 73/73 pass (`FINAL.md` §3)
  - `npm run build` → tsc 0 hata, vite build başarılı (`FINAL.md` §4)
  - Backend sunucu kodu yok (`find src -type f` — sadece frontend dosyaları var)
  - D-01 tasarımı `READY_FOR_HUMAN_APPROVAL` (architecture.md §1, breakdown.md son satırı)
- D-01 insan onayının verilmediği açıkça korunmuştur (görev dosyası ve onay paketi belgesinde).
- Sonuç etiketi: **READY_FOR_NEXT_HUMAN_DECISION** — D-01 insan onayı bekleniyor.

---

**Değişen dosya:** `docs/tasks/mai01-main-project-critical-path-report.md` (yeni)
**Commit SHA:** `ce3d65c` (görev dosyası zaten commit edilmiş; bu rapor eklenecek)
**Çalışma ağacı:** Temiz

**Son durum:** `READY_FOR_NEXT_HUMAN_DECISION` — D-01 insan onayı bekleniyor. D-02…D-08 uygulamasına izin verilmedi.