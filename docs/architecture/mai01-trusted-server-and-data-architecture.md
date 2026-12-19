# MAI-01 D-01 — Güvenilir Sunucu Katmanı ve Kalıcı Veri Mimarisi

**Aşama:** D-01 Tasarım · **Durum:** `DESIGN_READY_FOR_REVIEW` · **Tarih:** 2026-12-19
**Kaynak görev:** `docs/tasks/mai01-d01-guvenilir-sunucu-mimarisi-tasarim-gorevi.md`
**İzlenebilirlik:** GÜV-01…GÜV-08 (güvenlik denetim raporu) → bu tasarımın kapatma mekanizmaları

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

### 4.2 Tenant İzolasyon Mekanizması (GÜV-07 kapatma)

```sql
-- Her tablo için RLS politikası (örnek)
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY tasks_tenant_isolation ON tasks
  USING (tenant_id = current_setting('app.current_tenant')::uuid)
  WITH CHECK (tenant_id = current_setting('app.current_tenant')::uuid);

-- Middleware her request'te SET LOCAL app.current_tenant = '<tenant_id_from_jwt>';
-- Uygulama kodu tenant_id yazmaz; DB reddeder (WITH CHECK).
```

**Kabul kriteri:** SQL enjeksiyonu veya ORM bypass denemesi bile RLS ihlal edemez; `pg_policies` testi CI'da.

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

**PDP İstek/İmzalı Yanıt Sözleşmesi (mai01-integration.md §3 + §5 genişletilmiş):**

İstek (API → PDP):
```json
{
  "request_id": "uuid-v4",
  "tenant_id": "uuid (oturumdan)",
  "agent_id": "uuid (manifest_version ile)",
  "action": "erp:order:create",
  "resource": "erp:bom:456",
  "requested_at": "2026-12-19T10:00:00.000Z",
  "policy_version": "2026.12",
  "signature": "base64url(JWS(request_id+agent_id+policy_version, API_KEY))"
}
```

Yanıt (PDP → API) — **imzalı, doğrulanmazsa fail-closed DENY:**
```json
{
  "request_id": "uuid-v4",
  "decision": "allow | deny | human_approval | security_review",
  "reason_code": "R14",
  "approval_required": true,
  "approval_reference": "uuid | null",
  "audit_reference": "uuid",
  "decided_at": "2026-12-19T10:00:00.123Z",
  "signature": "base64url(JWS(decision+reason_code+approval_ref+audit_ref+decided_at+request_id, PDP_KEY))"
}
```

**GÜV-01 kapatma:** API imzayı `PDP_PUBLIC_KEY` ile doğrular; `request_id` eşleşir mi, `tenant_id` oturumla eşleşir mi, `decided_at` ±5 dk içinde mi kontrol eder. Doğrulama hatası → `DENY` + audit `pdp_invalid_signature`.

### 5.3 Onay Mekanizması (GÜV-03 kapatma)

- Onay talebi `approval_requests` tablosunda: `action_id`, `scope` (resource[], amount_usd?, valid_until), `requested_by` (actor_id), `max_amount_usd`
- Oylama `approval_votes`: `approval_id`, `voter_id` (oturumdan `sub`), `vote` (approve/reject), `at`
- **İki-kişi kuralı:** `approval_requests.required_approvers = 2` (varsayılan, `owner` değiştiremez). `approval_votes` distinct `voter_id` sayısı ≥ 2 → `decision = approved`. Tek `voter_id` iki kez oylamaz (PK: `approval_id, voter_id`).
- **Tek kullanım (nonce):** Onay `approval_reference` bir kez kullanılır; ikinci kullanım `DENY` + audit `approval_replay`.
- **Süre:** `valid_until` geçerse → `expired` + `DENY` (fail-closed).
- **Kapsam:** PDP R14 her eylemde `action_id`, `scope`, `amount_usd`, `voter` yetkisini doğrular.

### 5.4 Danışman Durdurması (GÜV-04 kapatma)

- `POST /api/advisor-stop/apply` → PDP R09: danışman kimliği doğrulanır, kanıt (`evidence`) istenir → `advisor_stop` tablosuna `active=true` yazılır.
- Her mutasyon/PDP isteğinde `advisor_stop.active` kontrol edilir; `true` ise `DENY` (R09).
- `POST /api/advisor-stop/release` → **yalnız `owner` rolü** + PDP onayı (R09 insan onayı doğrulaması) → `active=false` + `advisor_stop_audit` kaydı.
- Yönetici (agent) tek başına kaldıramaz — API endpoint'i `owner` rolü kontrolü yapar, PDP R09 bunu zorunlu kılar.

