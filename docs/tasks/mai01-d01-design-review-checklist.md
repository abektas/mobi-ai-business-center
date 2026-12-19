# MAI-01 D-01 — Tasarım İnceleme Kontrol Listesi (Design Review Checklist)

**Kaynak tasarım:** `docs/architecture/mai01-trusted-server-and-data-architecture.md` (revizyon: `READY_FOR_INDEPENDENT_REVIEW` — R2-1…R2-6 + R3-1…R3-6 + R4-1…R4-6 + R5-1…R5-6 + R6-1…R6-6 + R7-1…R7-6 + R8-1…R8-6 + R9-1…R9-8 + R10-1…R10-8)
**Uygulama planı:** `docs/tasks/mai01-d01-implementation-breakdown.md`
**Amaci:** Güvenlik, tenant izolasyonu, MAI-01 yetki sınırları, veri minimizasyonu ve üretim hazırlığı için objektif, test edilebilir kontrol listesi.

**Kullanım:** Her madde için `PASS` / `FAIL` / `N/A` + `Not` alanını doldurun. `FAIL` sayısı > 0 ise tasarım `BLOCKED`; hepsi `PASS` ise `APPROVED`.

**Not:** Sonuç alanları **bağımsız incelemeci için boş** bırakılmıştır (NOT REVIEWED). Tasarımın kendi kendine PASS vermesine izin verilmez.

---

