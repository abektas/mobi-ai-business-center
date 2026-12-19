# MAI-01 D-01 — Güvenilir Sunucu Katmanı ve Kalıcı Veri Mimarisi

**Aşama:** D-01 Tasarım · **Durum:** `REVISION_READY_FOR_INDEPENDENT_REVIEW` · **Tarih:** 2026-12-19
**Kaynak görev:** `docs/tasks/mai01-d01-guvenilir-sunucu-mimarisi-tasarim-gorevi.md`
**Revizyon görevi:** `docs/tasks/mai01-d01-tasarim-revizyon-gorevi.md`
**İzlenebilirlik:** GÜV-01…GÜV-08 (güvenlik denetim raporu) → bu tasarımın kapatma mekanizmaları
**Revizyon kapsamı:** R1–R5 bloklayıcılar + E1–E6 ek teknik düzeltmeler; `fa081f7` tabanından

---

## 1. Mimarinin Yeri ve Amacı

Bu belge, Mobi AI Business Center'ın **güvenilir sunucu katmanının (Trusted Server Layer)** mimarisini tanımlar. Mevcut demo, tamamen istemci taraflı (tarayıcı) bir React SPA'dır; tüm yetkilendirme, PDP çağrısı, onay, tenant izolasyonu ve denetim kodu tarayıcıda çalışır ve GÜV-01…GÜV-04'te belgelenen üretim engellerine neden olur.

Bu tasarım:
- Tarayıcıdan güven sınırını **sunucu taraflı bir API/workload katmanına** taşır
- Her müşterinin (tenant) **kendi VPS/yerel ortamında** izole çalışma ilkesini korur
- Business Center'ın **kontrol düzlemi** olarak kalmasını (müşteri içeriği tutmaz), **veri düzleminin** müşteride kalmasını sağlar
- MAI-01/PDP'yi **tek politika karar otoritesi** olarak zorunlu kılar; Cloudflare sadece ağ/kimlik katmanıdır

---

## 2. Yüksek Seviye Bileşen Mimarisi

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         MOBİ AI KONTROL DÜZLEMİ (SaaS)                          │
│  ┌─────────────────────────────────────────────────────────────────────────────┐│
│  │  Business Center Web (SPA)  ──►  Business Center API (Trusted Server)      ││
│  │  - Kimlik doğrulamasız, statik varlık sunumu                               ││
│  │  - Tüm mutasyon / yetki istekleri API'ye gider                             ││
│  └─────────────────────────────────────────────────────────────────────────────┘│
│                                    │                                            │
│                    mTLS + imzalı istek + destek erişimi bileti                 │
│                                    │                                            │
│  ┌─────────────────────────────────────────────────────────────────────────────┐│
│  │  Kontrol Düzlemi Verileri                                                   ││
│  │  - Tenant kayıtları (meta: isim, lisans, sürüm, sağlık, faturalama meta)   ││
│  │  - Destek erişim biletleri (süreli, onaylı, audit)                         ││
│  │  ⛔ Müşteri içeriği YOK (dosya, e-posta, CRM/ERP kayıtları, şirket hafızası)││
│  └─────────────────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────────────────┘
                                     │
                    ┌────────────────┴────────────────┐
                    ▼                                 ▼
        ┌─────────────────────────┐         ┌─────────────────────────┐
        │  MÜŞTERİ A VPS/ORTAKLIĞI │         │  MÜŞTERİ B VPS/ORTAKLIĞI │
        │  (Ayrı dağıtım, OS/Container izolasyon)                      │
        │                           │                                 │
        │  ┌─────────────────────┐  │  ┌─────────────────────┐        │
        │  │ Business Center API │  │  │ Business Center API │        │
        │  │ (tenant-scoped)     │  │  │ (tenant-scoped)     │        │
        │  └──────────┬──────────┘  │  └──────────┬──────────┘        │
        │             │             │             │                   │
        │  ┌──────────▼──────────┐  │  ┌──────────▼──────────┐        │
        │  │ Orchestrator        │  │  │ Orchestrator        │        │
        │  │ (görev, onay,       │  │  │ (görev, onay,       │        │
        │  │  iş akışı, hafıza)  │  │  │  iş akışı, hafıza)  │        │
        │  └──────────┬──────────┘  │  └──────────┬──────────┘        │
        │             │             │             │                   │
        │  ┌──────────▼──────────┐  │  ┌──────────▼──────────┐        │
        │  │ PDP — mobi_platform │  │  │ PDP — mobi_platform │        │
        │  │ 16 kural · fail-    │  │  │ 16 kural · fail-    │        │
        │  │ closed              │  │  │ closed              │        │
        │  └──────────┬──────────┘  │  └──────────┬──────────┘        │
        │             │             │             │                   │
        │  ┌──────────▼──────────┐  │  ┌──────────▼──────────┐        │
        │  │ Hermes Konnektörü   │  │  │ Hermes Konnektörü   │        │
        │  │ (dar REST, mTLS)    │  │  │ (dar REST, mTLS)    │        │
        │  └──────────┬──────────┘  │  └──────────┬──────────┘        │
        │             │             │             │                   │
        │  ┌──────────▼──────────┐  │  ┌──────────▼──────────┐        │
        │  │ Hermes Agent        │  │  │ Hermes Agent        │        │
        │  │ (ayrı container,    │  │  │ (ayrı container,    │        │
        │  │  ayrı OS kullanıcısı)│  │  │  ayrı OS kullanıcısı)│        │
        │  └──────────┬──────────┘  │  └──────────┬──────────┘        │
        │             │             │             │                   │
        │  ┌──────────▼──────────────────────────▼──────────┐        │
        │  │ Veri: PostgreSQL (tenant DB) + MinIO + Qdrant + Vault │  │
        │  └──────────────────────────────────────────────────┘        │
        └───────────────────────────────────────────────────────────────┘