### 5.5 Olay İmzası, Tazelik ve Kalıcı Idempotency (GÜV-05 kapatma)

**Olay İmza Doğrulaması:**
```typescript
// EventApi → PDP/EventIngest
interface SignedEvent {
  event_id: string;           // UUID v4
  tenant_id: string;          // oturumdan
  agent_id: string;           // manifest_version ile
  event_type: string;         // PDP sözlüğü
  severity: 'info'|'warning'|'critical';
  occurred_at: string;        // ISO-8601
  payload: Record<string, unknown>; // allowlist (event-api.ts:81-97)
  signature: string;          // JWS(payload+event_id+tenant_id+agent_id+occurred_at, AGENT_KEY)
}
```
Doğrulama: imza + `occurred_at` ±10 dk (sunucu saati) + `event_id` idempotency_keys'te yok mu.

**Kalıcı Idempotency:**
```sql
CREATE TABLE idempotency_keys (
  key TEXT PRIMARY KEY,           -- request_id veya event_id
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  response JSONB NOT NULL,        -- ilk yanıtın kopyası
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX ON idempotency_keys (tenant_id, expires_at);
```
- Tüm mutasyon uç noktaları `Idempotency-Key` header'ı **zorunlu** kılar (GET hariç).
- Aynı key tekrar gelirse saklı `response` döndürülür (2xx/4xx/5xx fark etmez).
- TTL: 2 yıl (audit saklamasıyla uyumlu). `expires_at` geçmişse yeni istek kabul edilir.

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

## 8. GÜV Bulguları ile Tasarım Kontrolü İzlenebilirlik Matrisi

| GÜV | Bulgu | Tasarımda Kapatma Mekanizması | Teslim Bölümü |
|---|---|---|---|
| GÜV-01 | Sahte/imzasız PDP ALLOW kabul | PDP yanıtı JWS imzalı; API `PDP_PUBLIC_KEY` ile doğrular; doğrulama hatası → fail-closed DENY | §5.2, §5.6 |
| GÜV-02 | Kimlik doğrulaması yok; tenant/actor kendini atar | OIDC + HttpOnly cookie; tenant_id/actor_id **yalnızca JWT'den**; header/body/query reddedilir; RLS zorunlu | §3.1, §4.2 |
| GÜV-03 | Onay uydurma kimlikle aşılıyor; tek oy | Oylama `voter_id` oturumdan; distinct voter sayısı ≥ 2; nonce (approval_reference tek kullanım); süre geçerliliği; PDP R14 kapsam doğrulaması | §5.3 |
| GÜV-04 | Danışman durdurması istemci state'i; tek rol kaldırıyor | Durdurma PDP state'inde (`advisor_stop` tablosu); her mutasyonda R09 kontrolü; kaldırma yalnız `owner` + PDP onayı | §5.4 |
| GÜV-05 | Olay imzası "x", tazelik yok, kalıcı replay koruması yok | JWS imza + `occurred_at` ±10 dk; `idempotency_keys` tablosu (2 yıl TTL, PK=key) | §5.5 |
| GÜV-06 | Audit log bellek içi, silinebilir, hash yok | Append-only `audit_log` + `prev_hash` zinciri; REVOKE UPDATE/DELETE; imzalı JSONL dışa aktarım | §6.2 |
| GÜV-07 | Tenant filtreleri var ama sunucu yok | PostgreSQL RLS (`tenant_id = current_setting('app.current_tenant')`); middleware SET LOCAL; ORM bypass da engellenir | §4.2 |
| GÜV-08 | Cloudflare/MAI-01 canlı bağlantı yok | Tasarım gerçek bağlantıyı varsayar; Cloudflare Tunnel + Access + mTLS PDP yolunu tanımlar; simülasyon bayrağı koddan kaldırılır | §7, §5.2 |

---

## 9. Açık Sorular ve Varsayımlar

