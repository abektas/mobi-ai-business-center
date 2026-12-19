# MAI-01 D-01 — Uygulama Parçalama Planı (Implementation Breakdown)

**Kaynak tasarım:** `docs/architecture/mai01-trusted-server-and-data-architecture.md`
**Bağımlılık zinciri:** D-01 → D-02 → D-03 → D-04 → D-05 → D-06 → D-07 → D-08
**Kural:** Her görev bağımsız, test edilebilir, geri alınabilir. `main`'e merge YOK. Sadece `feature/mai01-d01-trusted-server-design` branch'inde dokümantasyon.

---

## Genel Bakış

| Görev | Bağımlılık | Tahmini Çaba | Öncelik |
|---|---|---|---|
| D-01.1 Proje iskeleti, config, CI/CD | — | 3 gün | P0 |
| D-01.2 Tenant DB şeması + RLS + migrasyon iskeleti | D-01.1 | 3 gün | P0 |
| D-01.3 Kimlik/oturum API (OIDC + HttpOnly cookie) | D-01.1 | 4 gün | P0 |
| D-01.4 API Gateway + Middleware (auth, tenant, CSRF, rate limit) | D-01.1, D-01.3 | 3 gün | P0 |
| D-01.5 PDP Konnektörü (imzalı istek/yanıt, fail-closed) | D-01.1, D-01.4 | 4 gün | P0 |
| D-01.6 Görev/Onay/Event API (RLS zorunlu, idempotency) | D-01.2, D-01.4, D-01.5 | 5 gün | P0 |
| D-01.7 Danışman Durdurma API (PDP R09 entegrasyonu) | D-01.5, D-01.6 | 2 gün | P0 |
| D-01.8 Audit Log + Hash Zinciri + İmmutable Export | D-01.2, D-01.6 | 3 gün | P1 |
| D-01.9 Secret Yönetimi (Vault entegrasyonu, rotasyon) | D-01.1 | 2 gün | P1 |
| D-01.10 Gözlemlenebilirlik (metrics, logging, tracing) | D-01.1 | 2 gün | P1 |
| D-01.11 Güvenlik Sertleştirme (CSP, HSTS, CORS, headers) | D-01.4 | 1 gün | P1 |
| D-01.12 Test Stratejisi ve Negatif Test Paketi | Tümü | 3 gün | P0 |
| D-01.13 Dağıtım Otomasyonu (docker-compose, kurulum scripti) | Tümü | 3 gün | P1 |

Toplam: ~38 gün (tek kişi), paralelleştirilebilir kısımlar ile ~25 güne indirgenebilir.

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

**Kabul Kriterleri:**
- `npm run lint && npm run typecheck && npm test` lokal geçiyor
- CI pipeline yeşil
- Docker image build ediliyor, `non-root` user çalışıyor
- `distroless` veya `alpine` base, boyut < 200MB

**Negatif Testler:**
- `npm test` içinde `dangerouslySetInnerHTML`, `eval`, `new Function` kalıp taraması (fail etmeli)
- Secret içeren commit push edilmeye çalışıldığında CI fail etmeli

**Risk:** Framework seçimi (Fastify vs Hono) — her ikisi de uygun, Fastify ekosistem genişliği için tercih edilebilir. Geri dönüş: iskeletten framework değiştirmek kolay (sadece adapter katmanı).

---

## D-01.2 — Tenant DB Şeması + RLS + Migrasyon İskeleti

**Kapsam:**
- PostgreSQL 16 + `pgcrypto` + `uuid-ossp`
- Şema dosyaları: `db/schema/001_init.sql`…`NNN_*.sql` (sıralı, idempotent)
- Migrasyon çalıştırıcı: `node-pg-migrate` veya `kysely-migrate`
- Tablolar: §4.1 tablosu (15 tablo)
- Her tablo: `tenant_id UUID NOT NULL REFERENCES tenants(id)`
- RLS politikaları: `ENABLE ROW LEVEL SECURITY` + `USING (tenant_id = current_setting('app.current_tenant')::uuid)` + `WITH CHECK (...)`
- `app.current_tenant` setting middleware'de `SET LOCAL`
- İndeksler: `(tenant_id, created_at)`, `(tenant_id, status)`, FK indeksleri
- `audit_log.prev_hash` trigger fonksiyonu (SHA-256)
- `idempotency_keys` TTL temizleme cron (pg_cron veya uygulama tarafı)

