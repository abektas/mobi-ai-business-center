# MAI-01 D-01 — Uygulama Parçalama Planı (Implementation Breakdown)

**Kaynak tasarım:** `docs/architecture/mai01-trusted-server-and-data-architecture.md` (revizyon: `REVISION_READY_FOR_INDEPENDENT_REVIEW`)
**Revizyon görevi:** `docs/tasks/mai01-d01-tasarim-revizyon-gorevi.md` (R1–R5 + E1–E6)
**Bağımlılık zinciri:** D-01 → D-02 → D-03 → D-04 → D-05 → D-06 → D-07 → D-08
**Kural:** Her görev bağımsız, test edilebilir, geri alınabilir. `main`'e merge YOK. Sadece `feature/mai01-d01-design-revision` branch'inde dokümantasyon.

---

## Genel Bakış (Revizyonda Güncellenmiş)

| Görev | Bağımlılık | Tahmini Çaba | Öncelik | Revizyon Etkisi |
|---|---|---|---|---|
| D-01.1 Proje iskeleti, config, CI/CD | — | 3 gün | P0 | Mock guard, PROPOSAL referansları |
| D-01.2 Tenant DB şeması + RLS + migrasyon iskeleti | D-01.1 | 4 gün | P0 | **R1: FORCE RLS, runtime rolü, SET LOCAL, connection pool guard, background job guard** |
| D-01.3 Kimlik/oturum API (OIDC + HttpOnly cookie) | D-01.1 | 4 gün | P0 | Revocation version check, MFA koşulları (E5) |
| D-01.4 API Gateway + Middleware | D-01.1, D-01.3 | 4 gün | P0 | Tenant-context (SET LOCAL), CSRF, idempotency (E2), revocation check (E5) |
| D-01.5 PDP Konnektörü (imzalı istek/yanıt, fail-closed) | D-01.1, D-01.4 | 5 gün | P0 | **R2: tam bağlam imza (issuer, audience, key_id, alg, actor, agent manifest, payload_hash, expires_at, jti), alg sabitleme, anahtar rotasyonu, replay/idempotency** |
| D-01.6 Görev/Onay/Event API (RLS zorunlu, idempotency) | D-01.2, D-01.4, D-01.5 | 6 gün | P0 | **E1: agent_keys registry, E2: idempotency (request_hash, atomic conflict), E3: onay akışı (decision_hash, PDP nihai karar, SERIALIZABLE, membership change revocation)** |
| D-01.7 Danışman Durdurma API (PDP R09 entegrasyonu) | D-01.5, D-01.6 | 3 gün | P0 | **R3: human_authorities tablo, MFA, PDP R09 release, break_glass_authority, owner/agent/servis hesabı reddi** |
| D-01.8 Audit Log + Hash Zinciri + İmmutable Export | D-01.2, D-01.6 | 4 gün | P1 | **E4: pg_advisory_xact_lock / serializable, hash chain not WORM, harici imzalı export, tenant başına anahtar, rejected denemeler audit** |
| D-01.9 Secret Yönetimi (Vault entegrasyonu, rotasyon) | D-01.1 | 2 gün | P1 | Audit signing key, agent_keys, PDP keys tenant ayrımı |
| D-01.10 Gözlemlenebilirlik (metrics, logging, tracing) | D-01.1 | 2 gün | P1 | DEGRADED_MODE metric, advisor_stop_active, audit_chain_broken |
| D-01.11 Güvenlik Sertleştirme (CSP, HSTS, CORS, headers) | D-01.4 | 1 gün | P1 | Mock guard production fail |
| D-01.12 Test Stratejisi ve Negatif Test Paketi | Tümü | 4 gün | P0 | **R1-R5, E1-E6 negatif test matrisleri entegre** |
| D-01.13 Dağıtım Otomasyonu (docker-compose, kurulum scripti) | Tümü | 3 gün | P1 | Production mock guard, PROPOSAL referansları |

Toplam: ~45 gün (tek kişi), paralelleştirilebilir kısımlar ile ~30 güne indirgenebilir.

---

## D-01.1 — Proje İskeleti, Config, CI/CD

**Kapsam:**
- `business-center-api/` monorepo (veya ayrı repo) iskeleti
- TypeScript + Node.js 22 (ESM), Fastify veya Hono framework
- `tsconfig.json`, `eslint.config.js`, `prettier`, `vitest` yapılandırması
- Dockerfile (multi-stage, non-root user, distroless/base)
- docker-compose.yml (api, postgres, minio, vault, pdp mock)
- GitHub Actions CI: lint, typecheck, test, build, container scan, secret scan
- `gitleaks` / `trufflehog` pre-commit + CI
- `npm audit --omit=dev` CI gate (0 high/critical)
- `dependabot` yapılandırması
- **Mock guard:** `NODE_ENV=production` && (`MOCK_PDP` || `SIMULATION_MODE`) → build FAIL
- **PROPOSAL referans kuralı:** CI/docs lint — `PROPOSAL` belgelerine referans `PROPOSAL (onay bekliyor)` etiketi zorunlu

**Kabul Kriterleri:**
- `npm run lint && npm run typecheck && npm test` lokal geçiyor
- CI pipeline yeşil
- Docker image build ediliyor, `non-root` user çalışıyor
- `distroless` veya `alpine` base, boyut < 200MB
- `NODE_ENV=production MOCK_PDP=true` → build FAIL (`MOCK_GUARD_VIOLATION`)

**Negatif Testler:**
- `npm test` içinde `dangerouslySetInnerHTML`, `eval`, `new Function` kalıp taraması (fail etmeli)
- Secret içeren commit push edilmeye çalışıldığında CI fail etmeli
- `PROPOSAL` referansı etiketsiz → doc lint FAIL

**Risk:** Framework seçimi (Fastify vs Hono) — her ikisi de uygun, Fastify ekosistem genişliği için tercih edilebilir. Geri dönüş: iskeletten framework değiştirmek kolay (sadece adapter katmanı).

---

## D-01.2 — Tenant DB Şeması + RLS + Migrasyon İskeleti