| # | Soru / Varsayım | Etki | Karar Gerekiyor |
|---|---|---|---|
| 1 | KOBİ için `owner` iki kişi kuralı yerine `owner` + 24 saat itiraz penceresi mi? | Onay akışı, D-04 | Evet (platform-mimarisi §14.1) |
| 2 | Müşteri IdP kurmazsa yerel hesapta MFA (TOTP/WebAuthn) zorunlu mu? | D-02 kimlik | Evet (platform-mimarisi §14.2) |
| 3 | Yerel model donanımı yoksa `restricted` sınıfı buluta gider mi? | Model politikası, maliyet | Evet (platform-mimarisi §14.3) |
| 4 | Mobi AI destek erişimi (break-glass) hangi ekran/onayla? | Operasyon, D-01 §6.4 | Evet (platform-mimarisi §14.4) |
| 5 | Kontrol düzlemi barındırma: kendi VPS mi, Cloudflare Workers/Pages mi? | Altyapı maliyeti, D-08 | Evet (platform-mimarisi §14.6) |
| 6 | PDP `mobi_platform` sürüm stratejisi: tenant başına bağımsız upgrade mi? | Operasyon, uyumluluk | Evet |
| 7 | Tenant DB yedekleme sıklığı ve RPO/RTO hedefleri | §6.1, platform-mimarisi §12 | Evet |

**Varsayımlar:**
- Her müşteri kendi VPS/container ortamını sağlar (Mobi AI kurulum otomasyonu ile).
- PDP (`mobi_platform`) zaten yazıldı, 277 test geçti, tenant ortamında çalışır.
- Hermes Agent v0.23.1+ konnektör arayüzü (6 uç) ile entegre edilebilir.
- Müşteri verisi kontrol düzlemine **asla** gelmez (data-boundary.md §2-§5).

---

## 10. Kabul Kriterleri (Görev Dosyası §6 ile İzlenebilirlik)

| Kriter | Karşılanıyor mu? | Kanıt Bölümü |
|---|---|---|
| Mimari, mevcut SPA demo varsayımlarını üretim güvenliği olarak kabul etmiyor | ✅ | §1, §2 — güven sınırı API'ye taşındı |
| Tenant/actor kimliği istemci beyanından türetilmiyor | ✅ | §3.1 — JWT'den, header/body/query reddediliyor |
| Her veri erişiminde tenant izolasyonu hem API hem veri katmanında zorunlu | ✅ | §4.2 — RLS + middleware; §5.2 — PDP isteğinde tenant_id oturumdan |
| Müşteri özel verisinin merkezi Business Center'a taşınmadığı açıkça gösteriliyor | ✅ | §2, §4.1, data-boundary.md — sadece telemetry sınıfı merkeze |
| PDP kararının doğruluğu ve bütünlüğü tarayıcıya bırakılmıyor | ✅ | §5.2 — JWS imzalı karar, API doğrular, fail-closed |
| Yönetici/Danışman ayrımı ve Danışman stop yetkisi korunuyor | ✅ | §5.4, §6.5 — PDP R09, API endpoint rol kontrolü |
| Kalıcı veri, replay/idempotency ve audit tasarımı birlikte ele alınıyor | ✅ | §4.1, §5.5, §6.2 — tek veritabanında tutarlı şema |
| GÜV bulguları ile tasarım kontrolleri arasında izlenebilirlik matrisi var | ✅ | §8 — 8×8 matris |
| Tasarım kararları gerekçeli; varsayımlar ve açık sorular ayrı listelenmiş | ✅ | §9 — 7 açık soru, varsayımlar listesi |
| Uygulama adımları test edilebilir ve geri alınabilir şekilde bölünmüş | ✅ | `mai01-d01-implementation-breakdown.md` (ayrı teslim) |

---

## 11. İlgili Dosyalar ve Bağımlılıklar

| Dosya | İlişki |
|---|---|
| `docs/architecture/mai01-integration.md` | PDP sözleşmesi, karar türleri, hata durumları |
| `docs/architecture/platform-architecture.md` | Katman ayrımı, müşteri izolasyonu, roller, görev yaşam döngüsü, onay motoru, Hermes entegrasyonu |
| `docs/architecture/data-boundary.md` | Veri sınıflandırması, merkeze gönderilebilen asgari telemetri |
| `docs/architecture/security-threat-model.md` | T-01…T-12 tehditler ve kontroller |
| `docs/architecture/tenant-isolation.md` | Tenant izolasyon derinlemesine |
| `docs/tasks/mai01-guvenlik-yetkilendirme-denetim-raporu.md` | GÜV-01…GÜV-08 bulguları, test kanıtları |
| `docs/tasks/mai01-d01-implementation-breakdown.md` | Uygulama adımları (ayrı teslim) |
| `docs/tasks/mai01-d01-design-review-checklist.md` | İnceleme kontrol listesi (ayrı teslim) |

---

**Tasarım durumu:** `DESIGN_READY_FOR_REVIEW` — insan incelemesine hazır. Kod/altyapı/deployment değişikliği YAPILMIŞ DEĞİLDIR.