**Kabul Kriterleri:**
- `psql` ile şema uygulanıyor, RLS aktif
- `SET LOCAL app.current_tenant = '...'` ile tenant A tenant B verisini **okuyamaz/yazamaz** (SQL test)
- `INSERT`/`UPDATE`/`DELETE` tenant uyuşmazığında hata veriyor
- `audit_log` `UPDATE`/`DELETE` denemesi `ERROR: permission denied` veriyor
- `prev_hash` zinciri: 100 kayıt ekleyip `SELECT verify_audit_chain()` doğruluyor

**Negatif Testler (SQL seviyesinde):**
```sql
-- Tenant A olarak bağlan
SET LOCAL app.current_tenant = 'tenant-A-uuid';
INSERT INTO tasks (tenant_id, ...) VALUES ('tenant-B-uuid', ...); -- FAIL (WITH CHECK)
SELECT * FROM tasks WHERE tenant_id = 'tenant-B-uuid'; -- 0 satır (USING)
UPDATE audit_log SET decision='allow' WHERE id=1; -- FAIL (REVOKE)
```

**Geri Dönüş:** Migrasyon dosyaları `DOWN` destekli; `DROP POLICY` + `DROP TABLE` ile tek komutta sıfırlanabilir.

---

## D-01.3 — Kimlik/Oturum API (OIDC + HttpOnly Cookie)

