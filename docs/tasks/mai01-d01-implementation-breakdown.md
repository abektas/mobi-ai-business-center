# MAI-01 D-01 — Uygulama Parçalama Planı (Implementation Breakdown)

**Kaynak tasarım:** `docs/architecture/mai01-trusted-server-and-data-architecture.md` (revizyon: `READY_FOR_INDEPENDENT_REVIEW` — R2-1…R2-6 + R3-1…R3-6 + R4-1…R4-6 + R5-1…R5-6 + R6-1…R6-6 + R7-1…R7-6 + R8-1…R8-6 + R9-1…R9-8 + R10-1…R10-8 + R11-1…R11-4 + R12-1…R12-4)
**Revizyon görevi:** `docs/tasks/mai01-d01-r12-final-blocker-closure-task.md` (R12-1…R12-4)
**Bağımlılık zinciri:** D-01 → D-02 → D-03 → D-04 → D-05 → D-06 → D-07 → D-08
**Kural:** Her görev bağımsız, test edilebilir, geri alınabilir. `main`'e merge YOK. Sadece `feature/mai01-d01-r12-final-blocker-closure` branch'inde dokümantasyon.

---

## Genel Bakış (R12 Revizyonda Güncellenmiş)

| Görev | Bağımlılık | Tahmini Çaba | Öncelik | R12 Revizyon Etkisi |
|---|---|---|---|---|
| D-01.1 Proje iskeleti, config, CI/CD | — | 3 gün | P0 | Mock guard, PROPOSAL referansları, **R12-3 rollback PROHIBITED temizleme, migration DOWN çalıştırılması YASAK (PROHIBITED)** |
| D-01.2 Tenant DB şeması + migrasyon iskeleti | D-01.1 | 3 gün | P0 | **R12-2: tenant_id kolonu zorunlu, tenant_identity CHECK constraint, FK tam; tenant başına ayrı DB (RLS yok); tenant-local outbound kanal; merkezi doğrudan DB erişimi yok** |
| D-01.3 Kimlik/oturum API (OIDC + HttpOnly cookie) | D-01.1 | 4 gün | P0 | Revocation version check, MFA koşulları (E5) |
| D-01.4 API Gateway + Middleware | D-01.1, D-01.3 | 4 gün | P0 | Tenant-context (tenant-local outbound kanal), CSRF, idempotency (E2), revocation check (E5) |
| D-01.5 PDP Konnektörü (EdDSA JWS, fail-closed) | D-01.1, D-01.4 | 5 gün | P0 | **R12-1: EdDSA tek algoritma, JWS header 3/payload 17, payload_hash kanonik JSON (RFC 8785/JCS somut örnek düzeltildi: 1e10→10000000000), policy_version, key rotation/JWKS, clock skew, negatif test matrisi** |
| D-01.6 Görev/Onay/Event API (tenant DB, idempotency) | D-01.2, D-01.4, D-01.5 | 6 gün | P0 | **E1: agent_keys (public key only, R12-4), E2: idempotency (request_hash), E3: onay akışı (decision_hash, PDP nihai karar, SERIALIZABLE)** |
| D-01.7 Danışman Durdurma API (human_authority + MFA + PDP R09) | D-01.5, D-01.6 | 3 gün | P0 | **R12-2, R12-4: human_authority tablo, MFA, PDP R09 release, break_glass, owner/agent/servis hesabı reddi** |
| D-01.8 Audit Log + Seq/Hash/Event_Hash + Bağımsız İmzalı Export | D-01.2, D-01.6 | 4 gün | P1 | **R12-4: seq monotonik + head atomik (event_hash), pg_advisory_xact_lock ZORUNLU, tenant_audit_signing_key, harci export; private key Vault-only** |
| D-01.9 Secret Yönetimi (Vault, rotasyon, tenant ayrımı) | D-01.1 | 2 gün | P1 | tenant_audit_signing_key, agent_keys, PDP keys tenant ayrımı, **R12-4 private key Vault-only** |
| D-01.10 Gözlemlenebilirlik (metrics, logging, tracing) | D-01.1 | 2 gün | P1 | DEGRADED_MODE metric, advisor_stop_active, audit_chain_broken, seq gap alert |
| D-01.11 Güvenlik Sertleştirme (CSP, HSTS, CORS, headers) | D-01.4 | 1 gün | P1 | Mock guard production fail, PROPOSAL referans kuralı |
| D-01.12 Test Stratejisi ve Negatif Test Paketi | Tümü | 4 gün | P0 | **R12-1…R12-4 negatif test matrisleri entegre; R12-1 JCS somut örnek (1e10→10000000000), R12-2 tenant DB/CHECK constraint, R12-3 rollback PROHIBITED, R12-4 audit kilidi PROHIBITED** |
| D-01.13 Dağıtım Otomasyonu (docker-compose, kurulum) | Tümü | 3 gün | P1 | Production mock guard, tenant-local DB provisioning, PROPOSAL referansları |

Toplam: ~42 gün (tek kişi), paralelleştirilebilir kısımlar ile ~28 güne indirgenebilir.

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
- **Mock guard:** `NODE_ENV=production` && (`MOCK_PDP` || `SIMULATION_MODE` || `VAULT_DEV_MODE`) → build FAIL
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

## D-01.2 — Tenant DB Şeması + Migrasyon İskeleti (R12-2)