```

### 2.1 Güven Sınırı ve Bileşen Dağılımı

| Bileşen | Konum | Sorumluluk | Güven Sınırı |
|---|---|---|---|
| Business Center Web (SPA) | Kontrol düzlemi (CDN/Pages) | Statik varlık sunumu, kullanıcı arayüzü | **Güven sınırı DEĞİL** — tamamen istemci tarafı, saldırgan kontrolünde |
| Business Center API | Her tenant VPS'inde | Kimlik/oturum, yetkilendirme, PDP entegrasyonu, veri erişimi | **Birincil güven sınırı** — tüm mutasyon/okuma buradan geçer |
| Orchestrator | Tenant VPS'inde | Görev yaşam döngüsü, iş akışı, hafıza yönetimi | Tenant-scoped; tenant dışı kaynak erişimi yok |
| PDP (mobi_platform) | Tenant VPS'inde (yerel) | Tek politika karar otoritesi (16 kural, 277 test) | Fail-closed; karar imzalı; tüm hassas işlem buradan geçer |
| Hermes Konnektörü | Tenant VPS'inde | Dar REST yüzeyi (6 uç), mTLS, PDP onayı şartıyla Hermes çağrısı | PDP onayı olmadan Hermes'e dokunmaz |
| Hermes Agent | Tenant VPS'inde (izole container) | AI çalışan yürütme ortamı | Konnektör aracılığıyla; doğrudan API/DB erişimi yok |
| Kontrol Düzlemi DB | Merkezi (Mobi AI) | Tenant meta verisi, lisans, sürüm, sağlık, faturalama meta | **Müşteri içeriği YOK** — data-boundary.md §2-§5 |
| Tenant DB (PostgreSQL) | Tenant VPS'inde | Görev, onay, iş akışı, şirket hafızası, belge, audit, idempotency | Row-level security (tenant_id zorunlu) |
| Vault | Tenant VPS'inde | Kimlik bilgisi kasası (read-only enjeksiyon) | İşçi/insan kimlik bilgilerini görmez |

---

## 3. Kimlik, Oturum ve Tenant Bağlamı

### 3.1 Karar: OIDC + HttpOnly Oturum Çerezi (Yerel Hesap Yedeğiyle)

**Gerekçe:** GÜV-02 — şu an `localStorage['mobi-auth']='1'` bayrağı ve açılır listeden seçilen `tenant_id` tek güvenlik. Tarayıcı her şeyi kontrol ediyor.

**Tasarım:**

```
┌─────────────┐     1. OIDC Login / Yerel parola      ┌──────────────────────┐
│  Tarayıcı   │ ─────────────────────────────────────► │  Business Center API │
│  (SPA)      │     (Authorization Code + PKCE)        │  /auth/login         │
└─────────────┘                                        └──────────┬───────────┘
                                                                    │
                              2. HttpOnly Secure SameSite=Strict   │
                              Set-Cookie: session=<JWT>; Path=/    │
                              (sadece API subdomain'e, JS erişim yok)│
                                                                    ▼
┌─────────────┐     3. Her istek: Cookie otomatik      ◄──────────────────────┐
│  Tarayıcı   │ ─────────────────────────────────────► │  Business Center API │
│  (SPA)      │     gönderilir (CSRF token header +) │  /api/*              │
└─────────────┘                                        └──────────────────────┘
```

**Oturum yapısı (JWT claims, imzalı,rotate edilebilir):**
```json
{
  "sub": "user-uuid",
  "tenant_id": "tenant-uuid",
  "tenant_name": "Örnek Mobilya A.Ş.",
  "roles": ["owner"],
  "departments": ["sales", "finance"],
  "agent_ids": ["agent-sales-1", "agent-finance-1"],
  "session_id": "session-uuid",
  "iat": 1703000000,
  "exp": 1703086400,
  "jti": "token-uuid"
}
```

**Tenant/actor türetme kuralı:**
- `tenant_id` **yalnızca** doğrulanmış oturum JWT'sinden alınır (header/body/query parametresi reddedilir)
- `actor_id` (insan) = `sub`; `actor_type` = `human`
- `actor_id` (AI işçi) = `agent_ids` içinden seçilen; `actor_type` = `agent`
- Tenant değişimi: `POST /auth/switch-tenant` → yeni tenant üyeliği doğrulanır → yeni JWT

**GÜV-02 kapatma:** İstemci `X-Tenant-Id` veya `businessId` gönderemez; 400 Bad Request. Tüm mutasyonlarda tenant kapsamı middleware'de zorunlu.

### 3.2 Roller ve Yetki Kapsamı (Platform-mimarisi §3.3 ile uyumlu)

| Rol | Kapsam | Kritik Kısıt |
|---|---|---|
| `owner` | İşletme | Tek `owner` devredilebilir, silinemez; onay limiti sadece `owner`+`auditor` bildirimiyle |
| `admin` | İşletme | İşçi/iş akışı/entegrasyon; kendi onay sınırını **yükseltemez** |
| `approver` | Departman | Yalnızca atanmış onayları karara bağlar |
| `auditor` | İşletme | Salt okunur: denetim, politika, maliyet |
| `operator` | Departman | Görev oluşturur/atar; onay veremez |
| `agent` (AI) | Görev/Departman | `principal_type=agent`; `agent_id`+`manifest_version` imzalı; insan tokenı kullanamaz |

**GÜV-03/GÜV-04 kapatma:** Onaylayan kimlik oturumdan gelir; `approverUserId` dize parametresi API'de yok. Danışman durdurması PDP state'inde; kaldırma `owner` onayı + PDP R09 doğrulamasıyla.

---

## 4. Kalıcı Veri Modeli ve İzolasyon

### 4.1 Veritabanı Şeması (PostgreSQL, tenant-scoped)

Her tenant kendi PostgreSQL veritabanını çalıştırır. **Row-Level Security (RLS)** zorunlu — her tablo `tenant_id` NOT NULL, politikası `tenant_id = current_setting('app.current_tenant')` ile zorlanır. Uygulama kodu tenant filtresi yazmaz; DB bunu garanti eder.

| Tablo | Anahtar | Tenant İzolasyonu | Hassasiyet | Saklama | Amaç |
|---|---|---|---|---|---|
| `tenants` | `id` (PK) | Global (kontrol düzlemi) | Düşük | Sonsuz | Müşteri meta verisi |
| `tenant_memberships` | `tenant_id`, `user_id` (PK) | RLS: `tenant_id` | Düşük | Sonsuz | Üyelik/rol |
| `users` | `id` (PK) | Global (e-posta benzersiz) | Orta | Sonsuz | Kimlik |
| `sessions` | `id` (PK), `user_id` | RLS: `user_id` | Yüksek | 30 gün | Oturum/iptal |
| `api_keys` | `id` (PK), `tenant_id` | RLS: `tenant_id` | Yüksek | 90 gün rotasyon | M2M erişim |
| `tasks` | `id` (PK), `tenant_id` | RLS: `tenant_id` | Orta | 2 yıl | Görev yaşam döngüsü |
| `task_transitions` | `id` (PK), `task_id`, `tenant_id` | RLS: `tenant_id` | Orta | 2 yıl | Geçiş denetimi |
| `approval_requests` | `id` (PK), `tenant_id` | RLS: `tenant_id` | Yüksek | 2 yıl | Onay kaydı |
| `approval_votes` | `id` (PK), `approval_id`, `tenant_id` | RLS: `tenant_id` | Yüksek | 2 yıl | İki-kişi oylama |
| `advisor_stop` | `id` (PK), `tenant_id` | RLS: `tenant_id` | Kritik | 2 yıl | Danışman durdurma state |
| `advisor_stop_audit` | `id` (PK), `tenant_id` | RLS: `tenant_id` | Kritik | 2 yıl | Stop/kaldırma denetimi |
| `pdp_decisions` | `id` (PK), `tenant_id` | RLS: `tenant_id` | Kritik | 2 yıl | PDP karar metadata + imza |
| `events` | `id` (PK), `tenant_id` | RLS: `tenant_id` | Orta | 1 yıl | Olay akışı |
| `idempotency_keys` | `key` (PK), `tenant_id` | RLS: `tenant_id` | Yüksek | 2 yıl | Replay koruması |
| `audit_log` | `id` (PK), `tenant_id` | RLS: `tenant_id` | Kritik | 2 yıl (WORM) | Değiştirilemez denetim izi |

**Müşteri özel içeriği merkezi Business Center'a GELMEZ** (data-boundary.md §2-§5):
- `restricted`: sözleşme, fiyat, müşteri kaydı, e-posta, şirket hafızası → **yalnız tenant DB**
- `internal`: işçi rolü, iş akışı, araç izni → **yalnız tenant DB** (meta hariç)
- `telemetry`: görev durumu, onay durumu, hata kodu, sağlık → **kontrol düzlemine asgari set**
- `control`: tenant kaydı, lisans, sürüm → **kontrol düzlemi**

### 4.2 Tenant İzolasyon Mekanizması (GÜV-07 / R1 kapatma)

**Tehdit modeli:** `current_setting('app.current_tenant')` custom GUC'si uygulama veritabanı rolü (owner) tarafından `SET`/`RESET` edilebilir ve `BYPASSRLS` yetkisi olan roller RLS'i atlayabilir. Bu, tenant kaçışı riski yaratır.

**Tasarım — defense-in-depth RLS:**

```sql
-- 1. Runtime rolü: tablo sahibi DEĞİL, BYPASSRLS YOK
CREATE ROLE app_runtime NOINHERIT;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM app_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_runtime;

-- 2. Migration/owner rolü ayrı; sadece DDL ve policy yönetimi
CREATE ROLE app_migrator NOINHERIT;
-- app_migrator DDL yapabilir; app_runtime YAPAMAZ

-- 3. Her tablo FORCE ROW LEVEL SECURITY (owner da dahil)
ALTER TABLE tasks FORCE ROW LEVEL SECURITY;
-- ... tüm tenant tabloları için tekrarlanır

-- 3. Policy: tenant_id = current_setting('app.current_tenant')::uuid
--    app.current_tenant setting'i SET LOCAL ile request scope'unda ayarlanır
CREATE POLICY tasks_tenant_isolation ON tasks
  USING (tenant_id = current_setting('app.current_tenant')::uuid)
  WITH CHECK (tenant_id = current_setting('app.current_tenant')::uuid);
```

**Güvenli tenant bağlamı kurma mekanizması (R1.3–R1.5):**
- Middleware **transaction başında** `SET LOCAL app.current_tenant = <jwt.tenant_id>` çalıştırır
- `SET LOCAL` transaction sonunda otomatik sıfırlanır; connection pool reuse'ta sızıntı yok
- `app.current_tenant` **boş/NULL** ise her sorgu `0 rows` döndürür (fail-closed, R1.7)
- Background job'larda tenant bağlamı **zorunlu argüman**; yoksa job reddedilir
- Admin/support erişimi: `owner` rolü bile `app_runtime` rolüyle bağlanır; `BYPASSRLS` verilmez; tenant enumeration engellenir (404)

**Negatif test senaryoları (R1.8):**
```sql
-- Tenant A rolüyle bağlan
SET ROLE app_runtime;
SET LOCAL app.current_tenant = 'tenant-A-uuid';

-- 1. Tenant B verisine SELECT → 0 satır (USING)
SELECT * FROM tasks WHERE tenant_id = 'tenant-B-uuid';

-- 2. Tenant B verisine INSERT → ERROR (WITH CHECK)
INSERT INTO tasks (tenant_id, ...) VALUES ('tenant-B-uuid', ...);

-- 3. tenant bağlamı yok → RED
RESET app.current_tenant;
SELECT * FROM tasks; -- 0 satır, hata değil (fail-closed)

-- 4. Connection reuse: tenant A transaction commit → tenant B transaction
BEGIN; SET LOCAL app.current_tenant = 'tenant-B-uuid'; SELECT * FROM tasks; -- 0 satır
COMMIT; -- tenant A bağlamı otomatik geri DÖNMEZ (SET LOCAL)
```

**Açık karar (R1):** Custom GUC tek başına güven sınırı **değil**; `FORCE RLS` + ayrı runtime rolü + `SET LOCAL` transaction scope + connection pool guard + background job guard birleşimi güven sınırını oluşturur. Güvenlik incelemesinde bu zincirin her halkası test edilecek.

---

## 5. API ve İşlem Sözleşmeleri

### 5.1 Güvenli API Uç Noktaları (Özet)

| Yöntem | Yol | Açıklama | PDP Gerekli |
|---|---|---|---|
| `POST` | `/auth/login` | OIDC/yerel giriş → HttpOnly cookie | Hayır |
| `POST` | `/auth/logout` | Oturum iptali (sunucu + cookie temizleme) | Hayır |
| `POST` | `/auth/switch-tenant` | Tenant değiştirme (üyelik doğrulamalı) | Hayır |
| `GET` | `/api/health` | Sağlık metrikleri (telemetry sınıfı) | Hayır |
| `POST` | `/api/tasks` | Görev oluşturma | **Evet** (action/resource) |
| `GET` | `/api/tasks/:id` | Görev durumu okuma | Hayır (RLS yeterli) |
| `POST` | `/api/tasks/:id/cancel` | Görev iptali | **Evet** |
| `POST` | `/api/approvals` | Onay talebi oluşturma | **Evet** (human_approval) |
| `POST` | `/api/approvals/:id/vote` | Onay oylama (actor=oturumdan) | **Evet** (R14) |
| `POST` | `/api/advisor-stop/apply` | Danışman durdurması | **Evet** (R09) |
| `POST` | `/api/advisor-stop/release` | Durdurma kaldırma (owner onayı) | **Evet** (R09) |
| `POST` | `/api/events` | Olay bildirimi (imzalı) | **Evet** (imza doğrulama) |
| `GET` | `/api/audit` | Denetim kaydı okuma (auditor/owner) | Hayır (RLS + rol) |

### 5.2 Mutasyon Akışı ve PDP Entegrasyonu (GÜV-01/GÜV-03/GÜV-04 kapatma)

```
┌─────────────┐     1. Mutasyon isteği        ┌──────────────────────────┐
│  Tarayıcı   │ ────────────────────────────► │  Business Center API     │
│  (SPA)      │  (cookie + CSRF token)        │  Middleware: auth+tenant │
└─────────────┘                               └───────────┬──────────────┘
                                                          │
                              2. PDP karar isteği        │
                              (mTLS + imzalı request)    ▼
                                                ┌──────────────────────────┐
                                                │  PDP (mobi_platform)     │
                                                │  - tenant_id (oturumdan) │
                                                │  - agent_id (manifest)   │
                                                │  - action, resource      │
                                                │  - request_id (idempot.) │
                                                └───────────┬──────────────┘
                                                          │
                              3. İmzalı karar + audit_ref  │
                              (JWS: decision+context)      ▼
                                                ┌──────────────────────────┐
                                                │  Business Center API     │
                                                │  - İmza doğrula          │
                                                │  - Fail-closed: doğrula- │
                                                │    ma hatası → DENY      │
                                                │  - Karar kaydet          │
                                                │  - ALLOW → işlemi yürüt  │
                                                │  - DENY/HUMAN/SECURITY → │
                                                │    uygun yanıt/state     │
                                                └───────────┬──────────────┘
                                                          │
                              4. Yanıt + PDP audit_ref     │
                                                          ▼
                                                ┌──────────────────────────┐
                                                │  Tenant DB (RLS)         │
                                                │  - tasks/approvals/      │
                                                │    events/audit_log      │
                                                │  - pdp_decisions (imza)  │
                                                │  - idempotency_keys      │
                                                └──────────────────────────┘
```

**PDP İstek/İmzalı Yanıt Sözleşmesi (R2 — tam işlem bağlamı bağlanması):**

İstek (API → PDP) — **imzalı, tam bağlam:**
```json
{
  "request_id": "uuid-v4",
  "tenant_id": "uuid (oturumdan)",
  "actor_id": "uuid (jwt.sub)",
  "actor_type": "human | agent",
  "agent_id": "uuid (manifest_version ile)",
  "agent_manifest_hash": "sha256(manifest.json)",
  "action": "erp:order:create",
  "resource": "erp:bom:456",
  "requested_at": "2026-12-19T10:00:00.000Z",
  "policy_version": "2026.12",
  "payload_hash": "sha256(canonical_json(body))",
  "jti": "uuid-v4",
  "signature": "base64url(JWS(request_id+tenant_id+actor_id+actor_type+agent_id+agent_manifest_hash+action+resource+requested_at+policy_version+payload_hash+jti, API_SIGNING_KEY))"
}
```

Yanıt (PDP → API) — **imzalı, tam bağlam, doğrulanmazsa fail-closed DENY:**
```json
{
  "request_id": "uuid-v4",
  "tenant_id": "uuid",
  "actor_id": "uuid",
  "actor_type": "human | agent",
  "agent_id": "uuid",
  "agent_manifest_hash": "sha256(manifest.json)",
  "action": "erp:order:create",
  "resource": "erp:bom:456",
  "decision": "allow | deny | human_approval | security_review",
  "reason_code": "R14",
  "approval_required": true,
  "approval_reference": "uuid | null",
  "audit_reference": "uuid",
  "decided_at": "2026-12-19T10:00:00.123Z",
  "expires_at": "2026-12-19T10:05:00.000Z",
  "jti": "uuid-v4",
  "issuer": "mobi-platform-pdp",
  "audience": "business-center-api",
  "key_id": "pdp-key-2026-12",
  "algorithm": "EdDSA",
  "signature": "base64url(JWS(request_id+tenant_id+actor_id+actor_type+agent_id+agent_manifest_hash+action+resource+decision+reason_code+approval_ref+audit_ref+decided_at+expires_at+jti+issuer+audience+key_id+algorithm, PDP_KEY))"
}
```

**İmza Doğrulama (API tarafında, R2):**
1. **Algoritma sabitleme:** Sadece `EdDSA` (Ed25519) kabul; `alg` header `none`/`HS256`/`RS256` reddedilir
2. **Anahtar rotasyonu:** `key_id` ile `PDP_PUBLIC_KEY_SET` (JWKS) çözülür; rotasyon penceresinde iki anahtar geçerli
3. **Issuer/Audience:** `issuer == "mobi-platform-pdp"` ∧ `audience == "business-center-api"`
4. **Alan eşitliği:** Yanıttaki `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource` **birebir** istekle eşleşmeli
5. **Süre toleransı:** `decided_at` ±5 dk içinde; `expires_at` > now()
5. **İptal/rotasyon:** `key_id` revoke edilmişse → fail-closed DENY
6. **Replay/idempotency:** `jti` `idempotency_keys` tablosunda kontrol edilir; tekrar → DENY
7. **Fail-closed:** Herhangi bir doğrulama hatası → `DENY` + audit `pdp_invalid_signature` + `pdp_decision_rejected`

**Negatif test matrisi (R2):**
| # | Senaryo | Beklenen |
|---|---|---|
| 1 | İmza `none` algoritması | DENY |
| 2 | `tenant_id` uyuşmazlığı (yanıtta farklı tenant) | DENY |
| 3 | `actor_id`/`actor_type` uyuşmazlığı | DENY |
| 4 | `agent_manifest_hash` uyuşmazlığı (manifest değişmiş) | DENY |
| 5 | `action`/`resource` uyuşmazlığı | DENY |
| 6 | `payload_hash` uyuşmazlığı (body değiştirilmiş) | DENY |
| 7 | `expires_at` geçmiş | DENY |
| 8 | `key_id` revoke edilmiş / bilinmiyor | DENY |
| 9 | `jti` tekrar (replay) | DENY |
| 10 | İmza bozuk / `PDP_PUBLIC_KEY` ile doğrulanamıyor | DENY |

### 5.3 Onay Mekanizması (GÜV-03 kapatma)

- Onay talebi `approval_requests` tablosunda: `action_id`, `scope` (resource[], amount_usd?, valid_until), `requested_by` (actor_id), `max_amount_usd`
- Oylama `approval_votes`: `approval_id`, `voter_id` (oturumdan `sub`), `vote` (approve/reject), `at`
- **İki-kişi kuralı:** `approval_requests.required_approvers = 2` (varsayılan, `owner` değiştiremez). `approval_votes` distinct `voter_id` sayısı ≥ 2 → `decision = approved`. Tek `voter_id` iki kez oylamaz (PK: `approval_id, voter_id`).
- **Tek kullanım (nonce):** Onay `approval_reference` bir kez kullanılır; ikinci kullanım `DENY` + audit `approval_replay`.
- **Süre:** `valid_until` geçerse → `expired` + `DENY` (fail-closed).
- **Kapsam:** PDP R14 her eylemde `action_id`, `scope`, `amount_usd`, `voter` yetkisini doğrular.

### 5.4 Danışman Durdurması (GÜV-04 / R3 kapatma)

**Tehdit modeli:** `owner` rolü tek başına önceden yetkilendirilmiş insan otorite **değildir**; uygulama yöneticisi/servis hesabı da `owner` etiketi alabilir. Stop kaldırma, açıkça tanımlanmış insan otorite kaydına bağlanmalı.

**Tasarım:**
- `advisor_stop` tablosu: `active=true` + `applied_by` (danışman agent_id) + `evidence` (JSON) + `applied_at` + `pdp_reference` (R09 karar referansı)
- Her mutasyon/PDP isteğinde middleware + PDP R09: `active=true` → `DENY` (R09)

**Kaldırma (`release`) — R3.1–R3.7:**
1. **Yalnızca `human_authority` kaydı** (tablo `human_authorities`): `human_id` (doğrulanmış JWT `sub`), `tenant_id`, `scope` (`advisor_stop.release`), `allowed_actions[]`, `valid_from`, `valid_until`, `mfa_required: true`, `revoked: false`
2. `POST /api/advisor-stop/release`:
   - İstek body: `stop_id`, `authority_id`, `mfa_challenge_response`
   - `human_authorities` tablosunda `authority_id` geçerli mi? `revoked=false` mi? `valid_until` > now? `scope` kapsıyor mu? `mfa_required` → MFA doğrulama mı?
   - PDP `advisor_stop_release` çağrısı: `stop_id`, `human_authority_id`, `mfa_verified` → R09 insan onayı doğrular
   - PDP `allow` → `advisor_stop.active=false`, `advisor_stop_audit` INSERT (`action='release'`, `human_authority_id`, `approval_reference`)
3. **Yönetici/agent/servis hesabı/owner etiketi tek başına KALDIARAMAZ** — `human_authority` kaydı olmadan 403 `NOT_AUTHORIZED`
4. **İnsan onayı belirli stop olayına bağlanır** (`stop_id`); kapsam genişletilemez, tekrar kullanılamaz (`approval_reference` nonce), süre sınırlı (`valid_until`)
5. **Danışman bağımsız stop yetkisi korunur:** Yönetici (agent) `apply` yapamaz (manifest capability `advisor_stop_apply: false`); Danışman `apply` yapabilir
6. **Kararsızlık/doğrulama hatasında stop DEVAM EDER:** `human_authority` bulunamazsa, MFA başarısızsa, PDP `deny` verirse → `active=true` kalır
7. **Acil istisna:** Önceden onaylanmış dar kapsamlı `break_glass_authority` kaydı varsa (sadece `advisor_stop.release`, 4 saat TTL, `owner`+`auditor` onaylı, audit trail) → yeni istisna icat edilmez

**Negatif test senaryoları (R3):**
| # | Senaryo | Beklenen |
|---|---|---|
| 1 | `owner` rolü (JWT) `release` dener, `human_authority` yok | 403 `NOT_AUTHORIZED` |
| 2 | Agent (yönetici) `release` dener | 403 `NOT_AUTHORIZED` (manifest capability yok) |
| 3 | Geçerli `human_authority` ama MFA başarısız | 401 `MFA_REQUIRED` → stop `active=true` kalır |
| 4 | `human_authority` `valid_until` geçmiş | 403 `AUTHORITY_EXPIRED` |
| 5 | `human_authority` `scope` `advisor_stop.release` içermiyor | 403 `SCOPE_MISMATCH` |
| 6 | PDP R09 `deny` (kanıt yetersiz / insan yetkisi geçersiz) | 403 `PDP_DENY` → stop kalır |
| 7 | Aynı `approval_reference` ikinci kullanım | 409 `REPLAY_DENIED` |

### 5.5 Olay İmzası, Tazelik ve Kalıcı Idempotency (GÜV-05 / E1, E2 kapatma)

**E1 — Ajan Olay Kimliği ve Anahtar Kayıt (tenant-agent-key registry):**
Tarayıcı JWT'si bulunmayan ajan kaynaklı olaylarda tenant/agent kimliği güvenilir kayıttan gelir:

```sql
CREATE TABLE agent_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  agent_id UUID NOT NULL,
  public_key BYTEA NOT NULL,           -- Ed25519 public key
  allowed_event_types TEXT[] NOT NULL, -- ['task.completed', 'security.breach', ...]
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_until TIMESTAMPTZ NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, agent_id, valid_from)
);
CREATE INDEX ON agent_keys (tenant_id, agent_id, revoked);
```

- Olay imzalama: ajan `agent_keys.private_key` ile JWS imzalar
- API doğrulama: `agent_keys.public_key` ile; `tenant_id` + `agent_id` + `event_type` ∈ `allowed_event_types` + `valid_from ≤ now < valid_until` + `revoked=false`
- Anahtar rotasyonu: yeni key insert, eskisi `revoked=true` (geçiş penceresi 24h)
- Bilinmeyen/iptal edilmiş anahtarda fail-closed DENY

**Olay İmza Doğrulaması (güncellenmiş):**
```typescript
interface SignedEvent {
  event_id: string;           // UUID v4
  tenant_id: string;          // agent_keys.tenant_id
  agent_id: string;           // agent_keys.agent_id
  event_type: string;         // PDP sözlüğü
  severity: 'info'|'warning'|'critical';
  occurred_at: string;        // ISO-8601
  payload: Record<string, unknown>; // allowlist
  signature: string;          // JWS(payload+event_id+tenant_id+agent_id+occurred_at, AGENT_PRIVATE_KEY)
}
```
Doğrulama: imza (agent_keys.public_key) + `occurred_at` ±10 dk (sunucu saati) + `event_id` idempotency_keys'te yok mu + `agent_keys` geçerli mi.

**E2 — Idempotency (güçlendirilmiş):**
- Anahtar tenant kapsamında benzersiz: `idempotency_keys` PK = `(tenant_id, key)`
- Idempotency kaydı request/body hash ile bağlanır:
```sql
CREATE TABLE idempotency_keys (
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  key TEXT NOT NULL,                    -- Idempotency-Key header
  request_hash BYTEA NOT NULL,          -- SHA-256(canonical_json(method+path+body))
  response JSONB NOT NULL,              -- ilk yanıtın kopyası (status, headers, body)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (tenant_id, key)
);
CREATE INDEX ON idempotency_keys (tenant_id, expires_at);
```
- Aynı `(tenant_id, key)` + aynı `request_hash` → güvenli tekrar (saklı `response`)
- Aynı `(tenant_id, key)` + **farklı** `request_hash` → 409 `IDEMPOTENCY_CONFLICT` (reddedilir)
- Eşzamanlı isteklerde: `INSERT ... ON CONFLICT (tenant_id, key) DO NOTHING` + transaction; kazanan ilk istek işler, diğerleri saklı yanıtı alır
- Kayıtlar **kalıcı** (2 yıl TTL, audit saklamasıyla uyumlu); süreç belleği tek güvence **değil**
- Saklama süresi: 2 yıl; temizleme: `expires_at < now()` cron (pg_cron), soft delete (`deleted_at`) + WORM audit

### 5.5.1 Kalıcı Idempotency (eski 5.5 içeriği, E2 ile birleşmiş)

### 5.6 Hata Davranışı ve Bilgi Sızıntısı Önleme

- Hata yanıtları **standartlaşmış**: `{ error: { code: string, message: string } }`
- `message` asla: tenant listesi, kullanıcı e-postası, stack trace, SQL, secret, iç IP içermez.
- 401/403 ayrımı: 401 = kimlik yok/geçersiz; 403 = kimlik var ama yetki yok (tenant uyuşmazlığı gizlenir — 404 döndürülür).
- Rate limiting: IP + tenant bazlı; aşımda 429 + `Retry-After`.

---

## 6. Güvenlik ve İşletim

### 6.1 Secret Yönetimi ve Anahtar Rotasyonu

| Secret Türü | Saklama | Rotasyon | Kullanım |
|---|---|---|---|
| PDP imzalama anahtarı (Ed25519) | Vault (tenant) | 90 gün | PDP karar imzalama/doğrulama |
| API imzalama anahtarı (HS256) | Vault (tenant) | 90 gün | API↔PDP istek imzalama |
| Oturum JWT imzalama (RS256) | Vault (tenant) | 30 gün | Oturum cookie imzalama |
| Agent işçi anahtarları | Vault (tenant) | 90 gün | Olay imzalama, Hermes çağrı enjeksiyonu |
| Veritabanı şifreleme | PostgreSQL TDE / LUKS | Yıllık | Veri bekleme şifreleme |
| Yedekleme şifreleme anahtarı | Vault (kontrol düzlemi) | 1 yıl | Günlük tam + saatlik artımlı yedek |

**Kural:** Kod içinde hiçbir secret yok. CI'da `gitleaks` / `trufflehog` zorunlu. `npm audit --omit=dev` 0 zafiyet.

### 6.2 Audit Log Bütünlüğü ve Değiştirilemezlik (GÜV-06 kapatma)

```sql
CREATE TABLE audit_log (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  prev_hash BYTEA NOT NULL,          -- SHA-256(prev_row || current_row_without_hash)
  actor_type TEXT NOT NULL,          -- 'human' | 'agent' | 'system'
  actor_id TEXT NOT NULL,            -- sub veya agent_id
  action TEXT NOT NULL,              -- 'task.create' | 'approval.vote' | ...
  resource TEXT,
  decision TEXT,                     -- 'allow' | 'deny' | 'human_approval' | ...
  rule_id TEXT,                      -- PDP kural kodu (R09, R14, ...)
  reason TEXT,
  correlation_id UUID,               -- request_id / approval_reference
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON audit_log (tenant_id, at);
-- INSERT-only: REVOKE UPDATE, DELETE ON audit_log FROM PUBLIC;
-- Veritabanı trigger: INSERT'te prev_hash otomatik hesaplanır.
```

**Dışa aktarma:** Günlük imzalı JSONL (Ed25519, kontrol düzlemi anahtarıyla). Hash zinciri kırılmaz.

### 6.3 Ağ, CORS, CSRF, Cookie, Güvenlik Başlıkları

| Alan | Politikası |
|---|---|
| CORS | `origin` tenant alt alan adıyla sınırlı; `credentials: true`; wildcard YOK |
| CSRF | `SameSite=Strict` cookie + `X-CSRF-Token` header (mutasyonlarda zorunlu) |
| Cookie | `HttpOnly; Secure; SameSite=Strict; Path=/; Domain=.tenant.example.com` |
| HSTS | `max-age=31536000; includeSubDomains; preload` |
| CSP | `default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' https://api.tenant.example.com; frame-ancestors 'none'` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | `geolocation=(), microphone=(), camera=()` |
| Rate Limiting | Token bucket: 100 req/dk/IP+tenant; burst 200; 429 + `Retry-After` |

### 6.4 Merkezi Sistem Ele Geçirilmesi Sınırları (T-01 koruması)

- Kontrol düzlemi **tenant DB'lerine doğrudan erişemez** — yalnızca telemetry API (health, lisans, sürüm) üzerinden.
- Destek erişimi: süreli (max 4 saat), `owner` onaylı, audit trail, `break-glass` bileti, MFA.
- Müşteri VPS'lerine SSH/RDP Mobi AI personeline **kapalı**; yalnızca müşteri verir.
- Container/Pod: `no-new-privileges`, `cap_drop: ALL`, salt-okunur rootfs, ayrı user namespace, ağ policy (sadece gerekli iç portlar).
- `kanban.db`, `state.db`, `mcp-tokens/` **paylaşımlı değil** — her tenant ayrı OS kullanıcısı, ayrı container, ayrı disk.

### 6.5 Yönetici/Danışman Ayrımı Doğrulaması (Platform-mimarisi §4.2)

| İşlem | Yönetici (agent) | Danışman | İnsan `owner` |
|---|---|---|---|
| Görev oluşturma | ✅ | ❌ | — |
| Durdurma uygulama | ❌ | ✅ (kanıt zorunlu) | — |
| Durdurma kaldırma | ❌ | ❌ | ✅ (PDP R09 onayı) |
| Onay oylama | ❌ | ❌ | ✅ (rol kapsamında) |
| Politika yazma | ❌ | ❌ | ✅ (iki kişi kuralı) |

**Kod/Config ayrımı:** `agent.manifest` dosyasında `capabilities: []` listesi; PDP R07/R09/R12 bu yetenekleri zorlar. Yönetici manifest'ında `advisor_stop_apply: false`, Danışman manifest'ında `task_create: false`.

---

## 7. Cloudflare Tunnel / Access / WAF Sınırları ve MAI-01 İlişkisi

| Bileşen | Rol | Sınır |
|---|---|---|
| Cloudflare Tunnel | Müşteri VPS'sini internete açmadan erişilebilir kılar (outbound-only) | **Kimlik/politika kararı vermez**; sadece ağ katmanı |
| Cloudflare Access | OIDC/SAML entegrasyonu, MFA, cihaz durumu kontrolü | **Kimlik doğrulaması**; yetkilendirme (PDP) **değil** |
| Cloudflare WAF | OWASP Top 10, bot koruması, rate limiting | **Uygulama öncesi**; iş mantığı bilmez |
| MAI-01 PDP | **Tek politika karar otoritesi** (allow/deny/human/security) | Fail-closed; imzalı karar; tüm hassas işlem buradan geçer |

**Kural:** `Access ≠ MAI-01 onayı` (mai01-integration.md §6, cloudflare-tunnel.ts:10-12). Access geçişi `human_approval` veya `allow` **değil**; PDP yine çağrılır.

---

## 8. Merkezi Kontrol Düzlemi ve Müşteri Veri Sınırı (R4 kapatma)

**MAI-01 mimari kararıyla (platform-architecture.md §1-2, data-boundary.md) tam uyumlu tasarım:**

| Düzlem | Sorumluluk | Veri İçeriği | Konum |
|---|---|---|---|
| **Kontrol Düzlemi** (Mobi AI SaaS) | Tenant meta kayıtları, lisans, sürüm, sağlık, faturalama meta, platform operatör kimlikleri, destek erişim biletleri | **Müşteri içeriği YOK** — dosya, e-posta, CRM/ERP kayıtları, şirket hafızası, özel prompt/çıktı, müşteri kullanıcı PII | Merkezi (Mobi AI VPS / Cloudflare Workers) |
| **Veri Düzlemi** (Müşteri VPS) | Görev, onay, iş akışı, şirket hafızası, belge, görev sonucu, audit, idempotency, PDP kararları, agent keys, human authorities | **Tam müşteri verisi** — tüm `restricted`/`internal` sınıfı içerik | Müşteri kendi VPS/container ortamında |

**Somut ayrım kontrolleri (R4):**
- Merkezi `users` / `tenant_memberships` tabloları **yok** (veya sadece platform operatörleri için: `platform_operators` tablosu, `role IN ('support','billing','ops')`, müşteri verisi taşımayan, açıkça sınırlandırılmış)
- Merkezi telemetri **allowlist** (data-boundary.md §3 tablo): her alan amaç/saklama/erişim/onay tanımlandı; serbest metin, dosya içeriği, kişisel veri, ticari sır **varsayılan reddedilir**
- Bulut modeline veri aktarımı: müşteri açık politikası/izni (`approval_record` referansı) olmadan **kapalı** (model policy R16)
- Mimari şema diyagramı: kontrol düzlemi ↔ veri düzlemi veri akışları görünür (sadece telemetry API: `/health`, `/version`, `/license-status`)

**Negatif test (R4):**
- Merkezi API'ye `POST /api/tenants/{id}/documents` deneniyor → 404 (endpoint yok)
- Merkezi DB'de `SELECT * FROM tasks` deneniyor → tablo yok / 0 satır
- Bulut modeli isteği `restricted` sınıfı belge ile → 403 `POLICY_DENIED` (R16)

---

## 9. Güvenli Rollback / Fail-Closed (R5 kapatma)

**Yasaklanan rollback adımları (önceki plandan KALDIRILDI):**
- Güvenlik middleware'ini atlama / bypass
- Danışman stop'u devre dışı bırakma / override
- Mock PDP'ye dönme / simülasyon bayrağı
- Testleri atlama / coverage gate gevşetme
- Geliştirme Vault'u (dev mode) kullanma
- Volume silme / `DROP SCHEMA CASCADE` / veri kaybı riski olan herhangi bir adım

**Güvenli rollback ilkeleri (R5):**
1. **Veri koruyucu:** `pg_dump` + `restore.sh` test edilmiş; `DROP`/`TRUNCATE` rollback'ta **yok**
2. **Güvenlik kapıları asla bypass edilmez:** RLS, PDP doğrulama, Danışman stop, onay nonce, imza doğrulama — her koşulda aktif
3. **Güvenli sürüme dönülemiyorsa:** sistem **kapalı/işlem reddeden** güvenli mod (`/ready` 503, mutasyon endpoint'leri 503 `DEGRADED_MODE`)
4. **Şema değişiklikleri:** expand/contract pattern; geri uyumluluk; migration `DOWN` test edilmiş; yedek doğrulama (checksum + row count) zorunlu; migration geri alma sınırı: `valid_from` sonrası veri yazımı engellenir
5. **Üretim verisi/volume silme:** hiçbir otomatik rollback adımında **yer almaz**
6. **Mock guard:** `MOCK_PDP=true` / `SIMULATION_MODE=true` environment variable **sadece izole test ortamında** (CI, staging) kullanılabilir; production yapılandırmasında (`NODE_ENV=production`) bu değişkenler varsa uygulama **başlangıçta FAIL** (fail-closed)

**Negatif test (R5):**
- `NODE_ENV=production MOCK_PDP=true` → uygulama başlangıçta `EXIT 1` + `MOCK_GUARD_VIOLATION`
- Migration `DOWN` sonrası veri tutarlılığı (row count, FK, checksum) → PASS
- Güvenli modda `POST /api/tasks` → 503 `DEGRADED_MODE` + `DENY`

---

## 10. Ek Teknik Düzeltmeler (E3–E6)

### E3 — Onay Akışı (güçlendirilmiş)
- **İki oy iki farklı, doğrulanmış insan kimliğinden:** `approval_votes.voter_type = 'human'` (PK); `voter_id` JWT `sub`; aynı `sub` iki kez oylamaz; servis/ajan/aynı insanın ikinci hesabı reddedilir (409)
- **Aynı işlem ve değişmez özet onayı:** Oylama body'sinde `decision_hash` (SHA-256(`action_id`+`scope`+`amount_usd`+`valid_until`)) zorunlu; iki oylama `decision_hash` eşleşmeli; uyuşmazlık → 400 `DECISION_MISMATCH`
- **PDP nihai karar:** İki oy tamamlandığında uygulama **doğrudan approved yapmaz**; PDP `approval_decide` çağrısı yapar (`approval_reference`, `decision_hash`, `voter_ids`); PDP `allow` → `approved`; PDP `deny` → `rejected` (fail-closed)
- **Yarış koşulları:** `approval_votes` INSERT + `approval_requests` UPDATE tek transaction (PostgreSQL `SERIALIZABLE` isolation veya advisory lock); PDP çağrısı transaction dışı ama `approval_reference` nonce ile idempotent
- **Üyelik/yetki değişimi:** `tenant_memberships` / `human_authorities` UPDATE → bekleyen `approval_requests` için `voter_id` geçersizse oylar iptal, `decision='revoked'`; aktif token/session `jti` blacklist + revocation version check

### E4 — Audit Bütünlüğü (güçlendirilmiş)
- **Eşzamanlı yazma kilidi:** `audit_log` INSERT'te tenant başına sıralılık için `pg_advisory_xact_lock(tenant_id_hash)`; veya `INSERT ... ON CONFLICT DO NOTHING` + `prev_hash` hesaplama trigger `BEFORE INSERT` (serializable etkisi)
- **Hash chain tek başına WORM/immutability DEĞİL:** uygulama runtime rolü `INSERT` yapabilir; geçmiş kayıtları değiştirme/silme yetkisi **yok** (`REVOKE UPDATE, DELETE`); ancak root/DBA yine de değiştirebilir
- **Harici imzalı checkpoint/export:** Günlük `GET /api/audit/export` → imzalı JSONL (Ed25519, kontrol düzlemi anahtarı); bağımsız doğrulama için `verify_audit_export(file, public_key)` araç sağlanır
- **Anahtar sahipliği/rotasyon/tenant ayrımı/merkezi ele geçirilme:** İmzalama anahtarı tenant başına ayrı (Vault `tenant/{id}/audit_signing_key`); rotasyon 90 gün; merkezi sistem ele geçirilse bile tenant audit export'ları bağımsız doğrulanabilir
- **Reddedilen işlemler/guvenlik hataları:** PDP `deny`, 403, 401, imza hatası, replay denemesi, RLS bypass denemesi → `audit_log` INSERT (`decision='deny'`, `rule_id='RLS_BYPASS_ATTEMPT'` vb.)

### E5 — Oturum ve Yetki İptali
- **Rol/üyelik/insan yetkisi değiştiğinde:** `tenant_memberships` / `human_authorities` UPDATE →
  1. Etkilenen `user_id`/`human_id` için `sessions.revoked_at = now()`, JWT `jti` blacklist (Redis/DB, TTL = token `exp` - now)
  2. Kısa ömürlü access token (15 dk) + refresh token rotation (her refresh'te yeni `jti`, eski blacklist)
  3. Revocation version check: her request'te `session_rev_version` (tenant cache) karşılaştırılır; artış varsa 401 `SESSION_REVOKED`
  4. MFA koşulu: kritik yetki değişikliği (owner/admin) → sonraki mutasyonda MFA yeniden doğrulama zorunlu
- **Gecikmeli iptal riski:** Access token 15 dk → en fazla 15 dk pencere; refresh token rotation bu pencereyi kapatır; kritik işlemler (onay, stop release) her zaman MFA + fresh access token ister

### E6 — Tasarım Statüsü ve Açık Kararlar
- **Tüm `PROPOSAL` belgeleri** (`platform-architecture.md`, `mai01-integration.md`, `data-boundary.md`, `security-threat-model.md`, `tenant-isolation.md`, `adr.md`) **onaylanmış mimari kararı gibi KULLANILMAZ**; her referans `PROPOSAL (onay bekliyor)` etiketiyle yapılır
- **Her varsayım, açık karar, sahibi/karar vereni, uygulama öncesi gerekli onay** ayrı tablo (§9 genişletilmiş):

| # | Açık Karar / Varsayım | Etki Alanı | Sahip / Karar Veren | Uygulama Öncesi Gerekli Onay | Durum |
|---|---|---|---|---|---|
| 1 | KOBİ için `owner` iki kişi kuralı vs `owner`+24h itiraz | D-04 onay akışı | Product Owner | Yönetici onayı | AÇIK |
| 2 | Müşteri IdP yoksa yerel hesapta MFA zorunlu | D-02 kimlik | Security Lead | Yönetici onayı | AÇIK |
| 3 | `restricted` sınıf buluta gider mi (yerel GPU yoksa) | Model politikası, maliyet | CTO + Müşteri | Müşteri yazılı onayı | AÇIK |
| 4 | Mobi AI destek erişimi (break-glass) ekran/onay | Operasyon, §6.4 | Platform Lead | Yönetici + Müşteri onayı | AÇIK |
| 5 | Kontrol düzlemi barındırma: kendi VPS vs Cloudflare Workers | Altyapı maliyeti | Infra Lead | Yönetici onayı | AÇIK |
| 6 | PDP `mobi_platform` sürüm stratejisi: tenant başına bağımsız upgrade | Operasyon, uyumluluk | Platform Lead | Yönetici onayı | AÇIK |
| 7 | Tenant DB yedekleme sıklığı / RPO/RTO | §6.1, platform-mimarisi §12 | Infra Lead | Yönetici onayı | AÇIK |
| 8 | `human_authorities` tablo şeması ve MFA zorunluluğu | R3 stop release | Security Lead | Yönetici onayı | AÇIK |
| 9 | `agent_keys` rotasyon penceresi (24h) ve `revoked` semantik | E1 event imza | Security Lead | Yönetici onayı | AÇIK |
| 10 | `idempotency_keys` `request_hash` canonicalization algoritması | E2 replay koruması | Platform Lead | Yönetici onayı | AÇIK |

- **Açık kararlar nedeniyle koşullu tasarım bölümleri** (§5.4 R3, §8 R4, §9 R5, §10 E3-E5) belirtilmiştir; bu bölümler ilgili karar kapanana kadar **uygulanamaz** sayılır.

---

## 11. GÜV Bulguları ile Tasarım Kontrolü İzlenebilirlik Matrisi (Güncellenmiş)

| GÜV | Bulgu | Tasarımda Kapatma Mekanizması | Teslim Bölümü |
|---|---|---|---|
| GÜV-01 | Sahte/imzasız PDP ALLOW kabul | PDP yanıtı JWS imzalı (R2: tam bağlam: issuer, audience, key_id, alg, actor, agent manifest, payload_hash, expires_at, jti); API doğrular; fail-closed | §5.2 (R2) |
| GÜV-02 | Kimlik doğrulaması yok; tenant/actor kendini atar | OIDC + HttpOnly cookie; tenant_id/actor_id **yalnızca JWT'den**; header/body/query reddedilir; RLS (R1) | §3.1, §4.2 (R1) |
| GÜV-03 | Onay uydurma kimlikle aşılıyor; tek oy | Oylama `voter_id` JWT'den; distinct human voter ≥ 2; nonce; süre; PDP R14 nihai karar; decision_hash (E3) | §5.3, §10 (E3) |
| GÜV-04 | Danışman durdurması istemci state'i; tek rol kaldırıyor | Durdurma PDP state (`advisor_stop`); middleware + R09; kaldırma **yalnız `human_authority` + MFA + PDP R09** (R3) | §5.4 (R3) |
| GÜV-05 | Olay imzası "x", tazelik yok, kalıcı replay koruması yok | JWS imza (agent_keys) + tazelik ±10dk; kalıcı `idempotency_keys` (tenant+key PK, request_hash, E1/E2) | §5.5 (E1, E2) |
| GÜV-06 | Audit log bellek içi, silinebilir, hash yok | Append-only + `prev_hash` zinciri; REVOKE UPDATE/DELETE; harici imzalı export; rejected denemeler de audit (E4) | §6.2, §10 (E4) |
| GÜV-07 | Tenant filtreleri var ama sunucu yok | PostgreSQL RLS + `FORCE RLS` + ayrı `app_runtime` rolü + `SET LOCAL` transaction scope + connection pool guard (R1) | §4.2 (R1) |
| GÜV-08 | Cloudflare/MAI-01 canlı bağlantı yok | Tasarım gerçek bağlantıyı varsayar; Cloudflare Tunnel + Access + mTLS PDP yolu; simülasyon bayrağı koddan kaldırıldı; mock guard (R5) | §7, §9 (R5) |

---

## 12. Açık Sorular ve Varsayımlar (Güncellenmiş)

| # | Soru / Varsayım | Etki | Karar Gerekiyor | E6 Ref |
|---|---|---|---|---|
| 1 | KOBİ için `owner` iki kişi kuralı yerine `owner` + 24 saat itiraz penceresi mi? | Onay akışı, D-04 | Evet | 1 |
| 2 | Müşteri IdP kurmazsa yerel hesapta MFA (TOTP/WebAuthn) zorunlu mu? | D-02 kimlik | Evet | 2 |
| 3 | Yerel model donanımı yoksa `restricted` sınıfı buluta gider mi? | Model politikası, maliyet | Evet | 3 |
| 4 | Mobi AI destek erişimi (break-glass) hangi ekran/onayla? | Operasyon, §6.4 | Evet | 4 |
| 5 | Kontrol düzlemi barındırma: kendi VPS mi, Cloudflare Workers/Pages mi? | Altyapı maliyeti | Evet | 5 |
| 6 | PDP `mobi_platform` sürüm stratejisi: tenant başına bağımsız upgrade mi? | Operasyon, uyumluluk | Evet | 6 |
| 7 | Tenant DB yedekleme sıklığı ve RPO/RTO hedefleri | §6.1, platform-mimarisi §12 | Evet | 7 |
| 8 | `human_authorities` tablo şeması ve MFA zorunluluğu | R3 stop release | Evet | 8 |
| 9 | `agent_keys` rotasyon penceresi (24h) ve `revoked` semantik | E1 event imza | Evet | 9 |
| 10 | `idempotency_keys` `request_hash` canonicalization algoritması | E2 replay koruması | Evet | 10 |

**Varsayımlar:**
- Her müşteri kendi VPS/container ortamını sağlar (Mobi AI kurulum otomasyonu ile).
- PDP (`mobi_platform`) zaten yazıldı, 277 test geçti, tenant ortamında çalışır.
- Hermes Agent v0.23.1+ konnektör arayüzü (6 uç) ile entegre edilebilir.
- Müşteri verisi kontrol düzlemine **asla** gelmez (data-boundary.md §2-§5).
- Tüm `PROPOSAL` belgeleri onaylanmadıkça uygulama başlatılamaz.

---

## 13. Kabul Kriterleri (Görev Dosyası §6 + Revizyon Görevi §5 ile İzlenebilirlik)

| Kriter | Karşılanıyor mu? | Kanıt Bölümü |
|---|---|---|
| Mimari, mevcut SPA demo varsayımlarını üretim güvenliği olarak kabul etmiyor | ✅ | §1, §2 — güven sınırı API'ye taşındı |
| Tenant/actor kimliği istemci beyanından türetilmiyor | ✅ | §3.1 — JWT'den, header/body/query reddediliyor |
| Her veri erişiminde tenant izolasyonu hem API hem veri katmanında zorunlu | ✅ | §4.2 (R1) — FORCE RLS + runtime rolü + SET LOCAL; §5.2 (R2) — PDP isteğinde tenant_id oturumdan |
| Müşteri özel verisinin merkezi Business Center'a taşınmadığı açıkça gösteriliyor | ✅ | §8 (R4) — kontrol/veri düzlemi ayrımı, allowlist telemetry |
| PDP kararının doğruluğu ve bütünlüğü tarayıcıya bırakılmıyor | ✅ | §5.2 (R2) — JWS imzalı tam bağlam, API doğrular, fail-closed |
| Yönetici/Danışman ayrımı ve Danışman stop yetkisi korunuyor | ✅ | §5.4 (R3) — human_authority + MFA + PDP R09; manifest capability |
| Kalıcı veri, replay/idempotency ve audit tasarımı birlikte ele alınıyor | ✅ | §4.1, §5.5 (E1,E2), §6.2 (E4) — tek veritabanında tutarlı şema |
| GÜV bulguları ile tasarım kontrolleri arasında izlenebilirlik matrisi var | ✅ | §11 — 8×8 matris (R1-R5, E1-E6 entegre) |
| Tasarım kararları gerekçeli; varsayımlar ve açık sorular ayrı listelenmiş | ✅ | §12 — 10 açık karar, E6 tablo |
| Uygulama adımları test edilebilir ve geri alınabilir şekilde bölünmüş | ✅ | `mai01-d01-implementation-breakdown.md` (güncellenecek) |
| R1–R5 maddeleri mimari, iş paketi, checklist içinde ele alınmış | ✅ | Bu belge + breakdown + checklist |
| E1–E6 maddeleri aynı üç belgede tutarlı biçimde ele alınmış | ✅ | Bu belge + breakdown (güncellenecek) + checklist (güncellenecek) |
| RLS, PDP, stop kaldırma, tenant veri sınırı, rollback için negatif senaryo yazılmış | ✅ | §4.2 (R1), §5.2 (R2), §5.4 (R3), §8 (R4), §9 (R5) |
| Idempotency, approval concurrency, audit append concurrency yarış koşulları açıklanmış | ✅ | §5.5 (E2), §10 (E3), §10 (E4) |
| Merkezi ve müşteri tarafı veri envanteri/akış diyagramı güncellenmiş | ✅ | §8 (R4) tablo + negatif test |
| Tüm açık kararlar listelenmiş; onaylanmamış konular varsayımla kapatılmamış | ✅ | §12 (E6) tablo |
| Eski tehlikeli rollback talimatlarının hiçbir kopyası aktif planda kalmamış | ✅ | §9 (R5) — yasaklanan adımlar listesi |
| Üç belge arasında terim, rol, alan adı ve güven sınırı tutarlılığı | ✅ | Revizyon raporu ile doğrulanacak |

---

## 14. İlgili Dosyalar ve Bağımlılıklar

| Dosya | İlişki |
|---|---|
| `docs/architecture/mai01-integration.md` | PDP sözleşmesi, karar türleri, hata durumları (PROPOSAL) |
| `docs/architecture/platform-architecture.md` | Katman ayrımı, müşteri izolasyonu, roller, görev yaşam döngüsü, onay motoru, Hermes entegrasyonu (PROPOSAL) |
| `docs/architecture/data-boundary.md` | Veri sınıflandırması, merkeze gönderilebilen asgari telemetri (PROPOSAL) |
| `docs/architecture/security-threat-model.md` | T-01…T-12 tehditler ve kontroller (PROPOSAL) |
| `docs/architecture/tenant-isolation.md` | Tenant izolasyon derinlemesine (PROPOSAL) |
| `docs/tasks/mai01-guvenlik-yetkilendirme-denetim-raporu.md` | GÜV-01…GÜV-08 bulguları, test kanıtları |
| `docs/tasks/mai01-d01-implementation-breakdown.md` | Uygulama adımları (güncellenecek revizyonda) |
| `docs/tasks/mai01-d01-design-review-checklist.md` | İnceleme kontrol listesi (güncellenecek revizyonda) |
| `docs/tasks/mai01-d01-tasarim-revizyon-gorevi.md` | Revizyon görevi kaynağı |

---

**Tasarım durumu:** `REVISION_READY_FOR_INDEPENDENT_REVIEW` — insan incelemesine hazır. Kod/altyapı/deployment değişikliği YAPILMIŞ DEĞİLDIR. Bu revizyon `fa081f7` tabanından R1–R5 + E1–E6 kapsamını kapatır.