## 1. Güvenlik Sınırı ve Güvenilirlik

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 1.1 | Güven sınırı tarayıcıdan sunucu API'ye taşınmış mı? | Tüm mutasyon/yetki kontrolleri `Business Center API` içinde; SPA statik varlık sunumu | NOT REVIEWED | |
| 1.2 | Tarayıcı (SPA) herhangi bir yetki/kimlik/tenant kararını alıyor mu? | **Hayır** — SPA sadece API'yi çağırır; cookie/CSRF/idempotency header'ı ekler | NOT REVIEWED | |
| 1.3 | PDP (mobi_platform) **tek** politika karar otoritesi mi? | Tüm hassas işlemler `POST /v1/policy/decide` geçer; Cloudflare/Access sadece ağ/kimlik | NOT REVIEWED | |
| 1.4 | Fail-closed her yerde uygulanıyor mu? | PDP erişilemez/yanıtsız/doğrulanamaz → `DENY`; hata mesajı sızmaz | NOT REVIEWED | |
| 1.5 | mTLS PDP ↔ API arası zorunlu mu? | `PdpClient` mTLS config (cert/key/ca Vault'tan); handshake başarısız → `DENY` | NOT REVIEWED | |
| 1.6 | PDP yanıtı imzalı ve API doğruluyor mu? (R7-1: EdDSA tek algoritma, header 3/payload 17) | JWS Header: `alg=EdDSA`, `kid`, `typ=JWT` (3 alan); Payload: `iss`,`aud`,`jti`,`request_id`,`tenant_id`,`actor_id`,`actor_type`,`agent_id`,`agent_manifest_hash`,`action`,`resource`,`payload_hash`,`policy_version`,`decision`,`reason_code`,`decided_at`,`expires_at` (17 claim); `PDP_PUBLIC_KEY` ile doğrulama; hata → `DENY` | NOT REVIEWED | |
| 1.7 | `request_id` (idempotency) hem API hem PDP isteğinde zorunlu mu? | UUID v4, tekrar reddedilir, `idempotency_keys` tablosunda 2 yıl TTL | NOT REVIEWED | |
| 1.8 | Circuit breaker PDP çağrısında var mı? | 5 ardışık hata → 30sn open → half-open; `pdp_failures_total` metrik | NOT REVIEWED | |

---

## 2. Kimlik, Oturum ve Tenant Bağlamı

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 2.1 | Oturum HttpOnly + Secure + SameSite=Strict cookie mi? | `document.cookie` erişilemez; CSRF koruması `SameSite=Strict` + `X-CSRF-Token` | NOT REVIEWED | |
| 2.2 | JWT claim'lerinde `tenant_id`, `roles`, `agent_ids` var mı? | `sub`, `tenant_id`, `tenant_name`, `roles[]`, `departments[]`, `agent_ids[]`, `session_id`, `exp`, `jti`, `rev_version` | NOT REVIEWED | |
| 2.3 | `tenant_id` **yalnızca** JWT'den alınıyor mu? (header/body/query reddediliyor) | Tenant bağlamı JWT `tenant_id` claim'inden çözümlenir; `SET LOCAL app.current_tenant` **kullanılmaz**; body `tenant_id` → 400 | NOT REVIEWED | |
| 2.4 | `actor_id` (insan) = `sub`; `actor_id` (agent) = `agent_ids` içinde mi? | API kodunda `approverUserId` dize parametresi **yok**; oylama `voter_id = jwt.sub` | NOT REVIEWED | |
| 2.5 | Tenant değiştirme (`switch-tenant`) üyelik kontrolü yapıyor mu? | `tenant_memberships` tablo FK; yetkisiz tenant → 404 (enumaration önleme) | NOT REVIEWED | |
| 2.6 | Oturum iptali (logout/revocation) çalışıyor mu? | `sessions.revoked_at`, JWT `jti` blacklist, cookie `Max-Age=0` | NOT REVIEWED | |
| 2.7 | OIDC Authorization Code + PKCE akışı var mı? (yerel hesap yedeğiyle) | Mock IdP (Keycloak/Authentik) CI'da test ediliyor | NOT REVIEWED | |

---

## 3. Tenant İzolasyonu (Veri Katmanı ve API Katmanı) — R9-2

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 3.1 | Her tenant **ayrı PostgreSQL instance/veritabanı** mı? (R9-2) | Her tenant ayrı VPS/container'da kendi DB instance; RLS gerekmez | NOT REVIEWED | |
| 3.2 | Tenant DB credential Vault'ta `secret/data/tenant/{tenant_id}/db` path'inde mi? | Merkezi DB'de DB credential YOK; kontrol düzlemi tenant-specific credential/TLS cert ile bağlanır | NOT REVIEWED | |
| 3.3 | Bağlantı havuzu tenant başına ayrı; cross-tenant reuse YOK mu? | Pool tenant-specific; tenant A pool'u tenant B'ye asla verilmez | NOT REVIEWED | |
| 3.4 | Background job tenant ID zorunlu argüman; yoksa RED mi? | Startup validation; tenant_id'siz job reddedilir | NOT REVIEWED | |
| 3.5 | Admin/support erişimi: tenant-specific DB credential + MFA + audit; tenant enumeration engellenir (404) mi? | 403 yerine 404 dönerek tenant enumeration önlenir | NOT REVIEWED | |
| 3.6 | Merkezi `users` / `tenant_memberships` tabloları YOK mu? (veya sadece `platform_operators` için) | Müşteri kullanıcıları tenant DB'de; merkezi sadece `platform_operators` (`support`,`billing`,`ops`) | NOT REVIEWED | |
| 3.7 | Merkezi telemetri allowlist ile sınırlı; serbest metin/dosya/kişi verisi/icra sırı varsayılan reddedilir mi? | Data-boundary.md §3 tablo; allowlist dışı veri → 403 | NOT REVIEWED | |
| 3.8 | Kontrol düzlemi tenant DB'lerine doğrudan erişemiyor mu? | Sadece telemetry API (`/health`, lisans, sürüm) | NOT REVIEWED | |

---

## 4. Veri Sınırları ve Veri Minimizasyonu

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 4.1 | Müşteri özel verisi (`restricted`) merkezi kontrol düzlemine **gitmiyor** mu? | Data-boundary.md §2: sözleşme, fiyat, e-posta, CRM/ERP, şirket hafızası → sadece tenant DB | NOT REVIEWED | |
| 4.2 | Merkeze giden telemetri `telemetry` sınıfıyla sınırlı mı? | §3 tablosu: ajan kimliği, görev durumu, hata kodu, performans, maliyet özeti — **içerik yok** | NOT REVIEWED | |
| 4.3 | Her telemetri alanı için amaç, saklama, erişim, onay tanımlı mı? | Data-boundary.md §3 tablo | NOT REVIEWED | |
| 4.4 | Kontrol düzlemi şemasında müşteri içeriği tutan tablo/kolon **yok** mu? | `control` şema: tenant kayıtları, lisans, sürüm, sağlık, faturalama meta — içerik yok | NOT REVIEWED | |
| 4.5 | İki şema (control/tenant) aynı DB sunucusunda **değil** mi? | ADR-001/003: ayrı sunucu/container; CI şema testi bunu doğrular | NOT REVIEWED | |

---

## 5. Onay Mekanizması ve İki-Kişi Kuralı

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 5.1 | Oylama `voter_id` oturumdan (`jwt.sub`) mı? (body'den alınmıyor) | `POST /api/approvals/:id/vote` body boş; `voter_id = jwt.sub` | NOT REVIEWED | |
| 5.2 | İki farklı `voter_id` ≥ `required_approvers` (varsayılan 2) zorunlu mu? | `approval_votes` PK: `(approval_id, voter_id, voter_type)`; distinct human voter sayısı kontrol edilir | NOT REVIEWED | |
| 5.3 | Aynı `voter_id` iki kez oylayamaz mı? | PK çakışması → 409 | NOT REVIEWED | |
| 5.4 | Onay `approval_reference` **tek kullanım** (nonce) mu? | İkinci kullanım → `DENY` + audit `approval_replay` | NOT REVIEWED | |
| 5.5 | Onay süresi (`valid_until`) geçerse otomatik `expired` + `DENY` mu? | Fail-closed; PDP R14 kapsam/amount/yetki doğrulaması | NOT REVIEWED | |
| 5.6 | `simulationMode` / ortam bayrağı onay kuralını **gevşetmiyor** mu? | `required_approvers` moddan bağımsız; PDP R14 her ortamda zorunlu | NOT REVIEWED | |
| 5.7 | Onay kapsamı (`scope.resource[]`, `amount_usd?`) PDP R14 ile doğrulanıyor mu? | PDP `approval_decide` çağrısında `action_id`, `scope`, `amount` kontrol edilir | NOT REVIEWED | |

---

## 6. Danışman Durdurması (Advisor Stop) — R9-2, R9-5

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 6.1 | Durdurma durumu **PDP state'inde** mi? (`advisor_stop` tablosu, `active=true`) | UI state (React) **değil**; her mutasyonda middleware + PDP R09 kontrolü | NOT REVIEWED | |
| 6.2 | `apply` yalnız `capabilities.advisor_stop_apply=true` agent (danışman) yapabilir mi? | Manifest capability kontrolü; yönetici agent → 403 | NOT REVIEWED | |
| 6.3 | `apply` için PDP R09 kanıt (`evidence`) zorunlu mu? | `POST /api/advisor-stop/apply` body: `task_id`, `rule_id`, `evidence`; PDP `allow` → `active=true` | NOT REVIEWED | |
| 6.4 | `release` **yalnız `human_authority` kaydı** + MFA + PDP R09 insan onayı ile mi? (R10-3, R10-5) | `human_authorities` tablo: `human_id`, `tenant_id`, `scope`(`advisor_stop.release`), `valid_from/until`, `mfa_required:true`, `revoked:false`, `break_glass:bool`, `approved_by_owner_auditor`; PDP `advisor_stop_release` insan onayı doğrular | NOT REVIEWED | |
| 6.5 | Owner/agent/servis hesabı/owner etiketi tek başına KALDIARAMAZ mı? (R10-3, R10-5) | `human_authority` kaydı olmadan 403 `NOT_AUTHORIZED`; owner/manager/agent/service account tek başına reddedilir | NOT REVIEWED | |
| 6.6 | `active=true` iken **tüm** mutasyonlar (task, approval, event) 403 `ADVISOR_STOP_ACTIVE` mı? | Middleware + PDP R09 `deny` | NOT REVIEWED | |
| 6.7 | `advisor_stop_audit` hem `apply` hem `release` için yazılıyor mu? | `action='apply'|'release'`, `actor`, `evidence`, `approval_reference` | NOT REVIEWED | |

---

## 7. Olay İmzası, Tazelik ve Kalıcı Idempotency — R9-4

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 7.1 | `agent_keys` **yalnız public key + metadata**; private key **Vault-only** (R10-4) | `agent_keys`: `tenant_id`, `agent_id`, `key_id`, `public_key`, `allowed_event_types[]`, `valid_from/until`, `revoked`; private key Vault'ta (`secret/data/agent/{tenant_id}/{agent_id}/private_key`) | NOT REVIEWED | |
| 7.2 | Olay imzası JWS EdDSA (payload+event_id+tenant_id+agent_id+occurred_at) mi? | `signature` alanı; `agent_keys.public_key` ile doğrular | NOT REVIEWED | |
| 7.3 | `occurred_at` ±10 dakika penceresi zorunlu mu? | Sunucu saati ile karşılaştırma; dışarısı → 400 `TIMESTAMP_STALE` | NOT REVIEWED | |
| 7.4 | `event_id` kalıcı idempotency key mi? (`idempotency_keys` PK=`(tenant_id,key)` + `request_hash`) | Aynı `event_id` tekrar → ilk yanıt; store sıfırlanınca da koruma | NOT REVIEWED | |
| 7.5 | Payload allowlist zorunlu mu? | Sadece tanımlı alanlar; `disallowed-key-filtered` reddedilir | NOT REVIEWED | |

---

## 8. Denetim İzi (Audit Trail) — R9-4

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 8.1 | `audit_log` **`seq` monotonik + `prev_hash`** zinciri var mı? (R10-4) | `seq` BIGINT monotonik; `prev_hash = sha256(prev_row || current_row_without_hash)`; `audit_head` tablosu ile head atomik | NOT REVIEWED | |
| 8.2 | Monotonik sıra/head güncellemesi **transaction içinde atomik** mi? (R10-4.1) | `INSERT audit_log` + `UPDATE audit_head SET seq=seq+1, head_hash=NEW.event_hash` tek transaction; FAIL → seq atlamaz | NOT REVIEWED | |
| 8.3 | Eşzamanlı yazıcılar için tenant başına kilit (`pg_advisory_xact_lock` / `FOR UPDATE`) var mı? | `pg_advisory_xact_lock(hashtext(NEW.tenant_id::text))` veya `SELECT ... FOR UPDATE` | NOT REVIEWED | |
| 8.4 | `UPDATE`/`DELETE` `audit_log` veritabanı seviyesinde `REVOKE` mi? | `REVOKE UPDATE, DELETE ON audit_log FROM app_runtime`; sadece `INSERT` | NOT REVIEWED | |
| 8.5 | Export imzalı JSONL mi? **Tenant_audit_signing_key ile** (Ed25519, R10-4.3) | `GET /api/audit/export` → `.jsonl.sig`; `verify_audit_export(file, tenant_audit_public_key)` PASS | NOT REVIEWED | |
| 8.6 | Merkezi sistem ele geçirilse (kontrol düzlemi anahtarı çalınır) → tenant export **tenant_audit_signing_key ile bağımsız** doğrulanabilir mi? (R10-4) | Tenant_audit_signing_key ayrı (Vault `tenant/{id}/tenant_audit_signing_key`); rotasyon 90 gün; merkezi key çalınırsa tenant export yine PASS | NOT REVIEWED | |
| 8.7 | Reddedilen/engellenen denemeler de audit'e yazılıyor mu? | PDP `deny`, 403, 401, imza hatası, replay, tenant izolasyon bypass → `decision='deny'`, `rule_id='TENANT_ISOLATION_BYPASS_ATTEMPT'` | NOT REVIEWED | |

---

## 9. Secret Yönetimi ve Tedarik Zinciri — R9-4

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 9.1 | HashiCorp Vault (tenant VPS'inde) production config mi? | Dev mode **değil**; unseal key'leri müşteride | NOT REVIEWED | |
| 9.2 | Kodda **.env dosyası yok**, secret Vault'tan mı okunuyor? | Uygulama başlangıcında Vault'tan; CI'da `gitleaks`/`trufflehog` gate | NOT REVIEWED | |
| 9.1 | HashiCorp Vault (tenant VPS'inde) production config mi? | Dev mode **değil**; unseal key'leri müşteride | NOT REVIEWED | |
| 9.2 | Kodda **.env dosyası yok**, secret Vault'tan mı okunuyor? | Uygulama başlangıcında Vault'tan; CI'da `gitleaks`/`trufflehog` gate | NOT REVIEWED | |
| 9.3 | **Private key hiçbir DB tablosunda/kolonunda YOK** (R10-4) | `agent_keys.private_key` kolonu YOK (grep); PDP signing key Vault'ta; `private_key` grep → 0 sonuç | NOT REVIEWED | |
| 9.4 | Private key Vault-only: `secret/data/agent/{tenant_id}/{agent_id}/private_key`, PDP signing key `secret/data/pdp/{tenant_id}/signing_key` | Ajan runtime'ındaki secret manager/HSM/OS keystore/Vault; DB'de plaintext/şifreli kolon YOK | NOT REVIEWED | |
| 9.5 | Anahtar rotasyonu (90 gün) API ile mi? (sadece `owner` + MFA) | `POST /admin/secrets/rotate`; JWT rotasyonu 24h geçiş penceresi (`rev_version`) | NOT REVIEWED | |
| 9.6 | CI/CD pipeline `npm audit --omit=dev` 0 high/critical gate mi? | `dependabot` + `gitleaks` + `trufflehog` | NOT REVIEWED | |
| 9.7 | Container image `non-root`, `distroless`/`alpine`, `cap_drop: ALL` mi? | Dockerfile multi-stage; healthcheck `/ready` | NOT REVIEWED | |

---

## 10. Ağ, CORS, CSRF, Cookie, Güvenlik Başlıkları

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 10.1 | CSP: `script-src 'self'` (inline yok), `frame-ancestors 'none'` | Header mevcut; test sayfası inline script engelleniyor | NOT REVIEWED | |
| 10.2 | HSTS: `max-age=31536000; includeSubDomains; preload` | Header mevcut | NOT REVIEWED | |
| 10.3 | CORS: origin tenant alt alanı, `credentials: true`, **wildcard YOK** | `https://api.tenant.example.com`; `*.example.com` **reddedilir** | NOT REVIEWED | |
| 10.4 | CSRF: `SameSite=Strict` + mutasyonlarda `X-CSRF-Token` header zorunlu | Double Submit; token cookie'den türetilir | NOT REVIEWED | |
| 10.5 | Rate limiting: token bucket 100 req/dk/IP+tenant, burst 200 | 429 + `Retry-After`; Redis/DB backed | NOT REVIEWED | |
| 10.6 | Security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, COOP/COEP | Tüm response'larda | NOT REVIEWED | |

---

## 11. Merkezi Sistem Ele Geçirilmesi Sınırları

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 11.1 | Kontrol düzlemi tenant DB'lerine **doğrudan erişemiyor** mu? | Sadece telemetry API (`/health`, lisans, sürüm) | NOT REVIEWED | |
| 11.2 | Destek erişimi (break-glass): süreli (max 4h), `owner` onaylı, audit, MFA | `access_token` Vault'ta, TTL 4h, `audit_log` `support_access` | NOT REVIEWED | |
| 11.3 | Müşteri VPS'lerine SSH/RDP Mobi AI personeline **kapalı** mı? | Müşteri verir; Mobi AI personeli kendi erişimi yok | NOT REVIEWED | |
| 11.4 | Container/Pod: `no-new-privileges`, `cap_drop: ALL`, salt-okunur rootfs, ayrı user ns | Dockerfile + docker-compose `security_opt`, `user`, `read_only` | NOT REVIEWED | |
| 11.5 | `kanban.db`, `state.db`, `mcp-tokens/` **paylaşımlı değil** — her tenant ayrı OS user/container/disk | `platform-architecture.md` §2.3 uygulanmış | NOT REVIEWED | |

---

## 12. Yönetici / Danışman Rol Ayrımı

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 12.1 | Yönetici (agent) `advisor_stop_apply` **yapamaz** (manifest capability yok) | `capabilities.advisor_stop_apply: false` | NOT REVIEWED | |
| 12.2 | Danışman `task_create` **yapamaz** (manifest capability yok) | `capabilities.task_create: false` | NOT REVIEWED | |
| 12.3 | Onay oylama sadece insan (`human`) rolü için mi? | `approval_votes.voter_type = 'human'`; agent oylayamaz | NOT REVIEWED | |
| 12.4 | `admin` kendi onay sınırını (`max_amount_usd`) **yükseltemez** | Sadece `owner` + `auditor` bildirimi + iki kişi kuralı | NOT REVIEWED | |
| 12.5 | Politika yazma / manifest yayınlama / yetki genişletme **yalnız `owner`** | PDP R12/R14/R15; API endpoint'leri `owner` rolü kontrolü | NOT REVIEWED | |

---

## 13. Gözlemlenebilirlik ve Operasyon

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 13.1 | Structured JSON logging (pino): `request_id`, `tenant_id`, `actor_id`, `action`, `duration_ms` | Loglarda secret/token/password **yok** (regex test) | NOT REVIEWED | |
| 13.2 | Prometheus `/metrics`: HTTP, PDP, task, approval, advisor_stop, audit, `seq` gap alert | §6.3 tablosu + R2-6 `seq` gap metriği | NOT REVIEWED | |
| 13.3 | OpenTelemetry tracing: `traceparent` propagasyonu (PDP, DB, Vault span'ları) | Jaeger/Zipkin mock collector test | NOT REVIEWED | |
| 13.4 | `/health` (liveness) + `/ready` (readiness: DB, Vault, PDP erişilebilir) | PDP down → `/ready` 503 | NOT REVIEWED | |
| 13.5 | Alert kuralları: PDP failure rate > 1%, advisor_stop active > 0, audit chain broken, `seq` gap | PrometheusRule tanımlı | NOT REVIEWED | |
| 13.6 | Yedekleme: günlük tam + saatlik artımlı, şifreli (age/GPG), RPO 1h RTO 4h | `backup.sh` + `restore.sh` test edilmiş | NOT REVIEWED | |

---

## 14. GÜV Bulguları Kapatma İzlenebilirliği (Tasarım Seviyesinde) — R10-1…R10-8

| GÜV | Tasarım Kontrolü | Bölüm | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| GÜV-01 | PDP yanıtı JWS EdDSA imzalı; API doğruluyor; fail-closed (R10-1) | §5.2 (R10-1) | NOT REVIEWED | |
| GÜV-02 | Tenant/actor JWT'den; header/body/query reddediliyor; tenant başına ayrı DB (R10-3) | §3.1, §4.2 (R10-3) | NOT REVIEWED | |
| GÜV-03 | Onay uydurma kimlikle aşılıyor; tek oy → PDP nihai karar + decision_hash (E3) | §5.3, §10 (E3) | NOT REVIEWED | |
| GÜV-04 | Danışman durdurması istemci state'i; tek rol kaldırıyor → `human_authority` + MFA + PDP R09 (R10-3, R10-5) | §5.4 (R10-3, R10-5) | NOT REVIEWED | |
| GÜV-05 | Olay imzası JWS EdDSA (agent_keys) + tazelik ±10dk; kalıcı `idempotency_keys` (R10-4, E1/E2) | §5.5 (R10-4, E1, E2) | NOT REVIEWED | |
| GÜV-06 | Audit log `seq` + `prev_hash` + `event_hash` zinciri; REVOKE UPDATE/DELETE; harci imzalı export (tenant_audit_signing_key, R10-4); rejected denemeler de audit (E4) | §6.2 (R10-4), §10 (E4) | NOT REVIEWED | |
| GÜV-07 | Tenant filtreleri var ama sunucu yok → Tenant başına ayrı PostgreSQL instance (R10-3); RLS gerekmez | §4.2 (R10-3) | NOT REVIEWED | |
| GÜV-08 | Cloudflare/MAI-01 canlı bağlantı yok → mock guard (R10-2); Cloudflare Tunnel + Access + mTLS PDP yolu | §7, §9 (R10-2) | NOT REVIEWED | |

---

## 15. Açık Sorular ve Varsayımlar (Tasarım Onayı İçin Karar Gerekli) — R10 Ref

| # | Soru | Etki | Karar | R10 Ref |
|---|---|---|---|---|
| 1 | KOBİ için `owner` iki kişi kuralı yerine `owner` + 24h itiraz penceresi? | D-04 onay akışı | | 1 |
| 2 | Müşteri IdP yoksa yerel hesapta MFA (TOTP/WebAuthn) zorunlu? | D-02 kimlik | | 2 |
| 3 | Yerel model donanımı yoksa `restricted` sınıf buluta gider mi? | Model politikası, maliyet | | 3 |
| 4 | Mobi AI destek erişimi (break-glass) hangi ekran/onayla? | Operasyon, §6.4 | | 4 |
| 5 | Kontrol düzlemi barındırma: kendi VPS mi, Cloudflare Workers/Pages mi? | Altyapı maliyeti | | 5 |
| 6 | PDP `mobi_platform` sürüm stratejisi: tenant başına bağımsız upgrade? | Operasyon, uyumluluk | | 6 |
| 7 | Tenant DB yedekleme sıklığı ve RPO/RTO hedefleri | §6.1, platform-mimarisi §12 | | 7 |
| 8 | `human_authorities` tablo şeması ve MFA zorunluluğu | R10-3 stop release | | 8 |
| 9 | `agent_keys` rotasyon penceresi (24h) ve `revoked` semantik | R10-4 event imza | | 9 |
| 10 | `idempotency_keys` `request_hash` canonicalization algoritması | R10-1 replay koruması | | 10 |
| 11 | Tenant başına ayrı VPS/DB mimarisi (R10-3) operasyonel maliyet/uygunluk onayı | Müşteri onboarding, maliyet | | 11 |
| 12 | Merkezî-tenant iletişim kanalı protokolü (outbound mTLS/WebSocket) | R10-3 iletişim modeli | | 12 |

---

## 16. Genel Değerlendirme

| Kriter | PASS/FAIL | Not |
|---|---|---|
| Tasarım, mevcut SPA demo varsayımlarını üretim güvenliği olarak kabul etmiyor | | |
| Tenant/actor kimliği istemci beyanından türetilmiyor | | |
|| Her veri erişiminde tenant izolasyonu hem API hem veri katmanında zorunlu (R10-3) | | |
| Müşteri özel verisinin merkezi Business Center'a taşınmadığı açıkça gösteriliyor (R10-3) | | |
| PDP kararının doğruluğu ve bütünlüğü tarayıcıya bırakılmıyor (R10-1) | | |
| Yönetici/Danışman ayrımı ve Danışman stop yetkisi korunuyor (R10-3, R10-5) | | |
| Kalıcı veri, replay/idempotency ve audit tasarımı birlikte ele alınıyor (R10-4) | | |
| GÜV bulguları ile tasarım kontrolleri arasında izlenebilirlik matrisi var (R10-1…R10-8) | | |
| Tasarım kararları gerekçeli; varsayımlar ve açık sorular ayrı listelenmiş | | |
| Uygulama adımları test edilebilir ve geri alınabilir şekilde bölünmüş | | |

---

## 17. İmza

| Rol | Ad | Tarih | İmza (PASS/FAIL) |
|---|---|---|---|
| Güvenlik Mimarisi İnceleyici | | | |
| Tenant İzolasyon Uzmanı | | | |
| MAI-01/PDP Sorumlusu | | | |
| Operasyon / Dağıtım Lideri | | | |
| Yönetici (Owner) Onayı | | | |

---

**Sonuç:**
- Tüm `PASS` → **APPROVED** → D-02 uygulama başlatılabilir
- Herhangi bir `FAIL` → **BLOCKED** → ilgili madde düzeltildiğinde yeniden inceleme
- `N/A` sayısı > 5 → **EXEMPTION REQUIRED** → nedenleri belgeleyip onay al

**Not:** Sonuç alanları **bağımsız incelemeci için boş** bırakılmıştır (NOT REVIEWED). Tasarımın kendi kendine PASS vermesine izin verilmez.