**Kapsam:**
- PostgreSQL 16 + `pgcrypto` + `uuid-ossp` — **her tenant ayrı instance/veritabanı** (R2-1)
- Şema dosyaları: `db/schema/001_init.sql`…`NNN_*.sql` (sıralı, idempotent)
- Migrasyon çalıştırıcı: `node-pg-migrate` veya `kysely-migrate`
- Tablolar: §4.1 tablosu (15 tablo) + **`human_authorities`** + **`agent_keys`** + **`platform_operators`** (merkezi operatörler için) + **`audit_head`** (R2-6)
- **R2-1 — RLS YOK (tek tenant verisi):** Her tenant ayrı PostgreSQL instance/veritabanı çalıştırır; tenant_id kolonu **zorunludur** ve `tenant_identity`'ye FK; RLS gerekmez
- `tenant_id` kolonu **zorunludur** (tenant-local identity, `tenant_identity`'ye FK); cross-tenant query imkansız
- `human_authorities` tablo (R2-3): `human_id`, `tenant_id`, `scope`, `allowed_actions[]`, `valid_from/until`, `mfa_required`, `revoked`, `break_glass:boolean`, `approved_by_owner_auditor`
- `agent_keys` tablo (R2-5): `tenant_id`, `agent_id`, `key_id`, `public_key`, `allowed_event_types[]`, `valid_from/until`, `revoked`, `rotation_metadata`
- `platform_operators` tablo (R4): sadece merkezi operatörler (`role IN ('support','billing','ops')`), müşteri verisi **yok**
- `audit_head` tablo (R2-6): `tenant_id PK`, `seq BIGINT`, `head_hash BYTEA`, `updated_at`, `FOREIGN KEY (tenant_id) REFERENCES tenant_identity(id)`
- `tenant_identity` tablo (R12-2): `id UUID PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000000'::uuid, CHECK (id = '00000000-0000-0000-0000-000000000000'::uuid), created_at TIMESTAMPTZ NOT NULL DEFAULT now()` — uygulama başlatılmadan önce `tenant_identity` tablosu kontrol edilir: 0 veya 1'den fazla satır varsa sistem başlatılmaz (startup FAIL `TENANT_IDENTITY_MISSING`)
- `idempotency_keys` PK = `(tenant_id, key)` + `request_hash` (E2)
- `idempotency_keys` TTL temizleme cron (pg_cron veya uygulama tarafı), soft delete + append-only audit trail

**Kabul Kriterleri:**
- Her tenant ayrı PostgreSQL instance/veritabanı çalışıyor (RLS yok)
- Tenant DB credential'ı tenant-local Vault'ta; merkezi DB'de veya merkezi Vault'ta **yok**
- Kontrol düzlemi tenant DB'sine **doğrudan bağlanamaz**; tenant-local servis outbound kanal ile haberleşir
- Bağlantı havuzu (pool) tenant başına ayrı; cross-tenant connection reuse **yok**
- Background job tenant ID zorunlu argüman; yanlış tenant DB'sine bağlanma imkansız
- Admin/support erişimi: tenant-specific DB credential + MFA + audit; tenant enumeration engellenir (404)
- **Karar 1 (Restricted veri / bulut model):** `restricted` sınıfındaki sözleşme, fiyat, müşteri kaydı, e-posta, şirket hafızası, prompt ve çıktılar müşteri ortamından çıkmaz. Yalnızca müşteri ortamında çalışan yerel model kullanılabilir. Bulut modele aktarım varsayılan olarak yasaktır; istisna ancak ayrı, açık insan kararı ve veri sınıflandırma/politika revizyonuyla mümkündür.

**Negatif Testler (R12-2):**
```sql
-- Tenant A DB'sine bağlan (tenant-A credentials)
\c postgresql://tenant_a_user:***@tenant-a-db:5432/tenant_a

-- 1. Tenant B verisine SELECT → BAĞLANTI HATASI / tablo yok
SELECT * FROM tasks; -- sadece tenant A verisi döner

-- 2. Tenant B DB'sine bağlanmayı dene → credential mismatch / TLS cert mismatch
\c postgresql://tenant_b_user:***@tenant-b-db:5432/tenant_b

-- 3. Cross-tenant connection pool reuse denenir → pool tenant-specific → imkansız
-- 4. Background job tenant_id'siz çalıştırılır → RED (startup validation)
-- 5. Merkezi DB'de SELECT * FROM tasks → tablo yok / 0 satır
-- 6. tenant_identity tablosunda CHECK constraint ihlali (farklı UUID) → ERROR: check constraint violation
-- 7. tenant_id FK'si olmayan tablo oluşturma deneniyor → CI/CD şema testi FAIL
```

**Geri Dönüş:** Migration `DOWN` güvenlik kontrollerini geri almaz ve güvenlik yapısını bozabilir — `DOWN` çalıştırılması **YASAK** (`PROHIBITED`). Yedekten `restore.sh` ile geri yükleme. `DROP TABLE` / `DROP SCHEMA` üretim rollback yöntemi **DEĞİLDİR** (YASAK ÖRNEK).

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
  7. **`tenant-context`**: Tenant bağlamı JWT `tenant_id` claim'inden doğrudan çözümlenir; `SET LOCAL app.current_tenant` veya `current_setting('app.current_tenant')` **kullanılmaz** (tenant-per-DB modelinde gerekmez, güven sınırı değildir). Merkezi kontrol düzlemi tenant DB'sine doğrudan bağlanmaz.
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

**Geri Dönüş:** Middleware zinciri **kaldırılamaz (NO ROLLBACK — FAIL-CLOSED)**. `MOCK_GUARD` config bayrağı production'da bypass edilemez; `NODE_ENV=production MOCK_PDP=true` → startup FAIL.

---

## D-01.5 — PDP Konnektörü (EdDSA JWS, fail-closed) (R12-1)

**Kapsam:**
- `PdpClient` sınıfı:
  - `decide(request: PdpDecisionRequest): Promise<PdpDecisionResponse>`
  - mTLS: `cert/key/ca` Vault'tan okunur, `agent` TLS config
  - **R11-1 — İstek imzalama (EdDSA, tam bağlam):**
    `signature = JWS(header={alg:EdDSA,kid:api-key-2026-12}, payload={iss,aud,jti,request_id,tenant_id,actor_id,actor_type,agent_id,agent_manifest_hash,action,resource,requested_at,policy_version,payload_hash}, API_SIGNING_KEY)`
    - `payload_hash = sha256(canonical_json(body))` hex (**RFC 8785/JCS**; somut örnekler: `null` kalır, NFC/NFD farklı kalır, bilimsel gösterim izinlidir)
  - **R11-1 — Yanıt doğrulama (EdDSA, tam bağlam):**
    - `JWS.verify(response.signature, PDP_PUBLIC_KEY)` (JWKS ile `kid` çözümü)
    - **Algoritma sabitleme:** sadece `EdDSA` (Ed25519); `none`/`HS256`/`RS256`/`ES256` → RED
    - **JWS Header:** `alg: "EdDSA"`, `kid` (zorunlu), `typ: "JWT"` — allowlist sabit
    - **Issuer/Audience:** `iss == "mobi-platform-pdp"` ∧ `aud == "business-center-api"`
    - **Alan eşitliği:** Yanıttaki `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource` **birebir** istekle eşleşmeli
    - **Payload hash doğrulama:** Yanıtın `payload_hash` istek gövdesinin kanonik JSON hash'i ile birebir eşleşmeli
    - **Policy version doğrulama:** `policy_version` zorunlu; istekle birebir eşleşmeli
    - **Süre toleransı:** `decided_at` ±5 dk (clock skew); `expires_at` > now()
    - **İptal/rotasyon:** `kid` revoke edilmiş (JWKS'ten kaldırılmış) → fail-closed DENY
    - **Replay/idempotency:** `jti` `idempotency_keys` tablosunda kontrol edilir; tekrar → DENY
    - **Clock skew:** ±5 dk; `decided_at` gelecekte veya 5 dk+ önce → DENY
  - **Fail-closed:** Doğrulama hatası / timeout / network error / mTLS handshake hatası → `{ decision: 'deny', reason_code: 'pdp_unavailable', audit_reference: uuid }` + audit `pdp_invalid_signature` + `pdp_decision_rejected`
  - **Key rotation:** `kid` ile `PDP_PUBLIC_KEY_SET` (JWKS) çözülür; rotasyon penceresinde iki anahtar geçerli (eski + yeni, max 24h geçiş)
  - **Circuit breaker:** 5 ardışık hata → 30 sn open → half-open
- PDP endpoint: `https://pdp.tenant.internal/v1/policy/decide` (iç ağ, mTLS)
- Mock PDP: CI/testlerde `mobi_platform` policy engine mock'u (16 kural subset)
- **R6-4 — Mock guard:** Production config (`NODE_ENV=production`) && `MOCK_PDP=true` → startup FAIL `MOCK_GUARD_VIOLATION`

**Kabul Kriterleri:**
- Geçerli imzalı yanıt → doğrulama PASS, karar işlenir
- Bozuk imza → fail-closed DENY, audit `pdp_invalid_signature`
- `request_id` uyuşmazlığı → fail-closed DENY
- `tenant_id` uyuşmazlığı → fail-closed DENY
- `actor_id`/`actor_type` uyuşmazlığı → fail-closed DENY
- `agent_manifest_hash` uyuşmazlığı → fail-closed DENY
- `action`/`resource` uyuşmazlığı → fail-closed DENY
- `payload_hash` uyuşmazlığı → fail-closed DENY
- `policy_version` uyuşmazlığı / eksik → fail-closed DENY
- `decided_at` 6 dk önce → fail-closed DENY
- `expires_at` geçmiş → fail-closed DENY
- `key_id` revoke edilmiş → fail-closed DENY
- `jti` tekrar (replay) → fail-closed DENY
- İmza `none` algoritması → fail-closed DENY
- İmza `HS256`/`RS256`/`ES256` algoritması → fail-closed DENY
- `iss`/`aud` uyuşmazlığı → fail-closed DENY
- `decided_at` ±5 dk dışında (clock skew) → fail-closed DENY
- `expires_at` ≤ now() → fail-closed DENY
- PDP 5 sn timeout → fail-closed DENY, circuit breaker tetiklenir
- mTLS handshake başarısız → fail-closed DENY
- **R11-1:** `NODE_ENV=production MOCK_PDP=true` → startup FAIL `MOCK_GUARD_VIOLATION`
- **R11-1:** JCS somut örnek testleri (null, NFC/NFD, bilimsel gösterim) → PASS

**Negatif Testler (R11-1 matrisi entegre):**
- Sahte ALLOW yanıtı (imzasız) → RED
- Yanıt `decision: 'allow'` ama `signature` farklı key ile → RED
- `request_id` yeniden kullanımı → RED (idempotency)
- PDP yanıtı `decided_at` gelecekte → RED
- `issuer`/`audience` uyuşmazlığı → RED
- `algorithm` `HS256`/`RS256`/`ES256`/`none` → RED
- `key_id` revoke edilmiş → RED
- `expires_at` geçmiş → RED
- `iss`/`aud` uyuşmazlığı → RED
- `algorithm` `HS256`/`RS256`/`ES256`/`none` → RED
- `decided_at` ±5 dk dışında (clock skew) → RED
- `expires_at` ≤ now() → RED
- **R11-1:** `policy_version` eksik / uyuşmazlık → RED
- **R11-1:** `payload_hash` eksik / uyuşmazlık → RED
- **R11-1:** JCS test — `null` stringe dönüştürülüyorsa → FAIL
- **R11-1:** JCS test — NFC/NFD normalizasyonu yapılıyorsa → FAIL
- **R11-1:** JCS test — bilimsel gösterim reddediliyorsa → FAIL

**Geri Dönüş:** `PdpClient` interface'i; PDP mock/config geçişi production'da **yasak**. `MOCK_PDP` / `SIMULATION_MODE` / `VAULT_DEV_MODE` production ortamında **hiçbir koşulda etkinleştirilemez**; `NODE_ENV=production` bu değişkenler varsa startup FAIL. Gerçek PDP erişilemezse sistem DEGRADED_MODE (503) kalır, mock'a geçiş yok.
- **Karar 3 (PDP sürüm stratejisi):** Her tenant için PDP sürümü sabitlenir (pinned); sürüm değişikliği yalnızca açık insan onayıyla yapılabilir. PDP sürümü ve politika sürümü imzalı manifest ile birlikte dağıtılır; API istemcisi manifesti doğrular. PDP sürümü uyuşmazlığı, imza/manifest doğrulama hatası veya desteklenmeyen sürümde işlem **fail-closed DENY** edilir. Sürüm yükseltmesi kontrollü ve denetlenebilir olur; her yükseltme audit kaydına alınır. Rotasyon penceresi ve sürüm geçmişi saklama süresi operasyonel parametre olarak bırakılır (D-04/operasyon aşamasında netleştirilir).

---

## D-01.6 — Görev/Onay/Event API (Tenant DB İzolasyon, Idempotency, E1, E2, E3)

**Kapsam:**
- `POST /api/tasks`:
  - Girdi: `CreateTaskRequest` (Zod: title, description, priority, action, resource, depends_on[])
  - PDP çağrısı: `action`, `resource` + `request_id` + **R2 tam bağlam** (actor, agent manifest, payload_hash, jti)
  - PDP `allow` → `tasks` INSERT (tenant DB izolasyonu), `task_transitions` INSERT, `pdp_decisions` INSERT (imza ile)
  - PDP `human_approval` → `tasks` `approval_status='pending'`, `approval_requests` INSERT, `pdp_decisions` INSERT
  - PDP `deny/security_review` → `tasks` `status='failed'`, `pdp_decisions` INSERT
- `GET /api/tasks/:id`: Tenant DB izolasyonu ile filtreler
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
- Tenant A tokenıyla Tenant B task oluşturulamaz (tenant DB izolasyonu)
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

**Geri Dönüş:** Her endpoint ayrı route dosyası; PDP entegrasyonu `PdpClient` üzerinden; testlerde mock PDP. `agent_keys` / `human_authorities` tabloları migration `DOWN` ile **kaldırılamaz (NO ROLLBACK — FAIL-CLOSED)**; migration `DOWN` çalıştırılması **YASAK** (`PROHIBITED`), güvenlik tabloları ve kontrolleri korunur.

---

## D-01.7 — Danışman Durdurma API (human_authority + MFA + PDP R09) (R12-2, R12-4)

**Kapsam:**
- `POST /api/advisor-stop/apply`:
  - Sadece `actor_type='agent'` + `capabilities.advisor_stop_apply=true` (manifest)
  - Girdi: `task_id`, `rule_id`, `evidence` (JSON)
  - PDP `advisor_stop_apply` çağrısı (R09) → `allow` ise `advisor_stop` INSERT `active=true` + `applied_by` (danışman agent_id) + `evidence` + `applied_at` + `pdp_reference` (R09 karar referansı)
  - `advisor_stop_audit` INSERT (`action='apply'`, `actor=danışman`, `evidence`, `pdp_reference`)
- `GET /api/advisor-stop/status`: `advisor_stop` aktif mi?
- **R12-2, R12-4 — `POST /api/advisor-stop/release`:**
  - **Yalnızca `human_authority` kaydı** (tablo `human_authorities`): `human_id` (JWT `sub`), `tenant_id`, `scope` (`advisor_stop.release`), `allowed_actions[]`, `valid_from`, `valid_until`, `mfa_required: true`, `revoked: false`, `break_glass:boolean`, `approved_by_owner_auditor`
    - `owner` rolü bile bu tablodan geçmeden stop kaldıramaz
    - `Yönetici` (agent), servis hesabı, platform operatörü — hiçbiri tek başına kaldıramaz
  - İstek body: `stop_id`, `authority_id`, `mfa_challenge_response`
  - `human_authorities` kontrol: `authority_id` geçerli? `revoked=false`? `valid_until > now`? `scope` kapsıyor mu (`advisor_stop.release`)? `mfa_required` → MFA doğrulama?
  - PDP `advisor_stop_release` çağrısı: `stop_id`, `human_authority_id`, `mfa_verified` → R09 insan onayı doğrular
  - PDP `allow` → `advisor_stop.active=false`, `advisor_stop_audit` INSERT (`action='release'`, `human_authority_id`, `approval_reference`)
  - **Owner/agent/servis hesabı/owner etiketi tek başına KALDIARAMAZ** — `human_authority` yoksa 403 `NOT_AUTHORIZED`
  - İnsan onayı belirli stop olayına bağlanır (`stop_id`); kapsam genişletilemez, tekrar kullanılamaz (`approval_reference` nonce), süre sınırlı (`valid_until`)
  - **Break-glass:** `break_glass_authority` kaydı varsa (sadece `advisor_stop.release`, 4h TTL, `owner`+`auditor` onaylı, audit trail) → yeni istisna icat edilmez. **Karar 2 (Break-glass):** Kullanımı şu kısıtlamalara tabidir: **yalnızca önceden yetkilendirilmiş insan tarafından**, **MFA**, **açık gerekçe**, **dar kapsam**, **kısa süre**, **tek kullanımlık / tekrar kullanılamaz yetki** ve **değiştirilemez audit kaydı** ile. Yönetici veya ajan tek başına break-glass yetkisi veremez. Break-glass kaydı PDP R09 doğrulamasından geçmelidir.
  - Kararsızlık/doğrulama hatasında stop **DEVAM EDER**: `human_authority` yoksa, MFA başarısızsa, PDP `deny` → `active=true` kalır
- Her mutasyon (`POST /api/tasks`, `POST /api/tasks/:id/cancel`, `POST /api/approvals/:id/vote`) middleware'de:
  - `advisor_stop.active=true` için tenant → 403 `ADVISOR_STOP_ACTIVE` + PDP `deny` (R09)

**Kabul Kriterleri:**
- Danışman (agent) `apply` → PDP R09 `allow` → `active=true`, audit var
- Yönetici (agent) `apply` → 403 `NOT_AUTHORIZED` (manifest capability yok)
- `active=true` iken `POST /api/tasks` → 403 `ADVISOR_STOP_ACTIVE`
- **R12-2, R12-4:** Owner (JWT) `release` dener, `human_authority` yok → 403 `NOT_AUTHORIZED`
- **R12-2, R12-4:** Agent (yönetici) `release` dener → 403 `NOT_AUTHORIZED` (manifest capability yok)
- **R12-2, R12-4:** Servis hesabı / platform operatörü `release` dener → 403 `NOT_AUTHORIZED`
- **R12-2, R12-4:** Geçerli `human_authority` ama MFA başarısız → 401 `MFA_REQUIRED` → stop `active=true` kalır
- **R12-2, R12-4:** `human_authority` `valid_until` geçmiş → 403 `AUTHORITY_EXPIRED`
- **R12-2, R12-4:** `human_authority` `scope` `advisor_stop.release` içermiyor → 403 `SCOPE_MISMATCH`
- **R12-2, R12-4:** PDP R09 `deny` (kanıt yetersiz / insan yetkisi geçersiz) → 403 `PDP_DENY` → stop kalır
- **R12-2, R12-4:** Aynı `approval_reference` ikinci kullanım → 409 `REPLAY_DENIED`
- **R12-2, R12-4:** Break-glass 4h TTL geçmiş → 403 `BREAK_GLASS_EXPIRED`
- **R12-2, R12-4:** `human_authority` `revoked=true` → 403 `AUTHORITY_REVOKED`
- Operator/Manager `release` → 403 `NOT_AUTHORIZED` (rol yetkisiz)

**Negatif Testler (R12-2, R12-4 matrisi entegre):**
| # | Senaryo | Beklenen |
|---|---|---|
| 1 | Owner JWT `release`, `human_authority` yok | 403 `NOT_AUTHORIZED` |
| 2 | Agent (yönetici) `release` | 403 `NOT_AUTHORIZED` |
| 3 | Servis hesabı / platform operatörü `release` | 403 `NOT_AUTHORIZED` |
| 4 | Geçerli `human_authority` ama MFA başarısız | 401 `MFA_REQUIRED` → stop kalır |
| 5 | `human_authority` `valid_until` geçmiş | 403 `AUTHORITY_EXPIRED` |
| 6 | `human_authority` `scope` `advisor_stop.release` içermiyor | 403 `SCOPE_MISMATCH` |
| 6 | PDP R09 `deny` (kanıt yetersiz / insan yetkisi geçersiz) | 403 `PDP_DENY` → stop kalır |
| 7 | Aynı `approval_reference` replay | 409 `REPLAY_DENIED` |
| 8 | Break-glass 4h TTL geçmiş | 403 `BREAK_GLASS_EXPIRED` |
| 9 | `human_authority` `revoked=true` | 403 `AUTHORITY_REVOKED` |

**Geri Dönüş:** Sadece 2 endpoint + middleware kontrolü; `human_authorities` / `break_glass_authority` tabloları migration `DOWN` ile **kaldırılamaz (NO ROLLBACK — FAIL-CLOSED)**. PDP R09 mock ile test (CI/staging sadece; production'da mock guard fail).
- **Karar 4 (human_authorities / MFA):** Servis hesabı, ajan (Yönetici dahil) veya platform operatörü kendi kendine insan yetkisi üretemez. `human_authority` kaydı yalnızca önceden yetkilendirilmiş insan tarafından oluşturulabilir, MFA doğrulaması gerektirir ve PDP R09 ile onaylanmalıdır.

---

## D-01.8 — Audit Log + Seq/Hash/Event_Hash + Bağımsız İmzalı Export (R12-4)

**Kapsam:**
- `audit_log` tablosu (§4.1, §6.2): `seq` + `prev_hash` trigger (`BEFORE INSERT`)
- Trigger fonksiyonu: `prev_hash = sha256(coalesce((SELECT prev_hash FROM audit_log WHERE tenant_id = NEW.tenant_id ORDER BY seq DESC LIMIT 1), '\\x00') || NEW_without_hash)`
- `audit_head` tablo (R2-6): `tenant_id PK`, `seq BIGINT`, `head_hash BYTEA`, `updated_at`, `FOREIGN KEY (tenant_id) REFERENCES tenant_identity(id)`
- **R11-4 — Monotonik sıra ve head güncellemesi (atomik):**
  - `INSERT INTO audit_log ...` + `UPDATE audit_head SET seq = seq + 1, head_hash = NEW.event_hash, updated_at = now() WHERE tenant_id = NEW.tenant_id` **tek transaction** içinde
  - Transaction başarısız olursa (constraint violation, deadlock, retry) → `seq` artmaz, `head_hash` değişmez; client retry eder
  - **Eşzamanlı yazıcılar: `pg_advisory_xact_lock(hashtext(NEW.tenant_id::text))` ile tenant başına seri hale getirme ZORUNLUDUR.** Kilitsiz alternatif (row lock / trigger) **yoktur**; advisory lock tek kabul edilen mekanizmadır.
  - Başarısız transaction, retry, duplicate event: `seq` atlamaz, duplicate `correlation_id` (unique index) reddedilir
- **R11-4 — Hash chain tek başına WORM/immutability DEĞİL:**
  - Uygulama runtime rolü `INSERT` yapabilir; geçmiş kayıtları değiştirme/silme yetkisi **yok** (`REVOKE UPDATE, DELETE ON audit_log FROM app_runtime`)
  - Ancak root/DBA/postgres superuser yine de değiştirebilir → hash chain tek başına WORM **değildir**
- **R11-4 — Harci imzalı checkpoint/export (tenant_audit_signing_key ile):**
  - Günlük `GET /api/audit/export` → imzalı JSONL (Ed25519, **tenant'a ait bağımsız anahtarla**); `Content-Disposition: attachment; filename="audit-<tenant>-<from>-<to>.jsonl.sig"`
  - Bağımsız doğrulama için `verify_audit_export(file, tenant_audit_public_key)` araç sağlanır
  - **Anahtar sahipliği/rotasyon/tenant ayrımı/merkezi ele geçirilme:** İmzalama anahtarı tenant başına ayrı (Vault `tenant/{id}/tenant_audit_signing_key`); rotasyon 90 gün; merkezi sistem ele geçirilse (kontrol düzlemi anahtarı çalınır) bile tenant audit export'ları **tenant_audit_signing_key** ile bağımsız doğrulanabilir
- **Reddedilen işlemler/guvenlik hataları (E4):** PDP `deny`, 403, 401, imza hatası, replay denemesi, tenant izolasyon bypass denemesi → `audit_log` INSERT (`decision='deny'`, `rule_id='TENANT_ISOLATION_BYPASS_ATTEMPT'` vb.)
- `audit_log` `UPDATE`/`DELETE` revoke (sadece `INSERT` izinli `app_runtime` rolü için)

**Kabul Kriterleri:**
- 1000 kayıt ekleyip `verify_audit_chain()` → `true`
- Eşzamanlı 100 INSERT (farklı tenant) → `seq` 1'er artar, `prev_hash` tutarlı
- Ortadaki bir kayıt `UPDATE` deneniyor → `ERROR: permission denied`
- Export JSONL imzası doğrulanıyor (tenant audit public key ile); `verify_audit_export` PASS
- Export sadece `owner`/`admin`/`auditor` rolü için çalışıyor (403 diğerleri)
- **R11-4:** Merkezi sistem ele geçirilse (kontrol düzlemi anahtarı çalınır) → tenant audit export'ları tenant audit signing key ile bağımsız doğrulanabilir (PASS)
- **R11-4:** Reddedilen işlemler (PDP deny, 403, 401, imza hatası, replay, tenant izolasyon bypass) → `audit_log` `decision='deny'`, `rule_id` set edilmiş
- `prev_hash` ilk kayıt için `00...00` (32 byte)

**Negatif Testler:**
- `DELETE FROM audit_log` → `ERROR: permission denied`
- `UPDATE audit_log SET decision='allow'` → `ERROR`
- Export imzası bozulmuş dosya → doğrulama FAIL
- **R11-4:** Eşzamanlı 100 INSERT aynı tenant → `seq` 1'er artar, `prev_hash` tutarlı
- **R11-4:** Transaction FAIL → `seq` atlamaz, `head_hash` değişmez
- **R11-4:** `UPDATE audit_log` → 403
- **R11-4:** Export tenant audit public key ile PASS; merkezi key çalınır → tenant export yine PASS
- **R11-4:** PDP deny / 403 / replay / tenant izolasyon bypass → `audit_log` `decision='deny'`, `rule_id` dolu
- `prev_hash` ilk kayıt için `00...00` (32 byte)

**Geri Dönüş:** Trigger + fonksiyon SQL dosyası; uygulama kodu sadece `INSERT` yapar. `pg_advisory_xact_lock` **kaldırılamaz** (zincir bütünlüğü için zorunlu). Tenant anahtarları Vault'ta ayrı path'te.

---

## D-01.9 — Secret Yönetimi (Vault, rotasyon, tenant ayrımı, R12-4)

**Kapsam:**
- HashiCorp Vault (tenant VPS'inde, dev mode değil, production config)
- Secret yolları: `secret/data/business-center/<tenant_id>/<secret_name>`
- Uygulama başlangıcında Vault'tan okur, bellekte tutar (restart gerektirir rotasyon)
- Rotasyon API: `POST /admin/secrets/rotate` (sadece `owner` + MFA)
  - Yeni anahtar üretir, Vault'a yazar, eski anahtarı `destroy` etmez (geçiş için)
  - JWT imzalama anahtarı rotasyonu: yeni RS256 key pair, cookie'ler yeni key ile imzalanır, eskisi 24h geçerli kalır (`rev_version` artırılır)
- **R11-4 — Private key merkezi saklama YOK:** PDP keys, agent_keys (public key only), tenant_audit_signing_key, JWT keys — her tenant `tenant/{id}/` path'inde ayrı
  - **Private key Vault-only:** `agent_keys.private_key`, PDP signing key — **yalnız Vault'ta** (`secret/data/agent/{tenant_id}/{agent_id}/private_key`, `secret/data/pdp/{tenant_id}/signing_key`); **hiçbir merkezi/tenant DB tablosunda** plaintext veya şifreli uygulama kolonu olarak saklanmaz
- `gitleaks` / `trufflehog` CI gate
- `.env` dosyası YOK; tüm config Vault'tan veya environment variable (Vault agent injector ile)
- **R2-4 — Mock guard:** Production'da dev mode Vault kullanılamaz; `VAULT_DEV_MODE=true` + `NODE_ENV=production` → startup FAIL `VAULT_DEV_MODE_VIOLATION`

**Kabul Kriterleri:**
- Uygulama Vault'tan secret okuyarak başlıyor (token env var ile)
- Rotasyon API çalışıyor, yeni anahtar Vault'ta, eski anahtar erişilebilir
- JWT rotasyon sonrası eski cookie 24h geçerli, yenisi yeni key ile (`rev_version` artırılır)
- `gitleaks` CI'da secret içeren commit reddediliyor
- Vault unseal key'leri Mobi AI personeline **verilmez** (müşteri tutar)
- **R11-4:** `agent_keys` tablosunda `private_key` kolonu YOK (grep kontrolü); private key Vault path'inde (`secret/data/agent/{tenant_id}/{agent_id}/private_key`)
- **R11-4:** PDP imzalama anahtarı Vault'ta (`secret/data/pdp/{tenant_id}/signing_key`), DB'de yok
- **R11-3:** `NODE_ENV=production VAULT_DEV_MODE=true` → startup FAIL `VAULT_DEV_MODE_VIOLATION`

**Negatif Testler:**
- Vault erişilemezse uygulama başlangıçta FAIL (fail-closed)
- Rotasyon API `owner` dışı rol → 403
- `.env` dosyası repo'ya commit edilmeye çalışılır → `gitleaks` FAIL
- **R11-4:** `private_key` kolonu/tablo alanı DB şemasında YOK (grep kontrolü)
- **R11-3:** `NODE_ENV=production VAULT_DEV_MODE=true` → startup FAIL

**Geri Dönüş:** Vault yokken uygulama başlatılmaz (startup FAIL `VAULT_UNAVAILABLE`); production'da Vault zorunlu. `process.env` fallback **yoktur** (sadece dev ortamında çalıştırılabilir, production'da yasaktır). `VAULT_DEV_MODE` production'da bypass edilemez.
- **Karar 5 (agent_keys):** Rotasyon penceresi ve süresi operasyonel parametre olarak bırakılır; bu görevde kanıtsız sabit saat/gün değeri uydurulmayacaktır. Gerekiyorsa parametre kararı açık bırakılacaktır.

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

## D-01.12 — Test Stratejisi ve Negatif Test Paketi (R12-1…R12-4)

**Kapsam:**
- Birim testler (vitest): her modül, mock PDP/DB/Vault
- Entegrasyon testleri: testcontainers (PostgreSQL, Redis, Vault, Mock PDP)
- E2E testler: Playwright (API seviyesi, cookie/CSRF/idempotency akışları)
- **Negatif test paketi (R11-1…R11-4 kapatma kanıtı):**
  - `audit-negative.ts` güncellenir → gerçek API/DB/PDP'e karşı çalışır
  - **R11-1:** Tenant A DB'sine bağlanıp Tenant B verisine erişim denenir → RED (bağlantı hatası/tablo yok); cross-tenant pool reuse denenir → imkansız; background job tenant_id'siz → RED
  - **R11-1:** Her JWS negatif senaryo: `none`/`HS256`/`RS256`/`ES256`/`none` alg, `tenant_id`/`actor_id`/`agent_manifest_hash`/`action`/`resource`/`payload_hash`/`policy_version` uyuşmazlığı, `expires_at` geçmiş, `kid` revoke, `jti` replay, `iss`/`aud` uyuşmazlığı, clock skew, `expires_at` ≤ now → hepsi DENY
  - **R11-1:** JCS somut örnek testleri: `null` kalır, NFC/NFD farklı kalır, bilimsel gösterim izinlidir → PASS
  - **R12-2:** Owner/agent/servis hesabı `release` dener → 403; `human_authority` MFA başarısız/scope/expired/revoked/break-glass expired → 401/403/409; PDP R09 deny → stop kalır; `tenant_identity` CHECK constraint ihlali (farklı UUID) → ERROR: check constraint violation; tenant_id FK'si olmayan tablo → CI/CD şema testi FAIL
  - **R11-3:** `NODE_ENV=production MOCK_PDP=true` → startup FAIL; migration `DOWN` çalıştırılması **YASAK** (`PROHIBITED`); güvenlik tabloları ve kontrolleri korunur; DEGRADED_MODE mutasyon 503; `DROP SCHEMA CASCADE`/`audit lock kaldırma`/`docker-compose down -v` rollback'ta grep ile YOK; **PROHIBITED** adımlar rollback'ta yer almaz
  - **R11-4:** `private_key` kolonu/tablo alanı DB şemasında YOK (grep); private key Vault path'inde; PDP signing key Vault'ta; grep kontrolü PASS
  - **R11-4:** Eşzamanlı 100 INSERT aynı tenant → `seq` 1'er artar; transaction FAIL → `seq` atlamaz; `UPDATE audit_log` → 403; export tenant audit public key ile PASS; merkezi key çalınır → tenant export yine PASS; duplicate `correlation_id` → 409
- Contract testler: PDP request/response şeması (Zod → OpenAPI → PDP mock ile doğrulama)
- CI pipeline: `lint → typecheck → unit → integration → e2e → negative → contract`
- Coverage gate: `lines > 80%`, `branches > 70%` (negatif testler hariç)

**Kabul Kriterleri:**
- Tüm testler CI'da yeşil
- Negatif test paketi R7-1…R7-6 matrisleri 100% PASS (gerçek backend'e karşı)
- Coverage gate geçiyor
- Contract test PDP mock ile uyumlu

**Geri Dönüş:** Negatif test paketi `docs/tasks/audit-negative.ts` tabanlı; R7-1…R7-6 uygulandıkça genişletilecek.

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
- **Karar 7 (Merkezî-tenant iletişimi):** Tenant ortamından başlatılan outbound mTLS tabanlı, tenant kimliğine bağlı, dar kapsamlı ve denetlenebilir komut/yanıt kanalı. Merkezî kontrol düzlemi tenant DB'ye doğrudan bağlanmaz, tenant DB credential'ı edinmez ve keyfî uzaktan komut çalıştıramaz.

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

## Geri Dönüş Planı (Her Görev İçin) — R12-3: GÜVENLİ SADECE

| Görev | Güvenli Geri Dönüş |
|---|---|
| D-01.1 | `git checkout main` + `docker-compose down` (volume koruyarak) |
| D-01.2 | `pg_dump` + `restore.sh` (yalnız yedekten geri yükleme; migrasyon `DOWN` **YASAK**) |
| D-01.3 | Cookie isimleri değiştir, eski cookie `Max-Age=0` ile sil |
| D-01.4 | **NO ROLLBACK — FAIL-CLOSED** (middleware devre dışı bırakma güvenlik zayıflatır) |
| D-01.5 | **NO ROLLBACK — FAIL-CLOSED** (PDP mock fallback güvenlik zayıflatır) |
| D-01.6 | **NO ROLLBACK — FAIL-CLOSED** (endpoint kapatma güvenlik zayıflatır) |
| D-01.7 | **NO ROLLBACK — FAIL-CLOSED** (advisor_stop bypass güvenlik zayıflatır) |
| D-01.8 | **NO ROLLBACK — FAIL-CLOSED** (audit trigger/REVOKE kaldırma zincir bütünlüğünü bozar) |
| D-01.9 | **NO ROLLBACK — FAIL-CLOSED** (Vault dev mode / env fallback güvenlik zayıflatır) |
| D-01.10 | Metrics endpoint'ini kapat |
| D-01.11 | **NO ROLLBACK — FAIL-CLOSED** (CSP zayıflatma güvenlik zayıflatır) |
| D-01.12 | **NO ROLLBACK — FAIL-CLOSED** (test atlama güvenlik zayıflatır) |
| D-01.13 | `docker-compose down` (volume koruyarak) |

> **Kural:** Güvenlik kontrollerini (PDP, middleware, Danışman stop, audit, REVOKE, Vault, CSP, test) devre dışı bırakan geri dönüş **yoktur**. Güvenli sürüme dönülemezse sistem **kapalı/işlem reddeden** modda kalır (`/ready` 503). Veri/volume silme **asla** geri dönüş yöntemi değildir.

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

**Durum:** `DESIGN_READY_FOR_REVIEW` — R12-1…R12-4 uygulandı. Kod yazılmadı, altyapı değiştirilmedi.