**Kapsam:**
- PostgreSQL 16 + `pgcrypto` + `uuid-ossp`
- Şema dosyaları: `db/schema/001_init.sql`…`NNN_*.sql` (sıralı, idempotent)
- Migrasyon çalıştırıcı: `node-pg-migrate` veya `kysely-migrate`
- Tablolar: §4.1 tablosu (15 tablo) + **`human_authorities`** + **`agent_keys`** + **`platform_operators`** (merkezi operatörler için)
- Her tablo: `tenant_id UUID NOT NULL REFERENCES tenants(id)` (tenant-scoped tablolar için)
- **R1 — FORCE ROW LEVEL SECURITY + ayrı runtime rolü:**
  - `CREATE ROLE app_runtime NOINHERIT; REVOKE ALL ...; GRANT SELECT,INSERT,UPDATE,DELETE ...`
  - `CREATE ROLE app_migrator NOINHERIT;` (DDL + policy yönetimi)
  - `ALTER TABLE ... FORCE ROW LEVEL SECURITY;` (tüm tenant tabloları, owner dahil)
  - Policy: `USING (tenant_id = current_setting('app.current_tenant')::uuid) WITH CHECK (...)`
- `app.current_tenant` setting middleware'de `SET LOCAL` (transaction scope)
- **Connection pool guard:** Her transaction başında `SET LOCAL`, commit/rollback'ta otomatik temizlenir; pool reuse'ta sızıntı yok
- **Background job guard:** Job argümanında `tenant_id` zorunlu; yoksa job reddedilir
- İndeksler: `(tenant_id, created_at)`, `(tenant_id, status)`, FK indeksleri
- `audit_log.prev_hash` trigger fonksiyonu (SHA-256)
- `idempotency_keys` PK = `(tenant_id, key)` + `request_hash` (E2)
- `agent_keys` tablo (E1): `tenant_id`, `agent_id`, `public_key`, `allowed_event_types[]`, `valid_from/until`, `revoked`
- `human_authorities` tablo (R3): `human_id`, `tenant_id`, `scope`, `allowed_actions[]`, `valid_from/until`, `mfa_required`, `revoked`, `break_glass:boolean`, `approved_by_owner_auditor`
- `platform_operators` tablo (R4): sadece merkezi operatörler (`role IN ('support','billing','ops')`), müşteri verisi **yok**
- `idempotency_keys` TTL temizleme cron (pg_cron veya uygulama tarafı), soft delete + WORM audit

**Kabul Kriterleri:**
- `psql` ile şema uygulanıyor, RLS aktif + FORCE RLS
- `SET ROLE app_runtime; SET LOCAL app.current_tenant = '...'` ile tenant A tenant B verisini **okuyamaz/yazamaz** (SQL test)
- `INSERT`/`UPDATE`/`DELETE` tenant uyuşmazığında hata veriyor
- `app_runtime` rolü `BYPASSRLS` **yok**; `app_migrator` DDL yapabilir, `app_runtime` **YAPAMAZ**
- `SET LOCAL` transaction sonunda otomatik sıfırlanır; connection pool reuse'ta sızıntı yok (test)
- Background job `tenant_id` olmadan → RED
- `audit_log` `UPDATE`/`DELETE` denemesi `ERROR: permission denied` veriyor
- `prev_hash` zinciri: 100 kayıt ekleyip `SELECT verify_audit_chain()` doğruluyor
- `human_authorities` MFA zorunlu, `break_glass` 4h TTL, `owner`+`auditor` onaylı
- `platform_operators` müşteri verisi taşımıyor (data-boundary.md §2)

**Negatif Testler (SQL seviyesinde — R1.8, R4):**
```sql
-- Tenant A rolüyle bağlan
SET ROLE app_runtime;
SET LOCAL app.current_tenant = 'tenant-A-uuid';

-- 1. Tenant B verisine SELECT → 0 satır (USING)
SELECT * FROM tasks WHERE tenant_id = 'tenant-B-uuid';

-- 2. Tenant B verisine INSERT → ERROR (WITH CHECK)
INSERT INTO tasks (tenant_id, ...) VALUES ('tenant-B-uuid', ...);

-- 3. tenant bağlamı yok → RED (fail-closed)
RESET app.current_tenant;
SELECT * FROM tasks; -- 0 satır, hata değil

-- 4. Connection reuse: tenant A transaction commit → tenant B transaction
BEGIN; SET LOCAL app.current_tenant = 'tenant-B-uuid'; SELECT * FROM tasks; -- 0 satır
COMMIT; -- tenant A bağlamı otomatik geri DÖNMEZ (SET LOCAL)

-- 5. app_runtime BYPASSRLS denemesi → ERROR
SET ROLE app_runtime;
SET LOCAL app.current_tenant = 'tenant-A-uuid';
-- SUPERUSER olmayan rol BYPASSRLS alamaz

-- 6. Merkezi DB'de müşteri tablosu yok
\c mobi_control_plane;
SELECT * FROM tasks; -- ERROR: relation "tasks" does not exist

-- 7. human_authorities MFA olmadan release → 401
-- 8. break_glass 4h TTL geçmiş → 403
```

**Geri Dönüş:** Migrasyon dosyaları `DOWN` destekli; `DROP POLICY` + `DROP TABLE` ile tek komutta sıfırlanabilir. `app_runtime`/`app_migrator` rolleri `DROP ROLE` ile kaldırılabilir.

---

## D-01.3 — Kimlik/Oturum API (OIDC + HttpOnly Cookie)

