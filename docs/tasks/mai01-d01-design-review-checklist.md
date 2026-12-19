# MAI-01 D-01 — Tasarım İnceleme Kontrol Listesi (Design Review Checklist)

**Kaynak tasarım:** `docs/architecture/mai01-trusted-server-and-data-architecture.md`
**Uygulama planı:** `docs/tasks/mai01-d01-implementation-breakdown.md`
**Amacı:** Güvenlik, tenant izolasyonu, MAI-01 yetki sınırları, veri minimizasyonu ve üretim hazırlığı için objektif, test edilebilir kontrol listesi.

**Kullanım:** Her madde için `PASS` / `FAIL` / `N/A` + `Not` alanını doldurun. `FAIL` sayısı > 0 ise tasarım `BLOCKED`; hepsi `PASS` ise `APPROVED`.

---

## 1. Güvenlik Sınırı ve Güvenilirlik

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 1.1 | Güven sınırı tarayıcıdan sunucu API'ye taşınmış mı? | Tüm mutasyon/yetki kontrolleri `Business Center API` içinde; SPA statik varlık sunumu | | |
| 1.2 | Tarayıcı (SPA) herhangi bir yetki/kimlik/tenant kararını alıyor mu? | **Hayır** — SPA sadece API'yi çağırır; cookie/CSRF/idempotency header'ı ekler | | |
| 1.3 | PDP (mobi_platform) **tek** politika karar otoritesi mi? | Tüm hassas işlemler `POST /v1/policy/decide` geçer; Cloudflare/Access sadece ağ/kimlik | | |
| 1.4 | Fail-closed her yerde uygulanıyor mu? | PDP erişilemez/yanıtsız/doğrulanamaz → `DENY`; hata mesajı sızmaz | | |
| 1.5 | mTLS PDP ↔ API arası zorunlu mu? | `PdpClient` mTLS config (cert/key/ca Vault'tan); handshake başarısız → `DENY` | | |
| 1.6 | PDP yanıtı imzalı ve API doğruluyor mu? | JWS (`decision+request_id+tenant_id+...`), `PDP_PUBLIC_KEY` ile doğrulama; hata → `DENY` | | |
| 1.7 | `request_id` (idempotency) hem API hem PDP isteğinde zorunlu mu? | UUID v4, tekrar reddedilir, `idempotency_keys` tablosunda 2 yıl TTL | | |
| 1.8 | Circuit breaker PDP çağrısında var mı? | 5 ardışık hata → 30sn open → half-open; `pdp_failures_total` metrik | | |

---

## 2. Kimlik, Oturum ve Tenant Bağlamı

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 2.1 | Oturum HttpOnly + Secure + SameSite=Strict cookie mi? | `document.cookie` erişilemez; CSRF koruması `SameSite=Strict` + `X-CSRF-Token` | | |
| 2.2 | JWT claim'lerinde `tenant_id`, `roles`, `agent_ids` var mı? | `sub`, `tenant_id`, `tenant_name`, `roles[]`, `departments[]`, `agent_ids[]`, `session_id`, `exp`, `jti` | | |
| 2.3 | `tenant_id` **yalnızca** JWT'den alınıyor mu? (header/body/query reddediliyor) | Middleware `tenant-context`: `SET LOCAL app.current_tenant = jwt.tenant_id`; body `tenant_id` → 400 | | |
| 2.4 | `actor_id` (insan) = `sub`; `actor_id` (agent) = `agent_ids` içinde mi? | API kodunda `approverUserId` dize parametresi **yok**; oylama `voter_id = jwt.sub` | | |
| 2.5 | Tenant değiştirme (`switch-tenant`) üyelik kontrolü yapıyor mu? | `tenant_memberships` tablo FK; yetkisiz tenant → 404 (enumaration önleme) | | |
| 2.6 | Oturum iptali (logout/revocation) çalışıyor mu? | `sessions.revoked_at`, JWT `jti` blacklist, cookie `Max-Age=0` | | |
| 2.7 | OIDC Authorization Code + PKCE akışı var mı? (yerel hesap yedeğiyle) | Mock IdP (Keycloak/Authentik) CI'da test ediliyor | | |

---

## 3. Tenant İzolasyonu (Veri Katmanı ve API Katmanı)

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 3.1 | Her tablo `tenant_id UUID NOT NULL REFERENCES tenants(id)` mi? | Şema dosyalarında (`db/schema/`) zorunlu | | |
| 3.2 | PostgreSQL RLS aktif mi? (`ENABLE ROW LEVEL SECURITY`) | Her tablo `USING (tenant_id = current_setting('app.current_tenant')::uuid)` + `WITH CHECK` | | |
| 3.3 | Middleware her request'te `SET LOCAL app.current_tenant` yapıyor mu? | `tenant-context` middleware, JWT'den `tenant_id` alır | | |
| 3.4 | Uygulama kodu **hiç** `tenant_id` filtresi yazmıyor mu? | ORM/Query builder `WHERE tenant_id = ?` **yok**; RLS zorlar | | |
| 3.5 | `UPDATE`/`DELETE` `audit_log` revoke edilmiş mi? | `REVOKE UPDATE, DELETE ON audit_log FROM PUBLIC;` | | |
| 3.6 | Tenant A tokenıyla Tenant B kaynağı 404 mi? (403 değil) | `404` dönerek tenant enumeration önlenir | | |
| 3.7 | `idempotency_keys`, `pdp_decisions`, `advisor_stop` vb. tablolarda RLS var mı? | §4.1 tüm 15 tablo | | |
| 3.8 | SQL injection / ORM bypass denemesi RLS ihlal edemez mi? | CI'da `pg_policies` testi: tenant A tenant B verisini SELECT/INSERT/UPDATE/DELETE edemez | | |

---

## 4. Veri Sınırları ve Veri Minimizasyonu

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 4.1 | Müşteri özel verisi (`restricted`) merkezi kontrol düzlemine **gitmiyor** mu? | data-boundary.md §2: sözleşme, fiyat, e-posta, CRM/ERP, şirket hafızası → sadece tenant DB | | |
| 4.2 | Merkeze giden telemetri `telemetry` sınıfıyla sınırlı mı? | §3 tablosu: ajan kimliği, görev durumu, hata kodu, performans, maliyet özeti — **içerik yok** | | |
| 4.3 | Her telemetri alanı için amaç, saklama, erişim, onay tanımlı mı? | data-boundary.md §3 tablo | | |
| 4.4 | Kontrol düzlemi şemasında müşteri içeriği tutan tablo/kolon **yok** mu? | `control` şema: tenant kayıtları, lisans, sürüm, sağlık, faturalama meta — içerik yok | | |
| 4.5 | İki şema (control/tenant) aynı DB sunucusunda **değil** mi? | ADR-001/003: ayrı sunucu/container; CI şema testi bunu doğrular | | |

---

## 5. Onay Mekanizması ve İki-Kişi Kuralı

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 5.1 | Oylama `voter_id` oturumdan (`jwt.sub`) mı? (body'den alınmıyor) | `POST /api/approvals/:id/vote` body boş; `voter_id = jwt.sub` | | |
| 5.2 | İki farklı `voter_id` ≥ `required_approvers` (varsayılan 2) zorunlu mu? | `approval_votes` PK: `(approval_id, voter_id)`; distinct sayısı kontrol edilir | | |
| 5.3 | Aynı `voter_id` iki kez oylayamaz mı? | PK çakışması → 409 | | |
| 5.4 | Onay `approval_reference` **tek kullanım** (nonce) mu? | İkinci kullanım → `DENY` + audit `approval_replay` | | |
| 5.5 | Onay süresi (`valid_until`) geçerse otomatik `expired` + `DENY` mu? | Fail-closed; PDP R14 kapsam/amount/yetki doğrulaması | | |
| 5.6 | `simulationMode` / ortam bayrağı onay kuralını **gevşetmiyor** mu? | D-01.6: `required_approvers` moddan bağımsız; PDP R14 her ortamda zorunlu | | |
| 5.7 | Onay kapsamı (`scope.resource[]`, `amount_usd?`) PDP R14 ile doğrulanıyor mu? | PDP `approval_decide` çağrısında `action_id`, `scope`, `amount` kontrol edilir | | |

---

## 6. Danışman Durdurması (Advisor Stop) — R09/R10

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 6.1 | Durdurma durumu **PDP state'inde** mi? (`advisor_stop` tablosu, `active=true`) | UI state (React) **değil**; her mutasyonda middleware + PDP R09 kontrolü | | |
| 6.2 | `apply` yalnız `capabilities.advisor_stop_apply=true` agent (danışman) yapabilir mi? | Manifest capability kontrolü; yönetici agent → 403 | | |
| 6.3 | `apply` için PDP R09 kanıt (`evidence`) zorunlu mu? | `POST /api/advisor-stop/apply` body: `task_id`, `rule_id`, `evidence`; PDP `allow` → `active=true` | | |
| 6.4 | `release` **yalnız `owner` rolü** + PDP R09 insan onayı ile mi? | `role='owner'` JWT'de; PDP `advisor_stop_release` insan onayı doğrular | | |
| 6.5 | Operator/Manager `release` yapamaz mı? | 403 `NOT_AUTHORIZED` (rol yetkisiz) | | |
| 6.5 | `active=true` iken **tüm** mutasyonlar (task, approval, event) 403 `ADVISOR_STOP_ACTIVE` mı? | Middleware + PDP R09 `deny` | | |
| 6.6 | `advisor_stop_audit` hem `apply` hem `release` için yazılıyor mu? | `action='apply'|'release'`, `actor`, `evidence`, `approval_reference` | | |

---

## 7. Olay İmzası, Tazelik ve Kalıcı Idempotency

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 7.1 | Olay imzası JWS (payload+event_id+tenant_id+agent_id+occurred_at) mi? | `signature` alanı; `AGENT_KEY` ile imzalanır, API `AGENT_PUBLIC_KEY` ile doğrular | | |
| 7.2 | `occurred_at` ±10 dakika penceresi zorunlu mu? | Sunucu saati ile karşılaştırma; dışarısı → 400 `TIMESTAMP_STALE` | | |
| 7.3 | `event_id` kalıcı idempotency key mi? (`idempotency_keys` tablosu, 2 yıl TTL) | Aynı `event_id` tekrar → ilk yanıt; store sıfırlanınca da koruma | | |
| 7.4 | Payload allowlist zorunlu mu? (event-api.ts §5.5) | Sadece tanımlı alanlar; `disallowed-key-filtered` reddedilir | | |
| 7.5 | `retryQueue` yeniden denemede `occurred_at` / imza yenileniyor mu? | Yeniden imzalama politikası tasarımda belirtilmeli | | |

---

## 8. Denetim İzi (Audit Trail) — Bütünlük ve Değiştirilemezlik

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 8.1 | `audit_log` `prev_hash` zinciri var mı? (SHA-256) | Trigger: `prev_hash = sha256(prev_row \|\| current_row_without_hash)` | | |
| 8.2 | `verify_audit_chain(tenant_id)` fonksiyonu çalışıyor mu? | Zincir kırılmamış → `true`; kırılmış → `false` + hangi satır | | |
| 8.3 | `UPDATE`/`DELETE` `audit_log` veritabanı seviyesinde `REVOKE` mu? | Sadece `INSERT` izinli | | |
| 8.4 | Export imzalı JSONL mi? (Ed25519, kontrol düzlemi anahtarı) | `GET /api/audit/export` → `.jsonl.sig`; ayrı public key ile doğrulanır | | |
| 8.5 | Export sadece `owner`/`admin`/`auditor` rolü için mi? | Diğer roller → 403 | | |
| 8.6 | Reddedilen/engellenen denemeler de audit'e yazılıyor mu? | PDP `deny`, 403, 401, imza hatası, replay denemesi → `audit_log` INSERT | | |

---

## 9. Secret Yönetimi ve Tedarik Zinciri

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 9.1 | HashiCorp Vault (tenant VPS'inde) production config mi? | Dev mode **değil**; unseal key'leri müşteride | | |
| 9.2 | Kodda **.env dosyası yok**, secret Vault'tan mı okunuyor? | Uygulama başlangıcında Vault'tan; CI'da `gitleaks`/`trufflehog` gate | | |
| 9.3 | Anahtar rotasyonu (90 gün) API ile mi? (sadece `owner` + MFA) | `POST /admin/secrets/rotate`; JWT rotasyonu 24h geçiş penceresi | | |
| 9.4 | CI/CD pipeline `npm audit --omit=dev` 0 high/critical gate mi? | `dependabot` + `gitleaks` + `trufflehog` | | |
| 9.5 | Container image `non-root`, `distroless`/`alpine`, `cap_drop: ALL` mi? | Dockerfile multi-stage; healthcheck `/ready` | | |

---

## 10. Ağ, CORS, CSRF, Cookie, Güvenlik Başlıkları

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 10.1 | CSP: `script-src 'self'` (inline yok), `frame-ancestors 'none'` | Header mevcut; test sayfası inline script engelleniyor | | |
| 10.2 | HSTS: `max-age=31536000; includeSubDomains; preload` | Header mevcut | | |
| 10.3 | CORS: origin tenant alt alanı, `credentials: true`, **wildcard YOK** | `https://api.tenant.example.com`; `*.example.com` **reddedilir** | | |
| 10.4 | CSRF: `SameSite=Strict` + mutasyonlarda `X-CSRF-Token` header zorunlu | Double Submit; token cookie'den türetilir | | |
| 10.5 | Rate limiting: token bucket 100 req/dk/IP+tenant, burst 200 | 429 + `Retry-After`; Redis/DB backed | | |
| 10.6 | Security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, COOP/COEP | Tüm response'larda | | |

---

## 11. Merkezi Sistem Ele Geçirilmesi Sınırları

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 11.1 | Kontrol düzlemi tenant DB'lerine **doğrudan erişemiyor** mu? | Sadece telemetry API (`/health`, lisans, sürüm) | | |
| 11.2 | Destek erişimi (break-glass): süreli (max 4h), `owner` onaylı, audit, MFA | `access_token` Vault'ta, TTL 4h, `audit_log` `support_access` | | |
| 11.3 | Müşteri VPS'lerine SSH/RDP Mobi AI personeline **kapalı** mı? | Müşteri verir; Mobi AI personeli kendi erişimi yok | | |
| 11.4 | Container/Pod: `no-new-privileges`, `cap_drop: ALL`, salt-okunur rootfs, ayrı user ns | Dockerfile + docker-compose `security_opt`, `user`, `read_only` | | |
| 11.5 | `kanban.db`, `state.db`, `mcp-tokens/` **paylaşımlı değil** — her tenant ayrı OS user/container/disk | `platform-architecture.md` §2.3 uygulanmış | | |

---

## 12. Yönetici / Danışman Rol Ayrımı

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 12.1 | Yönetici (agent) `advisor_stop_apply` **yapamaz** (manifest capability yok) | `capabilities.advisor_stop_apply: false` | | |
| 12.2 | Danışman `task_create` **yapamaz** (manifest capability yok) | `capabilities.task_create: false` | | |
| 12.3 | Onay oylama sadece insan (`human`) rolü için mi? | `approval_votes.voter_type = 'human'`; agent oylayamaz | | |
| 12.4 | `admin` kendi onay sınırını (`max_amount_usd`) **yükseltemez** | Sadece `owner` + `auditor` bildirimi + iki kişi kuralı | | |
| 12.5 | Politika yazma / manifest yayınlama / yetki genişletme **yalnız `owner`** | PDP R12/R14/R15; API endpoint'leri `owner` rolü kontrolü | | |

---

## 13. Gözlemlenebilirlik ve Operasyon

| # | Kontrol | Beklenen | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| 13.1 | Structured JSON logging (pino): `request_id`, `tenant_id`, `actor_id`, `action`, `duration_ms` | Loglarda secret/token/password **yok** (regex test) | | |
| 13.2 | Prometheus `/metrics`: HTTP, PDP, task, approval, advisor_stop, audit metrikleri | §6.3 tablosu | | |
| 13.3 | OpenTelemetry tracing: `traceparent` propagasyonu (PDP, DB, Vault span'ları) | Jaeger/Zipkin mock collector test | | |
| 13.4 | `/health` (liveness) + `/ready` (readiness: DB, Vault, PDP erişilebilir) | PDP down → `/ready` 503 | | |
| 13.5 | Alert kuralları: PDP failure rate > 1%, advisor_stop active > 0, audit chain broken | PrometheusRule tanımlı | | |
| 13.6 | Yedekleme: günlük tam + saatlik artımlı, şifreli (age/GPG), RPO 1h RTO 4h | `backup.sh` + `restore.sh` test edilmiş | | |

---

## 14. GÜV Bulguları Kapatma İzlenebilirliği (Tasarım Seviyesinde)

| GÜV | Tasarım Kontrolü | Bölüm | PASS/FAIL/N/A | Not |
|---|---|---|---|---|
| GÜV-01 | PDP yanıtı JWS imzalı; API doğruluyor; fail-closed | §5.2, §5.6 | | |
| GÜV-02 | Tenant/actor JWT'den; header/body/query reddediliyor; RLS | §3.1, §4.2 | | |
| GÜV-03 | Oylama `voter_id` JWT'den; distinct voter ≥ 2; nonce; süre; PDP R14 | §5.3 | | |
| GÜV-04 | Durdurma PDP state (`advisor_stop`); middleware + R09; `owner` + PDP onayı | §5.4 | | |
| GÜV-05 | JWS imza + tazelik ±10dk; kalıcı `idempotency_keys` (2 yıl) | §5.5 | | |
| GÜV-06 | `prev_hash` zinciri; append-only; imzalı export; REVOKE UPDATE/DELETE | §6.2 | | |
| GÜV-07 | PostgreSQL RLS (`current_setting('app.current_tenant')`); middleware SET LOCAL | §4.2 | | |
| GÜV-08 | Cloudflare Tunnel + Access + mTLS PDP yolu tasarımda; simülasyon bayrağı yok | §7, §5.2 | | |

---

## 15. Açık Sorular ve Varsayımlar (Tasarım Onayı İçin Karar Gerekli)

| # | Soru | Etki | Karar |
|---|---|---|---|
| 1 | KOBİ için `owner` iki kişi kuralı yerine `owner` + 24h itiraz penceresi? | D-04 onay akışı | |
| 2 | Müşteri IdP yoksa yerel hesapta MFA (TOTP/WebAuthn) zorunlu? | D-02 kimlik | |
| 3 | Yerel model donanımı yoksa `restricted` sınıf buluta gider mi? | Model politikası, maliyet | |
| 4 | Mobi AI destek erişimi (break-glass) hangi ekran/onayla? | Operasyon, §6.4 | |
| 5 | Kontrol düzlemi barındırma: kendi VPS mi, Cloudflare Workers/Pages mi? | Altyapı maliyeti | |
| 6 | PDP `mobi_platform` sürüm stratejisi: tenant başına bağımsız upgrade? | Operasyon, uyumluluk | |
| 7 | Tenant DB yedekleme sıklığı ve RPO/RTO hedefleri | §6.1, platform-mimarisi §12 | |

---

## 16. Genel Değerlendirme

| Kriter | PASS/FAIL | Not |
|---|---|---|
| Tasarım, mevcut SPA demo varsayımlarını üretim güvenliği olarak kabul etmiyor | | |
| Tenant/actor kimliği istemci beyanından türetilmiyor | | |
| Her veri erişiminde tenant izolasyonu hem API hem veri katmanında zorunlu | | |
| Müşteri özel verisinin merkezi Business Center'a taşınmadığı açıkça gösteriliyor | | |
| PDP kararının doğruluğu ve bütünlüğü tarayıcıya bırakılmıyor | | |
| Yönetici/Danışman ayrımı ve Danışman stop yetkisi korunuyor | | |
| Kalıcı veri, replay/idempotency ve audit tasarımı birlikte ele alınıyor | | |
| GÜV bulguları ile tasarım kontrolleri arasında izlenebilirlik matrisi var | | |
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