**Kapsam:**
- `POST /auth/login`:
  - OIDC Authorization Code + PKCE akışı (redirect URI: `https://api.tenant.example.com/auth/callback`)
  - Yerel hesap yedeği: e-posta + Argon2id hash + TOTP/WebAuthn opsiyonel
  - Başarılı girişte: JWT (RS256, Vault'tan private key) → `HttpOnly; Secure; SameSite=Strict; Path=/` cookie
  - JWT claims: §3.1 (`sub`, `tenant_id`, `roles`, `departments`, `agent_ids`, `session_id`, `exp` 24h, `jti`)
- `POST /auth/logout`: Cookie silme + `sessions` tablosunda `revoked_at` + token blacklist (Redis/DB)
- `POST /auth/refresh`: Access token yenileme (rotation, eski `jti` blacklist)
- `POST /auth/switch-tenant`: `tenant_memberships` kontrolü → yeni JWT + cookie
- `GET /auth/me`: Mevcut oturum bilgisi (tenant, roller, agent_ids)
- Oturum yönetimi: `sessions` tablosu (id, user_id, tenant_id, user_agent, ip, created_at, expires_at, revoked_at)
- CSRF: `SameSite=Strict` + mutasyonlarda `X-CSRF-Token` header (cookie'den türetilen, Double Submit)

**Kabul Kriterleri:**
- OIDC akışı çalışıyor (mock IdP ile test)
- Cookie `HttpOnly` → `document.cookie` erişilemiyor (browser test)
- `SameSite=Strict` → cross-site request cookie gönderilmiyor
- Token süresi dolunca 401, `/auth/refresh` ile yenileniyor
- `switch-tenant` yetkisiz tenant için 403/404
- Aynı anda 5 farklı tarayıcıda giriş → 5 ayrı `session_id`, hepsi geçerli
- Logout → tüm cihazlarda cookie siliniyor, `revoked_at` doluyor

**Negatif Testler:**
- `document.cookie` ile session cookie okunmaya çalışılıyor → boş
- CSRF token olmadan `POST /api/tasks` → 403
- Süresi dolmuş token ile istek → 401 `TOKEN_EXPIRED`
- `switch-tenant` body'de `tenant_id` gönderilip yetkisi yoksa → 404 (tenant listesi sızmaz)
- JWT `sub` değiştirilip imzasız gönderiliyorsa → 401 `INVALID_SIGNATURE`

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
  6. `auth` (JWT doğrulama, `exp`/`jti` blacklist, `sub`/`tenant_id`/`roles` çıkarma)
  7. `tenant-context` (`SET LOCAL app.current_tenant = <jwt.tenant_id>`)
  8. `csrf` (mutasyonlarda `X-CSRF-Token` header doğrulama)
  9. `idempotency` (mutasyonlarda `Idempotency-Key` header zorunlu, `idempotency_keys` kontrol)
  10. `request-validation` (Zod şemaları, `unknown` property reddedilir)
- Hata işleyici: standart `{ error: { code, message } }`, bilgi sızıntısı yok
- 401/403/404 ayrımı: 403 tenant uyuşmazlığında 404 döndür (tenant enumeration önleme)

**Kabul Kriterleri:**
- Tüm middleware sırası doğru, testlerde sıralama doğrulanıyor
- Rate limit aşıldığında 429 + `Retry-After`
- CORS preflight (OPTIONS) çalışıyor, origin kontrol ediliyor
- Güvenlik başlıkları response'ta mevcut (CSP, HSTS, vb.)
- Tenant A tokenıyla Tenant B kaynağı → 404 (403 değil)
- `Idempotency-Key` olmadan `POST` → 400 `IDEMPOTENCY_KEY_REQUIRED`
- Aynı `Idempotency-Key` ile ikinci istek → ilk yanıt aynen (2xx/4xx/5xx)

**Negatif Testler:**
- `X-Request-Id` header enjekte edilip tekrar deneniyor → idempotency engelliyor
- CSP `script-src 'self'` inline script engelliyor
- HSTS header `preload` ile geliyor
- `Referrer-Policy: strict-origin-when-cross-origin` ayarlı

**Geri Dönüş:** Middleware'ler bağımsız modüller; sıralama `app.ts` merkezi dosyasında, tek satırla devre dışı bırakılabilir.

---

## D-01.5 — PDP Konnektörü (İmzalı İstek/Yanıt, Fail-Closed)

**Kapsam:**
- `PdpClient` sınıfı:
  - `decide(request: PdpDecisionRequest): Promise<PdpDecisionResponse>`
  - mTLS: `cert/key/ca` Vault'tan okunur, `agent` TLS config
  - İstek imzalama: `signature = JWS(request_id+agent_id+policy_version, API_SIGNING_KEY)`
  - Yanıt doğrulama: `JWS.verify(response.signature, PDP_PUBLIC_KEY)` + `request_id` eşleşme + `tenant_id` eşleşme + `decided_at` ±5 dk
  - Fail-closed: doğrulama hatası / timeout / network error → `{ decision: 'deny', reason_code: 'pdp_unavailable', audit_reference: uuid }`
  - Replay koruması: `request_id` (UUID v4) + `idempotency_keys` tarafında da tutulur
  - Circuit breaker: 5 ardışık hata → 30 sn open, sonra half-open
- PDP endpoint: `https://pdp.tenant.internal/v1/policy/decide` (iç ağ, mTLS)
- Mock PDP: CI/testlerde `mobi_platform` policy engine mock'u (16 kural subset)

**Kabul Kriterleri:**
- Geçerli imzalı yanıt → doğrulama PASS, karar işlenir
- Bozuk imza → fail-closed DENY, audit `pdp_invalid_signature`
- `request_id` uyuşmazlığı → fail-closed DENY
- `tenant_id` uyuşmazlığı (yanıtta farklı tenant) → fail-closed DENY
- `decided_at` 6 dk önce → fail-closed DENY
- PDP 5 sn timeout → fail-closed DENY, circuit breaker tetiklenir
- mTLS handshake başarısız → fail-closed DENY

**Negatif Testler (D-01.12 test paketinde):**
- Sahte ALLOW yanıtı (imzasız) → RED
- Yanıt `decision: 'allow'` ama `signature` farklı key ile → RED
- `request_id` yeniden kullanımı → RED (idempotency)
- PDP yanıtı `decided_at` gelecekte → RED

**Geri Dönüş:** `PdpClient` interface'i; gerçek PDP yokken mock ile geliştirme devam eder. Mock ↔ Gerçek geçişi config bayrağıyla.

---

## D-01.6 — Görev/Onay/Event API (RLS Zorunlu, Idempotency)

**Kapsam:**
- `POST /api/tasks`:
  - Girdi: `CreateTaskRequest` (Zod: title, description, priority, action, resource, depends_on[])
  - PDP çağrısı: `action`, `resource` + `request_id`
  - PDP `allow` → `tasks` INSERT (RLS), `task_transitions` INSERT, `pdp_decisions` INSERT (imza ile)
  - PDP `human_approval` → `tasks` `approval_status='pending'`, `approval_requests` INSERT, `pdp_decisions` INSERT
  - PDP `deny/security_review` → `tasks` `status='failed'`, `pdp_decisions` INSERT
- `GET /api/tasks/:id`: RLS otomatik filtreler
- `POST /api/tasks/:id/cancel`: PDP `task.cancel` → `allow` ise `status='cancelled'`, transition + audit
- `POST /api/approvals`: `action_id`, `scope`, `max_amount_usd`, `valid_until` → `approval_requests` INSERT
- `POST /api/approvals/:id/vote`:
  - `voter_id` = `jwt.sub` (body'den alınmaz!)
  - `approval_votes` INSERT (PK: `approval_id, voter_id` → duplicate 409)
  - Distinct voter sayısı ≥ `required_approvers` → `approval_requests.decision='approved'`, `decided_at`
  - PDP `approval_decide` çağrısı (onay referansı geçerli mi?)
- `POST /api/events`:
  - `SignedEvent` doğrulama (§5.5): imza + `occurred_at` ±10 dk + `idempotency_keys` yok mu
  - `events` INSERT, `idempotency_keys` INSERT
- Tüm mutasyonlarda: `Idempotency-Key` header zorunlu, `idempotency_keys` tablosunda kontrol

**Kabul Kriterleri:**
- `POST /api/tasks` PDP `allow` → task oluşturuluyor, `pdp_decisions` imzalı kayıt var
- PDP `human_approval` → task `pending`, approval request var, `approval_votes` boş
- İki farklı voter (farklı `sub`) oy verince → `approved`, PDP `approval_decide` çağrılır
- Aynı voter iki kez oylamaz (409)
- `POST /api/events` imzasız → 400 `INVALID_SIGNATURE`
- `occurred_at` 11 dk önce → 400 `TIMESTAMP_STALE`
- Aynı `event_id` tekrar → ilk yanıt (idempotency)
- Tenant A tokenıyla Tenant B task oluşturulamaz (RLS)

**Negatif Testler:**
- `action: 'erp:order:create'` PDP `deny` → task `failed`, `pdp_decisions.decision='deny'`
- Onay `valid_until` geçmiş → `expired`, otomatik `deny`
- Onay `scope.amount_usd` > `max_amount_usd` → PDP `deny` (R14)
- `Idempotency-Key` header olmadan mutasyon → 400

**Geri Dönüş:** Her endpoint ayrı route dosyası; PDP entegrasyonu `PdpClient` üzerinden; testlerde mock PDP.

---

## D-01.7 — Danışman Durdurma API (PDP R09 Entegrasyonu)

**Kapsam:**
- `POST /api/advisor-stop/apply`:
  - Sadece `actor_type='agent'` + `capabilities.advisor_stop_apply=true` (manifest)
  - Girdi: `task_id`, `rule_id`, `evidence` (JSON)
  - PDP `advisor_stop_apply` çağrısı (R09) → `allow` ise `advisor_stop` INSERT `active=true`
  - `advisor_stop_audit` INSERT (`action='apply'`, `actor=danışman`, `evidence`)
- `GET /api/advisor-stop/status`: `advisor_stop` aktif mi?
- `POST /api/advisor-stop/release`:
  - Sadece `role='owner'` (JWT `roles` içinde)
  - PDP `advisor_stop_release` çağrısı (R09 insan onayı) → `allow` ise `active=false`
  - `advisor_stop_audit` INSERT (`action='release'`, `actor=owner`, `approval_reference`)
- Her mutasyon (`POST /api/tasks`, `POST /api/tasks/:id/cancel`, `POST /api/approvals/:id/vote`) middleware'de:
  - `advisor_stop.active=true` için tenant → 403 `ADVISOR_STOP_ACTIVE` + PDP `deny` (R09)

**Kabul Kriterleri:**
- Danışman (agent) `apply` → PDP R09 `allow` → `active=true`, audit var
- Yönetici (agent) `apply` → 403 `NOT_AUTHORIZED` (manifest capability yok)
- `active=true` iken `POST /api/tasks` → 403 `ADVISOR_STOP_ACTIVE`
- Owner `release` → PDP R09 insan onayı doğrulanır → `active=false`, audit var
- Operator/Manager `release` → 403 `NOT_AUTHORIZED` (rol yetkisiz)
- PDP R09 `deny` (kanıt yetersiz) → `apply` 400 `INSUFFICIENT_EVIDENCE`

**Negatif Testler:**
- `advisor_stop` tablosu `UPDATE` deneniyor → `ERROR: permission denied` (RLS + REVOKE)
- `active=true` iken `POST /api/approvals/:id/vote` → 403 (onay da durdurulur)
- `release` için `approval_reference` sahte → PDP `deny` → 400

**Geri Dönüş:** Sadece 2 endpoint + middleware kontrolü; mevcut API'ye eklenti.

---

## D-01.8 — Audit Log + Hash Zinciri + Immutable Export

**Kapsam:**
- `audit_log` tablosu (§4.1, §6.2): `prev_hash` trigger
- Trigger fonksiyonu: `prev_hash = sha256(prev_row || current_row_without_hash)`
- `verify_audit_chain(tenant_id)` fonksiyonu: zincir kırılmamış mı?
- `GET /api/audit/export`:
  - Sadece `role IN ('owner','admin','auditor')`
  - Sorgu: tarih aralığı, actor, action, decision filtreleri
  - Çıktı: JSONL (her satır bir kayıt), imzalı (Ed25519, kontrol düzlemi anahtarı)
  - `Content-Disposition: attachment; filename="audit-<tenant>-<from>-<to>.jsonl.sig"`
- `audit_log` `UPDATE`/`DELETE` revoke (sadece `INSERT` izinli)

**Kabul Kriterleri:**
- 1000 kayıt ekleyip `verify_audit_chain()` → `true`
- Ortadaki bir kayıt `UPDATE` deneniyor → `ERROR`
- Export JSONL imzası doğrulanıyor (ayrı public key ile)
- Export sadece yetkili rol için çalışıyor (403 diğerleri)
- `prev_hash` ilk kayıt için `00...00` (32 byte)

**Negatif Testler:**
- `DELETE FROM audit_log` → `ERROR: permission denied`
- `UPDATE audit_log SET decision='allow'` → `ERROR`
- Export imzası bozulmuş dosya → doğrulama FAIL

**Geri Dönüş:** Trigger + fonksiyon SQL dosyası; uygulama kodu sadece `INSERT` yapar.

---

## D-01.9 — Secret Yönetimi (Vault Entegrasyonu, Rotasyon)

**Kapsam:**
- HashiCorp Vault (tenant VPS'inde, dev mode değil, production config)
- Secret yolları: `secret/data/business-center/<tenant_id>/<secret_name>`
- Uygulama başlangıcında Vault'tan okur, bellekte tutar (restart gerektirir rotasyon)
- Rotasyon API: `POST /admin/secrets/rotate` (sadece `owner` + MFA)
  - Yeni anahtar üretir, Vault'a yazar, eski anahtarı `destroy` etmez (geçiş için)
  - JWT imzalama anahtarı rotasyonu: yeni RS256 key pair, cookie'ler yeni key ile imzalanır, eskisi 24h geçerli kalır
- `gitleaks` / `trufflehog` CI gate
- `.env` dosyası YOK; tüm config Vault'tan veya environment variable (Vault agent injector ile)

**Kabul Kriterleri:**
- Uygulama Vault'tan secret okuyarak başlıyor (token env var ile)
- Rotasyon API çalışıyor, yeni anahtar Vault'ta, eski anahtar erişilebilir
- JWT rotasyon sonrası eski cookie 24h geçerli, yenisi yeni key ile
- `gitleaks` CI'da secret içeren commit reddediliyor
- Vault unseal key'leri Mobi AI personeline **verilmez** (müşteri tutar)

**Negatif Testler:**
- Vault erişilemezse uygulama başlangıçta FAIL (fail-closed)
- Rotasyon API `owner` dışı rol → 403
- `.env` dosyası repo'ya commit edilmeye çalışılır → `gitleaks` FAIL

**Geri Dönüş:** Vault yokken `process.env` fallback (sadece dev); production'da Vault zorunlu.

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