**Kapsam:**
- `POST /auth/login`:
  - OIDC Authorization Code + PKCE akışı (redirect URI: `https://api.tenant.example.com/auth/callback`)
  - Yerel hesap yedeği: e-posta + Argon2id hash + TOTP/WebAuthn opsiyonel
  - Başarılı girişte: JWT (RS256, Vault'tan private key) → `HttpOnly; Secure; SameSite=Strict; Path=/` cookie
  - JWT claims: §3.1 (`sub`, `tenant_id`, `roles`, `departments`, `agent_ids`, `session_id`, `exp` 24h, `jti`, `rev_version`)
- `POST /auth/logout`: Cookie silme + `sessions` tablosunda `revoked_at` + token blacklist (Redis/DB)
- `POST /auth/refresh`: Access token yenileme (rotation, eski `jti` blacklist, yeni `rev_version`)
- `POST /auth/switch-tenant`: `tenant_memberships` kontrolü → yeni JWT + cookie (yeni `rev_version`)
- `GET /auth/me`: Mevcut oturum bilgisi (tenant, roller, agent_ids, `rev_version`)
- Oturum yönetimi: `sessions` tablosu (id, user_id, tenant_id, user_agent, ip, created_at, expires_at, revoked_at, rev_version)
- CSRF: `SameSite=Strict` + mutasyonlarda `X-CSRF-Token` header (cookie'den türetilen, Double Submit)
- **E5 — Oturum/yetki iptali:**
  - `tenant_memberships` / `human_authorities` UPDATE → `sessions.revoked_at = now()`, JWT `jti` blacklist (TTL = `exp` - now)
  - Access token 15 dk + refresh token rotation (her refresh'te yeni `jti`, eski blacklist, `rev_version` artırılır)
  - Revocation version check: her request'te `session_rev_version` (tenant cache) karşılaştırılır; artış → 401 `SESSION_REVOKED`
  - MFA koşulu: kritik yetki değişikliği (owner/admin) → sonraki mutasyonda MFA yeniden doğrulama zorunlu

**Kabul Kriterleri:**
- OIDC akışı çalışıyor (mock IdP ile test)
- Cookie `HttpOnly` → `document.cookie` erişilemiyor (browser test)
- `SameSite=Strict` → cross-site request cookie gönderilmiyor
- Token süresi dolunca 401, `/auth/refresh` ile yenileniyor
- `switch-tenant` yetkisiz tenant için 404 (tenant enumeration önleme)
- Aynı anda 5 farklı tarayıcıda giriş → 5 ayrı `session_id`, hepsi geçerli
- Logout → tüm cihazlarda cookie siliniyor, `revoked_at` doluyor
- **E5:** Rol/üyelik değişimi → 15 dk içinde aktif token'lar 401 `SESSION_REVOKED`; refresh rotation çalışıyor; MFA yeniden doğrulama kritik işlemlerde zorunlu

**Negatif Testler:**
- `document.cookie` ile session cookie okunmaya çalışılıyor → boş
- CSRF token olmadan `POST /api/tasks` → 403
- Süresi dolmuş token ile istek → 401 `TOKEN_EXPIRED`
- `switch-tenant` body'de `tenant_id` gönderilip yetkisi yoksa → 404 (tenant listesi sızmaz)
- JWT `sub` değiştirilip imzasız gönderiliyorsa → 401 `INVALID_SIGNATURE`
- **E5:** `tenant_memberships` UPDATE sonrası 15 dk içinde eski token → 401; refresh token rotation → yeni `jti`, eski blacklist; kritik işlem MFA olmadan → 401 `MFA_REQUIRED`

**Risk:** OIDC entegrasyonu müşteri IdP'sine bağlı; mock IdP (Keycloak/Authentik) CI'da kullanılmalı. Geri dönüş: yerel hesap yedeği her zaman çalışır.

---

## D-01.4 — API Gateway + Middleware

**Kapsam:**
- Fastify/Hono middleware zinciri (sıralı):
  1. `request-id` (UUID v4, header `X-Request-Id` + response header)
  2. `rate-limit` (token bucket: 100 req/dk/IP+tenant, burst 200, Redis/DB)
  3. `cors` (origin tenant alt alanı, `credentials: true`, wildcard YOK)
  4. `helmet` / güvenlik başlıkları (HSTS, CSP, Referrer-Policy, Permissions-Policy)
  5. `cookie-parser` (signed cookie, secret Vault'tan)
  6. `auth` (JWT doğrulama, `exp`/`jti` blacklist, `sub`/`tenant_id`/`roles`/`rev_version` çıkarma)
  7. **`tenant-context` (R1):** `SET LOCAL app.current_tenant = <jwt.tenant_id>` (transaction scope)
  8. `csrf` (mutasyonlarda `X-CSRF-Token` header doğrulama)
  9. **`idempotency` (E2):** `Idempotency-Key` header zorunlu, `idempotency_keys` kontrol (request_hash, atomic conflict)
  10. **`revocation-check` (E5):** `session_rev_version` karşılaştırma; artış → 401 `SESSION_REVOKED`
  11. `request-validation` (Zod şemaları, `unknown` property reddedilir)
- Hata işleyici: standart `{ error: { code, message } }`, bilgi sızıntısı yok
- 401/403/404 ayrımı: 403 tenant uyuşmazlığında 404 döndür (tenant enumeration önleme)
- **Mock guard (R5):** `NODE_ENV=production` && (`MOCK_PDP` || `SIMULATION_MODE`) → startup FAIL `MOCK_GUARD_VIOLATION`
- **DEGRADED_MODE:** Güvenli sürüme dönülemezse `/ready` 503, mutasyon endpoint'leri 503 `DEGRADED_MODE`

**Kabul Kriterleri:**
- Tüm middleware sırası doğru, testlerde sıralama doğrulanıyor
- Rate limit aşıldığında 429 + `Retry-After`
- CORS preflight (OPTIONS) çalışıyor, origin kontrol ediliyor
- Güvenlik başlıkları response'ta mevcut (CSP, HSTS, vb.)
- Tenant A tokenıyla Tenant B kaynağı → 404 (403 değil)
- `Idempotency-Key` olmadan `POST` → 400 `IDEMPOTENCY_KEY_REQUIRED`
- Aynı `(tenant_id, key)` + aynı `request_hash` → ilk yanıt; farklı `request_hash` → 409 `IDEMPOTENCY_CONFLICT`
- **E5:** `session_rev_version` artışı → 401 `SESSION_REVOKED`
- **R5:** `NODE_ENV=production MOCK_PDP=true` → startup FAIL `MOCK_GUARD_VIOLATION`
- **DEGRADED_MODE:** `/ready` 503, `POST /api/tasks` → 503 `DEGRADED_MODE`

**Negatif Testler:**
- `X-Request-Id` header enjekte edilip tekrar deneniyor → idempotency engelliyor
- CSP `script-src 'self'` inline script engelliyor
- HSTS header `preload` ile geliyor
- `Referrer-Policy: strict-origin-when-cross-origin` ayarlı
- Tenant A tokenıyla Tenant B kaynağı → 404 (403 değil)
- `session_rev_version` artırılıp eski token ile istek → 401 `SESSION_REVOKED`
- `NODE_ENV=production MOCK_PDP=true` → startup `EXIT 1` `MOCK_GUARD_VIOLATION`
- Migration `DOWN` sonrası veri tutarlılığı → PASS

**Geri Dönüş:** Middleware'ler bağımsız modüller; sıralama `app.ts` merkezi dosyasında, tek satırla devre dışı bırakılabilir. `MOCK_GUARD` config bayrağıyla kontrol edilebilir.

---

## D-01.5 — PDP Konnektörü (İmzalı İstek/Yanıt, Fail-Closed)

**Kapsam:**
- `PdpClient` sınıfı:
  - `decide(request: PdpDecisionRequest): Promise<PdpDecisionResponse>`
  - mTLS: `cert/key/ca` Vault'tan okunur, `agent` TLS config
  - **R2 — İstek imzalama (tam bağlam):**
    `signature = JWS(request_id+tenant_id+actor_id+actor_type+agent_id+agent_manifest_hash+action+resource+requested_at+policy_version+payload_hash+jti, API_SIGNING_KEY)`
  - **R2 — Yanıt doğrulama (tam bağlam):**
    - `JWS.verify(response.signature, PDP_PUBLIC_KEY)` (JWKS ile `key_id` çözümü)
    - Algoritma sabitleme: sadece `EdDSA` (Ed25519); `none`/`HS256`/`RS256` → RED
    - Issuer/Audience: `issuer == "mobi-platform-pdp"` ∧ `audience == "business-center-api"`
    - Alan eşitliği: `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource` birebir eşleşmeli
    - `decided_at` ±5 dk; `expires_at` > now()
    - `key_id` revoke edilmiş → RED
    - `jti` `idempotency_keys` kontrol (replay koruması)
  - **Fail-closed:** Doğrulama hatası / timeout / network error / mTLS handshake hatası → `{ decision: 'deny', reason_code: 'pdp_unavailable', audit_reference: uuid }` + audit `pdp_invalid_signature` + `pdp_decision_rejected`
  - Circuit breaker: 5 ardışık hata → 30 sn open → half-open
- PDP endpoint: `https://pdp.tenant.internal/v1/policy/decide` (iç ağ, mTLS)
- Mock PDP: CI/testlerde `mobi_platform` policy engine mock'u (16 kural subset)
- **R5 — Mock guard:** Production config (`NODE_ENV=production`) && `MOCK_PDP=true` → startup FAIL `MOCK_GUARD_VIOLATION`

**Kabul Kriterleri:**
- Geçerli imzalı yanıt → doğrulama PASS, karar işlenir
- Bozuk imza → fail-closed DENY, audit `pdp_invalid_signature`
- `request_id` uyuşmazlığı → fail-closed DENY
- `tenant_id` uyuşmazlığı → fail-closed DENY
- `actor_id`/`actor_type` uyuşmazlığı → fail-closed DENY
- `agent_manifest_hash` uyuşmazlığı → fail-closed DENY
- `action`/`resource` uyuşmazlığı → fail-closed DENY
- `decided_at` 6 dk önce → fail-closed DENY
- `expires_at` geçmiş → fail-closed DENY
- `key_id` revoke edilmiş → fail-closed DENY
- `jti` tekrar (replay) → fail-closed DENY
- İmza `none` algoritması → fail-closed DENY
- PDP 5 sn timeout → fail-closed DENY, circuit breaker tetiklenir
- mTLS handshake başarısız → fail-closed DENY
- **R5:** `NODE_ENV=production MOCK_PDP=true` → startup FAIL `MOCK_GUARD_VIOLATION`

**Negatif Testler (R2 matrisi entegre):**
- Sahte ALLOW yanıtı (imzasız) → RED
- Yanıt `decision: 'allow'` ama `signature` farklı key ile → RED
- `request_id` yeniden kullanımı → RED (idempotency)
- PDP yanıtı `decided_at` gelecekte → RED
- `issuer`/`audience` uyuşmazlığı → RED
- `algorithm` `HS256` → RED
- `key_id` revoke edilmiş → RED
- `expires_at` geçmiş → RED

**Geri Dönüş:** `PdpClient` interface'i; gerçek PDP yokken mock ile geliştirme devam eder. Mock ↔ Gerçek geçişi config bayrağıyla (production'da mock FAIL). `MOCK_GUARD` production'da bypass edilemez.

---

## D-01.6 — Görev/Onay/Event API (RLS Zorunlu, Idempotency, E1, E2, E3)

**Kapsam:**
- `POST /api/tasks`:
  - Girdi: `CreateTaskRequest` (Zod: title, description, priority, action, resource, depends_on[])
  - PDP çağrısı: `action`, `resource` + `request_id` + **R2 tam bağlam** (actor, agent manifest, payload_hash, jti)
  - PDP `allow` → `tasks` INSERT (RLS), `task_transitions` INSERT, `pdp_decisions` INSERT (imza ile)
  - PDP `human_approval` → `tasks` `approval_status='pending'`, `approval_requests` INSERT, `pdp_decisions` INSERT
  - PDP `deny/security_review` → `tasks` `status='failed'`, `pdp_decisions` INSERT
- `GET /api/tasks/:id`: RLS otomatik filtreler
- `POST /api/tasks/:id/cancel`: PDP `task.cancel` → `allow` ise `status='cancelled'`, transition + audit
- `POST /api/approvals`: `action_id`, `scope`, `max_amount_usd`, `valid_until` → `approval_requests` INSERT (`decision_hash` SHA-256 `action_id`+`scope`+`amount_usd`+`valid_until`)
- `POST /api/approvals/:id/vote`:
  - **E3:** `voter_type = 'human'` (PK); `voter_id = jwt.sub` (body'den alınmaz!)
  - `decision_hash` zorunlu; iki oylama `decision_hash` eşleşmeli (uyuşmazlık → 400 `DECISION_MISMATCH`)
  - `approval_votes` INSERT (PK: `approval_id, voter_id, voter_type` → duplicate 409; `voter_type='human'` zorunlu)
  - Distinct human voter sayısı ≥ `required_approvers` → **uygulama doğrudan approved yapmaz**; PDP `approval_decide` çağrısı (`approval_reference`, `decision_hash`, `voter_ids`)
  - PDP `allow` → `approved`; PDP `deny` → `rejected` (fail-closed)
  - **Yarış koşulları (E3):** `approval_votes` INSERT + `approval_requests` UPDATE tek transaction (`SERIALIZABLE` isolation veya advisory lock); PDP çağrısı transaction dışı ama `approval_reference` nonce ile idempotent
  - **Üyelik/yetki değişimi (E3):** `tenant_memberships` / `human_authorities` UPDATE → bekleyen `approval_requests` için `voter_id` geçersizse oylar iptal, `decision='revoked'`; aktif token/session `jti` blacklist + revocation version check
- `POST /api/events`:
  - **E1:** `SignedEvent` doğrulama — imza (`agent_keys.public_key`) + `occurred_at` ±10 dk + `event_id` idempotency_keys yok mu + `agent_keys` geçerli mi (`tenant_id`, `agent_id`, `event_type` ∈ `allowed_event_types`, `valid_from/until`, `revoked=false`)
  - `events` INSERT, `idempotency_keys` INSERT (E2)
- **E2 — Idempotency (güçlendirilmiş):** Tüm mutasyonlarda `Idempotency-Key` header zorunlu; `idempotency_keys` PK = `(tenant_id, key)` + `request_hash` (SHA-256 canonical JSON); aynı `(tenant_id, key)` + aynı `request_hash` → güvenli tekrar; farklı `request_hash` → 409 `IDEMPOTENCY_CONFLICT`; eşzamanlı: `INSERT ... ON CONFLICT DO NOTHING` + transaction; kayıtlar kalıcı (2 yıl TTL)

**Kabul Kriterleri:**
- `POST /api/tasks` PDP `allow` → task oluşturuluyor, `pdp_decisions` imzalı kayıt var
- PDP `human_approval` → task `pending`, approval request var, `approval_votes` boş
- İki farklı human voter (farklı `sub`) oy verince → PDP `approval_decide` çağrılır, PDP `allow` → `approved`
- Aynı human voter iki kez oylamaz (409); agent/servis hesabı oylamaz (400 `VOTER_TYPE_MISMATCH`)
- `decision_hash` uyuşmazlığı → 400 `DECISION_MISMATCH`
- PDP `approval_decide` `deny` → `rejected` (fail-closed)
- `POST /api/events` imzasız / bilinmeyen agent_key / iptal edilmiş key / event_type izinli değil → 400 `INVALID_SIGNATURE` / `AGENT_KEY_INVALID` / `EVENT_TYPE_NOT_ALLOWED`
- `occurred_at` 11 dk önce → 400 `TIMESTAMP_STALE`
- Aynı `(tenant_id, event_id)` tekrar → ilk yanıt (idempotency E2)
- Farklı `request_hash` ile aynı `Idempotency-Key` → 409 `IDEMPOTENCY_CONFLICT`
- Tenant A tokenıyla Tenant B task oluşturulamaz (RLS)
- **E3:** Üyelik değişimi → bekleyen onay oyları iptal, `decision='revoked'`; token/session blacklist + rev_version

**Negatif Testler:**
- `action: 'erp:order:create'` PDP `deny` → task `failed`, `pdp_decisions.decision='deny'`
- Onay `valid_until` geçmiş → `expired`, otomatik `deny`
- Onay `scope.amount_usd` > `max_amount_usd` → PDP `deny` (R14)
- `decision_hash` uyuşmazlığı → 400 `DECISION_MISMATCH`
- Agent oylama dener → 400 `VOTER_TYPE_MISMATCH`
- `Idempotency-Key` header olmadan mutasyon → 400
- Farklı `request_hash` ile aynı key → 409 `IDEMPOTENCY_CONFLICT`
- Eşzamanlı aynı key + hash → bir tane işler, diğerleri saklı yanıtı alır
- **E3:** `tenant_memberships` UPDATE sonrası bekleyen onay `voter_id` geçersiz → oylar iptal, `decision='revoked'`

**Geri Dönüş:** Her endpoint ayrı route dosyası; PDP entegrasyonu `PdpClient` üzerinden; testlerde mock PDP. `agent_keys` / `human_authorities` tabloları migration `DOWN` ile kaldırılabilir.

---

## D-01.7 — Danışman Durdurma API (PDP R09 Entegrasyonu, R3)

**Kapsam:**
- `POST /api/advisor-stop/apply`:
  - Sadece `actor_type='agent'` + `capabilities.advisor_stop_apply=true` (manifest)
  - Girdi: `task_id`, `rule_id`, `evidence` (JSON)
  - PDP `advisor_stop_apply` çağrısı (R09) → `allow` ise `advisor_stop` INSERT `active=true` + `applied_by` (danışman agent_id) + `evidence` + `applied_at` + `pdp_reference` (R09 karar referansı)
  - `advisor_stop_audit` INSERT (`action='apply'`, `actor=danışman`, `evidence`, `pdp_reference`)
- `GET /api/advisor-stop/status`: `advisor_stop` aktif mi?
- **R3 — `POST /api/advisor-stop/release`:**
  - **Yalnızca `human_authority` kaydı** (tablo `human_authorities`): `human_id` (JWT `sub`), `tenant_id`, `scope` (`advisor_stop.release`), `allowed_actions[]`, `valid_from`, `valid_until`, `mfa_required: true`, `revoked: false`, `break_glass:boolean`, `approved_by_owner_auditor`
  - İstek body: `stop_id`, `authority_id`, `mfa_challenge_response`
  - `human_authorities` kontrol: `authority_id` geçerli? `revoked=false`? `valid_until > now`? `scope` kapsıyor? `mfa_required` → MFA doğrulama?
  - PDP `advisor_stop_release` çağrısı: `stop_id`, `human_authority_id`, `mfa_verified` → R09 insan onayı doğrular
  - PDP `allow` → `advisor_stop.active=false`, `advisor_stop_audit` INSERT (`action='release'`, `human_authority_id`, `approval_reference`)
  - **Owner/agent/servis hesabı/owner etiketi tek başına KALDIARAMAZ** — `human_authority` yoksa 403 `NOT_AUTHORIZED`
  - İnsan onayı belirli stop olayına bağlanır (`stop_id`); kapsam genişletilemez, tekrar kullanılamaz (`approval_reference` nonce), süre sınırlı (`valid_until`)
  - **Break-glass:** `break_glass_authority` kaydı varsa (sadece `advisor_stop.release`, 4h TTL, `owner`+`auditor` onaylı, audit trail) → yeni istisna icat edilmez
  - Kararsızlık/doğrulama hatasında stop **DEVAM EDER**: `human_authority` yoksa, MFA başarısızsa, PDP `deny` → `active=true` kalır
- Her mutasyon (`POST /api/tasks`, `POST /api/tasks/:id/cancel`, `POST /api/approvals/:id/vote`) middleware'de:
  - `advisor_stop.active=true` için tenant → 403 `ADVISOR_STOP_ACTIVE` + PDP `deny` (R09)

**Kabul Kriterleri:**
- Danışman (agent) `apply` → PDP R09 `allow` → `active=true`, audit var
- Yönetici (agent) `apply` → 403 `NOT_AUTHORIZED` (manifest capability yok)
- `active=true` iken `POST /api/tasks` → 403 `ADVISOR_STOP_ACTIVE`
- **R3:** Owner (JWT) `release` dener, `human_authority` yok → 403 `NOT_AUTHORIZED`
- **R3:** Agent (yönetici) `release` dener → 403 `NOT_AUTHORIZED` (manifest capability yok)
- **R3:** Geçerli `human_authority` ama MFA başarısız → 401 `MFA_REQUIRED` → stop `active=true` kalır
- **R3:** `human_authority` `valid_until` geçmiş → 403 `AUTHORITY_EXPIRED`
- **R3:** `human_authority` `scope` `advisor_stop.release` içermiyor → 403 `SCOPE_MISMATCH`
- **R3:** PDP R09 `deny` (kanıt yetersiz / insan yetkisi geçersiz) → 403 `PDP_DENY` → stop kalır
- **R3:** Aynı `approval_reference` ikinci kullanım → 409 `REPLAY_DENIED`
- **R3:** Break-glass 4h TTL geçmiş → 403 `BREAK_GLASS_EXPIRED`
- Operator/Manager `release` → 403 `NOT_AUTHORIZED` (rol yetkisiz)

**Negatif Testler (R3 matrisi entegre):**
| # | Senaryo | Beklenen |
|---|---|---|
| 1 | Owner JWT `release`, `human_authority` yok | 403 `NOT_AUTHORIZED` |
| 2 | Agent (yönetici) `release` | 403 `NOT_AUTHORIZED` |
| 3 | Geçerli `human_authority` ama MFA başarısız | 401 `MFA_REQUIRED` → stop kalır |
| 4 | `human_authority` `valid_until` geçmiş | 403 `AUTHORITY_EXPIRED` |
| 5 | `human_authority` `scope` eksik | 403 `SCOPE_MISMATCH` |
| 6 | PDP R09 `deny` | 403 `PDP_DENY` → stop kalır |
| 7 | Aynı `approval_reference` replay | 409 `REPLAY_DENIED` |
| 8 | Break-glass 4h TTL geçmiş | 403 `BREAK_GLASS_EXPIRED` |

**Geri Dönüş:** Sadece 2 endpoint + middleware kontrolü; `human_authorities` / `break_glass_authority` tabloları migration `DOWN` ile kaldırılabilir. PDP R09 mock ile test.

---

## D-01.8 — Audit Log + Hash Zinciri + Immutable Export (E4)

**Kapsam:**
- `audit_log` tablosu (§4.1, §6.2): `prev_hash` trigger (`BEFORE INSERT`)
- Trigger fonksiyonu: `prev_hash = sha256(coalesce((SELECT prev_hash FROM audit_log WHERE tenant_id = NEW.tenant_id ORDER BY id DESC LIMIT 1), '\x00') || NEW_without_hash)`
- **E4 — Eşzamanlı yazma kilidi:** `audit_log` INSERT'te tenant başına sıralılık için `pg_advisory_xact_lock(hashtext(NEW.tenant_id::text))`; veya `INSERT ... ON CONFLICT DO NOTHING` + `prev_hash` hesaplama trigger `BEFORE INSERT` (serializable etkisi)
- **Hash chain tek başına WORM/immutability DEĞİL:** uygulama runtime rolü `INSERT` yapabilir; geçmiş kayıtları değiştirme/silme yetkisi **yok** (`REVOKE UPDATE, DELETE ON audit_log FROM app_runtime`); ancak root/DBA yine de değiştirebilir
- **Harici imzalı checkpoint/export (E4):** Günlük `GET /api/audit/export` → imzalı JSONL (Ed25519, kontrol düzlemi anahtarı); `Content-Disposition: attachment; filename="audit-<tenant>-<from>-<to>.jsonl.sig"`; bağımsız doğrulama için `verify_audit_export(file, public_key)` araç sağlanır
- **Anahtar sahipliği/rotasyon/tenant ayrımı/merkezi ele geçirilme (E4):** İmzalama anahtarı tenant başına ayrı (Vault `tenant/{id}/audit_signing_key`); rotasyon 90 gün; merkezi sistem ele geçirilse bile tenant audit export'ları bağımsız doğrulanabilir
- **Reddedilen işlemler/guvenlik hataları (E4):** PDP `deny`, 403, 401, imza hatası, replay denemesi, RLS bypass denemesi → `audit_log` INSERT (`decision='deny'`, `rule_id='RLS_BYPASS_ATTEMPT'` vb.)
- `audit_log` `UPDATE`/`DELETE` revoke (sadece `INSERT` izinli `app_runtime` rolü için)

**Kabul Kriterleri:**
- 1000 kayıt ekleyip `verify_audit_chain()` → `true`
- Eşzamanlı 100 INSERT (farklı tenant) → `pg_advisory_xact_lock` sıralılık, zincir bozulmaz
- Ortadaki bir kayıt `UPDATE` deneniyor → `ERROR: permission denied`
- Export JSONL imzası doğrulanıyor (ayrı public key ile); `verify_audit_export` PASS
- Export sadece `owner`/`admin`/`auditor` rolü için çalışıyor (403 diğerleri)
- **E4:** Merkezi sistem ele geçirilse (kontrol düzlemi anahtarı çalınır) → tenant audit export'ları tenant anahtarıyla bağımsız doğrulanabilir (PASS)
- **E4:** Reddedilen işlemler (PDP deny, 403, 401, imza hatası, replay, RLS bypass) → `audit_log` `decision='deny'`, `rule_id` set edilmiş
- `prev_hash` ilk kayıt için `00...00` (32 byte)

**Negatif Testler:**
- `DELETE FROM audit_log` → `ERROR: permission denied`
- `UPDATE audit_log SET decision='allow'` → `ERROR`
- Export imzası bozulmuş dosya → doğrulama FAIL
- **E4:** Eşzamanlı 100 INSERT aynı tenant → zincir sıralı, `prev_hash` tutarlı
- **E4:** Merkezi anahtar çalınır → tenant export `verify_audit_export` yine PASS (tenant anahtarı ayrı)
- **E4:** PDP deny / 403 / replay / RLS bypass → `audit_log` `decision='deny'`, `rule_id` dolu

**Geri Dönüş:** Trigger + fonksiyon SQL dosyası; uygulama kodu sadece `INSERT` yapar. `pg_advisory_xact_lock` kaldırılabilir (performance için). Tenant anahtarları Vault'ta ayrı path'te.

---

## D-01.9 — Secret Yönetimi (Vault Entegrasyonu, Rotasyon)

**Kapsam:**
- HashiCorp Vault (tenant VPS'inde, dev mode değil, production config)
- Secret yolları: `secret/data/business-center/<tenant_id>/<secret_name>`
- Uygulama başlangıcında Vault'tan okur, bellekte tutar (restart gerektirir rotasyon)
- Rotasyon API: `POST /admin/secrets/rotate` (sadece `owner` + MFA)
  - Yeni anahtar üretir, Vault'a yazar, eski anahtarı `destroy` etmez (geçiş için)
  - JWT imzalama anahtarı rotasyonu: yeni RS256 key pair, cookie'ler yeni key ile imzalanır, eskisi 24h geçerli kalır (`rev_version` artırılır)
- **Tenant ayrımı:** PDP keys, agent_keys, audit_signing_key, JWT keys — her tenant `tenant/{id}/` path'inde ayrı
- `gitleaks` / `trufflehog` CI gate
- `.env` dosyası YOK; tüm config Vault'tan veya environment variable (Vault agent injector ile)
- **R5 — Mock guard:** Production'da dev mode Vault kullanılamaz; `VAULT_DEV_MODE=true` + `NODE_ENV=production` → startup FAIL

**Kabul Kriterleri:**
- Uygulama Vault'tan secret okuyarak başlıyor (token env var ile)
- Rotasyon API çalışıyor, yeni anahtar Vault'ta, eski anahtar erişilebilir
- JWT rotasyon sonrası eski cookie 24h geçerli, yenisi yeni key ile (`rev_version` artırılır)
- `gitleaks` CI'da secret içeren commit reddediliyor
- Vault unseal key'leri Mobi AI personeline **verilmez** (müşteri tutar)
- **R5:** `NODE_ENV=production VAULT_DEV_MODE=true` → startup FAIL `VAULT_DEV_MODE_VIOLATION`

**Negatif Testler:**
- Vault erişilemezse uygulama başlangıçta FAIL (fail-closed)
- Rotasyon API `owner` dışı rol → 403
- `.env` dosyası repo'ya commit edilmeye çalışılır → `gitleaks` FAIL
- **R5:** `NODE_ENV=production VAULT_DEV_MODE=true` → startup FAIL

**Geri Dönüş:** Vault yokken `process.env` fallback (sadece dev); production'da Vault zorunlu. `VAULT_DEV_MODE` production'da bypass edilemez.

---

## D-01.10 — Gözlemlenebilirlik (Metrics, Logging, Tracing)

**Kapsam:**
- Structured JSON logging (pino): `level`, `time`, `request_id`, `tenant_id`, `actor_id`, `action`, `duration_ms`, `status`
- Metrics (Prometheus `/metrics`):
  - `http_requests_total{method,path,status,tenant}`
  - `http_request_duration_seconds{method,path}`
  - `pdp_decide_duration_seconds`
  - `pdp_failures_total{reason}`
  - `tasks_created_total{status}`
  - `approvals_total{decision}`
  - `advisor_stop_active{tenant}`
  - `audit_log_entries_total`
- Distributed tracing (OpenTelemetry): `traceparent` header propagasyonu; PDP, DB, Vault span'ları
- Health check: `GET /health` (liveness), `GET /ready` (readiness: DB, Vault, PDP erişilebilir)
- Alerting kuralları (PrometheusRule): PDP failure rate > 1%, advisor_stop active > 0, audit chain broken

**Kabul Kriterleri:**
- `/metrics` endpoint çalışıyor, temel metrikler çıkıyor
- Loglarda `request_id` ile isteğin tamamı takip edilebiliyor
- Trace `jaeger`/`zipkin` collector'a gidiyor (mock collector test)
- `/ready` PDP erişilemezse 503, erişilebilirse 200
- Alert kuralları test ortamında tetikleniyor

**Negatif Testler:**
- Loglarda `password`, `token`, `secret`, `credit_card` kalıpları YOK (regex test)
- `request_id` header enjekte edilip loglarda karşılanıyor

---

## D-01.11 — Güvenlik Sertleştirme (CSP, HSTS, CORS, Headers)

**Kapsam:** (D-01.4 middleware'de uygulanır, burada kabul kriterleri)
- CSP: `default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' https://api.tenant.example.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
- HSTS: `max-age=31536000; includeSubDomains; preload`
- Referrer-Policy: `strict-origin-when-cross-origin`
- Permissions-Policy: `geolocation=(), microphone=(), camera=(), payment=()`
- X-Content-Type-Options: `nosniff`
- X-Frame-Options: `DENY`
- Cross-Origin-Opener-Policy: `same-origin`
- Cross-Origin-Resource-Policy: `same-origin`
- CORS: origin tenant alt alanı, `credentials: true`, `methods: GET,POST,OPTIONS`, `headers: Content-Type,Authorization,X-CSRF-Token,Idempotency-Key`

**Kabul Kriterleri:**
- Tüm header'lar response'ta mevcut (curl ile doğrulama)
- CSP inline script engelliyor (test sayfası)
- HSTS `preload` listesi uygun
- CORS wildcard origin reddediliyor

---

## D-01.12 — Test Stratejisi ve Negatif Test Paketi

**Kapsam:**
- Birim testler (vitest): her modül, mock PDP/DB/Vault
- Entegrasyon testleri: testcontainers (PostgreSQL, Redis, Vault, Mock PDP)
- E2E testler: Playwright (API seviyesi, cookie/CSRF/idempotency akışları)
- **Negatif test paketi** (GÜV-01…GÜV-08 kapatma kanıtı):
  - `audit-negative.ts` güncellenir → gerçek API/DB/PDP'e karşı çalışır
  - Her GÜV için en az 1 negatif test (sahte imza, tenant enumeration, uydurma voter, advisor stop bypass, bozuk event imzası, replay, audit UPDATE, RLS bypass)
- Contract testler: PDP request/response şeması (Zod → OpenAPI → PDP mock ile doğrulama)
- CI pipeline: `lint → typecheck → unit → integration → e2e → negative → contract`
- Coverage gate: `lines > 80%`, `branches > 70%` (negatif testler hariç)

**Kabul Kriterleri:**
- Tüm testler CI'da yeşil
- Negatif test paketi 10/10 PASS (gerçek backend'e karşı)
- Coverage gate geçiyor
- Contract test PDP mock ile uyumlu

**Geri Dönüş:** Negatif test paketi `docs/tasks/audit-negative.ts` tabanlı; D-02…D-07 uygulandıkça genişletilecek.

---

## D-01.13 — Dağıtım Otomasyonu (docker-compose, Kurulum Scripti)

**Kapsam:**
- `docker-compose.yml` (production profile):
  - `api` (build: `.`, non-root, healthcheck: `/ready`)
  - `postgres` (16, init: schema SQL, volume)
  - `redis` (7, rate limit, session blacklist)
  - `vault` (1.15, production config, unseal script)
  - `minio` (nesne depolama)
  - `qdrant` (vektör)
  - `pdp` (mobi_platform container, ayrı image)
  - `nginx` (TLS termination, reverse proxy, rate limit)
- Kurulum scripti (`install.sh`):
  - Sistem gereksinimleri (Docker, docker-compose, 4GB RAM, 50GB disk)
  - `.env` üretimi (Vault root token, DB şifre, JWT key, TLS sertifikası — self-signed veya Let's Encrypt)
  - `docker-compose up -d` + healthcheck bekleme
  - İlk tenant oluşturma (CLI: `npm run tenant:create -- --name "..." --owner-email "..."`)
  - OIDC config (opsiyonel, IdP URL/client_id/secret)
- Yedekleme scripti (`backup.sh`): günlük tam + saatlik artımlı (pg_dump + minio mc mirror), şifreli (age/GPG), S3/MinIO'ya
- Güncelleme scripti (`update.sh`): image pull + migrate + rolling restart + healthcheck

**Kabul Kriterleri:**
- Temiz VM'de `./install.sh` → 10 dk içinde API `/ready` 200
- `tenant:create` CLI çalışıyor, owner kullanıcı + JWT cookie alınıyor
- `backup.sh` → restore testi (`restore.sh`) veri kaybı yok
- `update.sh` → sıfır downtime (rolling), healthcheck geçiyor
- TLS sertifikası otomatik yenileniyor (Let's Encrypt + certbot container)

**Negatif Testler:**
- Yanlış `.env` (eksik secret) → install scripti FAIL + açıklayıcı hata
- Disk dolu → backup scripti FAIL + alert
- Vault sealed → API `/ready` 503

---

## Bağımlılık Grafiği ve Sıralama

```
D-01.1
  ├─► D-01.2 (DB şeması)
  ├─► D-01.3 (Auth)
  ├─► D-01.4 (Gateway) ◄── D-01.3
  ├─► D-01.5 (PDP Client) ◄── D-01.4
  ├─► D-01.6 (Task/Approval/Event API) ◄── D-01.2, D-01.4, D-01.5
  ├─► D-01.7 (Advisor Stop) ◄── D-01.5, D-01.6
  ├─► D-01.8 (Audit Log) ◄── D-01.2, D-01.6
  ├─► D-01.9 (Vault) ◄── D-01.1
  ├─► D-01.10 (Observability) ◄── D-01.1
  ├─► D-01.11 (Security Hardening) ◄── D-01.4
  ├─► D-01.12 (Test Paketi) ◄── Tümü
  └─► D-01.13 (Deployment) ◄── Tümü
```

**Paralel çalıştırılabilir gruplar:**
- Grup A: D-01.1 → D-01.2, D-01.3, D-01.9, D-01.10 (bağımsız)
- Grup B: D-01.4 (D-01.3 sonrası)
- Grup C: D-01.5 (D-01.4 sonrası)
- Grup D: D-01.6, D-01.8 (D-01.2, D-01.4, D-01.5 sonrası)
- Grup E: D-01.7 (D-01.5, D-01.6 sonrası)
- Grup F: D-01.11 (D-01.4 sonrası), D-01.12 (tümü sonrası), D-01.13 (tümü sonrası)

---

## Geri Dönüş Planı (Her Görev İçin)

| Görev | Geri Dönüş |
|---|---|
| D-01.1 | `git checkout main && docker-compose down -v` |
| D-01.2 | `pg_dump` + `DROP SCHEMA public CASCADE; CREATE SCHEMA public;` + migrasyon `DOWN` |
| D-01.3 | Cookie isimleri değiştir, eski cookie `Max-Age=0` ile sil |
| D-01.4 | Middleware sırasını `app.ts`'de yorum satırı yap |
| D-01.5 | `PdpClient` mock implementation'a geç (config bayrağı) |
| D-01.6 | Route'ları `app.ts`'de disable et |
| D-01.7 | `advisor_stop` middleware'ini bypass et |
| D-01.8 | Trigger `DROP TRIGGER`, `audit_log` `REVOKE` kaldır |
| D-01.9 | Vault configini dev mode'a çevir, env var fallback |
| D-01.10 | Metrics endpoint'ini kapat |
| D-01.11 | CSP `report-only` moduna al |
| D-01.12 | Testleri `skip` et |
| D-01.13 | `docker-compose down -v` |

---

## D-02…D-08 Bağlantıları (İleri Aşamalar)

| Sonraki Görev | D-01 Çıktısı | GÜV Kapatma |
|---|---|---|
| D-02 Gerçek Kimlik/Oturum | OIDC + HttpOnly cookie, tenant/actor JWT'den | GÜV-02 |
| D-03 PDP Karar Bütünlüğü | İmzalı PDP istek/yanıt, fail-closed, circuit breaker | GÜV-01 |
| D-04 Onay Mekanizması | İki-kişi kuralı (distinct voter), nonce, süre, PDP R14 | GÜV-03 |
| D-05 Danışman Stop | PDP R09 state, owner onayı, middleware engelleme | GÜV-04 |
| D-06 Event/Replay | JWS imza, tazelik, kalıcı idempotency_keys | GÜV-05 |
| D-07 Audit Trail | Hash zinciri, append-only, immutable export | GÜV-06 |
| D-08 Canlı Bağlantı | Cloudflare Tunnel + Access + mTLS PDP, staging doğrulama | GÜV-08 |

---

**Durum:** `DESIGN_READY_FOR_REVIEW` — insan incelemesine hazır. Kod yazılmadı, altyapı değiştirilmedi.
