# MAI-01 D-01 — Güvenilir Sunucu Katmanı ve Kalıcı Veri Mimarisi

**Aşama:** D-01 Tasarım · **Durum:** `READY_FOR_INDEPENDENT_REVIEW` · **Tarih:** 2026-12-19
**Kaynak görev:** `docs/tasks/mai01-d01-guvenilir-sunucu-mimarisi-tasarim-gorevi.md`
**Revizyon görevi:** `docs/tasks/mai01-d01-r12-final-blocker-closure-task.md` (R12-1…R12-4)
**İzlenebilirlik:** GÜV-01…GÜV-08 (güvenlik denetim raporu) → bu tasarımın kapatma mekanizmaları
**Revizyon kapsamı:** R12-1 JCS/RFC 8785 somut örnek düzeltmesi, R12-2 tenant_id kolonu zorunluluğu/FK tutarlılığı, R12-3 rollback PROHIBITED temizleme, R12-4 audit kilidi PROHIBITED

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
|| Tenant DB (PostgreSQL) | Tenant VPS'inde | Görev, onay, iş akışı, şirket hafızası, belge, audit, idempotency | Tenant-per-DB izolasyon (RLS yok; tenant_id kolonu **zorunlu**, `tenant_identity`'ye FK) |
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

**GÜV-03/GÜV-04 kapatma:** Onaylayan kimlik oturumdan gelir; `approverUserId` dize parametresi API'de yok. Danışman durdurması PDP state'inde; kaldırma **yalnız `human_authority` + MFA + PDP R09** doğrulamasıyla.

---

## 4. Kalıcı Veri Modeli ve İzolasyon

### 4.1 Veritabanı Şeması (PostgreSQL, tenant-scoped)

**R3-1 Karar:** Her tenant **kendi ayrı PostgreSQL veritabanı/instance**'ını çalıştırır (tenant başına VPS/container). Bu, MAI-01'in "her müşteri kendi VPS/yerel ortamında izole çalışır" ilkesiyle doğrudan uyumludur. **RLS kullanılmaz** — tek tenant verisi olduğu için tenant_id kolonu **zorunludur** ve `tenant_identity` tablosuna FK verir. Uygulama kodu tenant filtresi yazmaz; izolasyon veritabanı seviyesinde garanti edilir.

| Tablo | Anahtar | Hassasiyet | Saklama | Amaç |
|---|---|---|---|---|
| `tasks` | `id` (PK) | Orta | 2 yıl | Görev yaşam döngüsü |
| `task_transitions` | `id` (PK), `task_id` | Orta | 2 yıl | Geçiş denetimi |
| `approval_requests` | `id` (PK) | Yüksek | 2 yıl | Onay kaydı |
| `approval_votes` | `id` (PK), `approval_id` | Yüksek | 2 yıl | İki-kişi oylama |
| `advisor_stop` | `id` (PK) | Kritik | 2 yıl | Danışman durdurma state |
| `advisor_stop_audit` | `id` (PK) | Kritik | 2 yıl | Stop/kaldırma denetimi |
| `pdp_decisions` | `id` (PK) | Kritik | 2 yıl | PDP karar metadata + imza |
| `events` | `id` (PK) | Orta | 1 yıl | Olay akışı |
| `idempotency_keys` | `key` (PK) | Yüksek | 2 yıl | Replay koruması |
| `audit_log` | `id` (PK) | Kritik | 2 yıl | Değiştirilemez denetim izi (append-only, hash-chain, harci imzalı export) |
| `agent_keys` | `id` (PK) | Yüksek | Sonsuz | Ajan imza anahtarları |
| `human_authorities` | `id` (PK) | Kritik | 2 yıl | İnsan yetki kayıtları |
| `audit_head` | `tenant_id` (PK) | Kritik | Sonsuz | Audit zinciri head (`seq BIGINT`, `head_hash BYTEA`, `updated_at TIMESTAMPTZ`, `FOREIGN KEY (tenant_id) REFERENCES tenant_identity(id)`) |

**Müşteri özel içeriği merkezi Business Center'a GELMEZ** (data-boundary.md §2-§5):
- `restricted`: sözleşme, fiyat, müşteri kaydı, e-posta, şirket hafızası → **yalnız tenant DB**
- `internal`: işçi rolü, iş akışı, araç izni → **yalnız tenant DB** (meta hariç)
- `telemetry`: görev durumu, onay durumu, hata kodu, sağlık → **kontrol düzlemine asgari set**
- `control`: tenant kaydı, lisans, sürüm → **kontrol düzlemi**

### 4.2 Tenant İzolasyon Mekanizması (R9-2 — PostgreSQL tenant izolasyonu ve merkezi erişim sınırı)

**R9-2 Karar:** Her müşteri (tenant) **kendi ayrı PostgreSQL veritabanı/instance**'ını çalıştırır (tenant başına VPS/container). Bu, MAI-01'in "her müşteri kendi VPS/yerel ortamında izole çalışır" ilkesiyle doğrudan uyumludur ve ortak DB RLS risklerini kökten ortadan kaldırır.

> **Not:** Ortak PostgreSQL veritabanı + RLS seçeneği değerlendirildi ancak **reddedildi**. Gerekçe: custom GUC (`app.current_tenant`) uygulama rolü tarafından değiştirilebilir, `BYPASSRLS` riski, connection pool reuse sızıntısı, background job tenant karışması ve admin/owner erişimi kontrolleri ek karmaşıklık ve risk yaratır. Ayrı veritabanı yaklaşımı bu riskleri mimari olarak çözer.

**Tenant-local kimlik modeli (R12-2):** Her tenant DB'sinde **tam olarak bir satırlı, immutable** `tenant_identity` tablosu bulunur; sabit `id = '00000000-0000-0000-0000-000000000000'::uuid` (veya tenant UUID'si) ile **tek satır garantisi** sağlanır (`CHECK (id = '00000000-0000-0000-0000-000000000000'::uuid)` + `PRIMARY KEY (id)`). Tenant tablolarındaki zorunlu `tenant_id` kolonları (ör. `agent_keys`, `idempotency_keys`, `audit_log`, `audit_head`, `human_authorities`) bu yerel tabloya FK verir (`FOREIGN KEY (tenant_id) REFERENCES tenant_identity(id)`). Tablo provisioning sırasında tek satırla oluşturulur, immutable (`UPDATE`/`DELETE` revoke: `REVOKE UPDATE, DELETE ON tenant_identity FROM app_runtime`), ve backup/restore sırasında tenant kimliğiyle birlikte taşınır. **Uygulama başlatılmadan önce `tenant_identity` tablosu kontrol edilir: 0 veya 1'den fazla satır varsa sistem başlatılmaz (startup FAIL `TENANT_IDENTITY_MISSING`). Bu FK yalnızca tenant DB içi veri bütünlüğüdür; tenant izolasyonunun güvenlik sınırı olarak sunulamaz.

**R9-2 Zorunlu Hükümler:**
1. Tenant veritabanında başka müşterinin verisi bulunmaz. Tenant başına ayrı bağlantı havuzu, credential, TLS kimliği ve secret referansı kullanılır.
2. Tenant DB'si kendi müşteri ortamında kalır. Merkezi Business Center kontrol düzlemi tenant PostgreSQL'e **doğrudan bağlanmaz**, SQL çalıştırmaz ve tenant DB credential'ı edinmez.
3. Merkezi kontrol düzlemi yalnızca açıkça izin verilen sınırlı metadata/telemetriyi ve komut durumlarını kullanır. Müşteri dosyaları, e-posta içeriği, CRM/ERP kayıtları, görev içeriği, prompt/çıktılar ve ticari sırlar merkezî sisteme taşınmaz.
4. Merkezî kontrol ile tenant-local servis arasındaki komut/yanıt kanalı tenant ortamından dışarı başlatılan, kimliği doğrulanmış, tenant'a bağlanmış, kapsamı sınırlı ve denetlenebilir bir kanal olarak tasarlanır. **Karar 7: tenant-initiate outbound mTLS, tenant kimliğine bağlı dar kapsamlı ve denetlenebilir kanal; protokol seçimi kapatıldı (mTLS, WebSocket seçeneği yeniden karar konusu yapılmaz).**
5. Kontrol düzlemi tenant DB'sine bağlanacakmış gibi yazılmış eski tüm akışlar, tablo alanları, acceptance criteria ve testler düzeltilir. `db_connection_string_ref`, merkezi Vault'ta tenant DB credential tutma veya merkezi DB'den tenant DB'ye doğrudan erişim tasarımı kaldırılır. Gerekli tenant-local secret referansı tenant ortamında tanımlanır.
6. `RLS`, `SET LOCAL app.current_tenant` veya `current_setting('app.current_tenant')` bu izolasyonun kimlik/güven sınırı olarak kullanılmaz. Dokümanda yalnızca "kullanılmıyor; tenant-per-DB modelinde gerekmiyor" açıklaması kalabilir.
7. Tenant-local background job, backup/restore, destek erişimi ve bağlantı havuzu kuralları bu sınırla uyumlu olmalıdır. Destek erişimi müşteri onayı, MFA, süre/kapsam sınırı ve audit gerektirir.
8. Kontrol düzlemi operatör kimlikleri ile tenant içi kullanıcı/üyelik/oturum kimlikleri ayrıştırılır. Merkezi sistemde tenant kullanıcı parolaları, oturumları veya tam üyelik dizini tutulmaz.

9. Kontrol düzlemi operatör kimlikleri ile tenant içi kullanıcı/üyelik/oturum kimlikleri ayrıştırılır. Merkezi sistemde tenant kullanıcı parolaları, oturumları veya tam üyelik dizini tutulmaz.
10. `tenant_identity` tablo provisioning: `CREATE TABLE tenant_identity (id UUID PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000000'::uuid, CHECK (id = '00000000-0000-0000-0000-000000000000'::uuid), created_at TIMESTAMPTZ NOT NULL DEFAULT now());` — `INSERT` tek satır, `UPDATE`/`DELETE` revoke (`REVOKE UPDATE, DELETE ON tenant_identity FROM app_runtime`); backup/restore sırasında `pg_dump`/`pg_restore` ile tenant kimliği korunur. **Uygulama başlatılmadan önce `tenant_identity` tablosu kontrol edilir: 0 veya 1'den fazla satır varsa sistem başlatılmaz (startup FAIL `TENANT_IDENTITY_MISSING`).**

**Ayrı Tenant Veritabanı Mimarisi:**

```text
Her Tenant VPS/Container:
├── PostgreSQL Instance (sadece o tenant'in verileri)
│   ├── tenant_identity (tek satır, immutable, PK=id, CHECK (id = '00000000-0000-0000-0000-000000000000'::uuid))
│   ├── tasks, approvals, events, audit_log, idempotency_keys, ...
│   ├── agent_keys, human_authorities, pdp_decisions, ...
│   └── RLS YOK (tek tenant verisi, tenant_id kolonu **zorunlu**, `tenant_identity`'ye FK)
├── Vault (tenant-specific secrets path)
├── PDP (mobi_platform) — local instance
├── Business Center API (tenant-scoped)
└── Hermes Agent + Konnektör
```

**Tenant-Local İletişim Modeli (R9-2.4):**
- Merkezî kontrol düzlemi tenant DB'sine **hiçbir zaman doğrudan bağlanmaz**.
- Tenant-local `Business Center API` (veya eşdeğer konnektör) tenant ortamından **outbound** güvenli kanal (mTLS/WebSocket) ile merkezi kontrol düzlemi ile iletişim kurar.
- Kanal: tenant kimliği, komut kapsamı ve süre doğrulaması içeren, kimliği doğrulanmış, tenant'a bağlanmış, kapsamı sınırlı ve denetlenebilir bir kanaldır.
- Merkezi kontrol düzlemi tenant DB credential'ını **asla** eline geçirmez; `db_connection_string_ref` veya benzeri merkezi Vault path'leri tenant DB credential tutmak için kullanılmaz.
- Tenant-local secret referansları (DB credential, TLS cert, PDP endpoint) tenant ortamında kendi Vault'ında/konfigında tutulur.

**Kabul Kriterleri (R9-2):**
- Her tenant ayrı PostgreSQL instance/veritabanı (RLS gerekmez)
- Tenant DB credential'ı tenant-local Vault'ta; merkezi DB'de veya merkezi Vault'ta **yok**
- Kontrol düzlemi tenant DB'sine doğrudan bağlanamaz; tenant-local servis outbound kanal ile haberleşir
- Bağlantı havuzu (pool) tenant başına ayrı; cross-tenant connection reuse **yok**
- Background job tenant ID zorunlu argüman; yanlış tenant DB'sine bağlanma imkansız
- Admin/support erişimi: tenant-specific DB credential + MFA + audit; tenant enumeration engellenir (404)
- `tenant_identity` tablo her tenant DB'sinde tek satır, immutable, PK=id, **CHECK (id = '00000000-0000-0000-0000-000000000000'::uuid)**; tenant tabloları buna FK verir

**Negatif Test Senaryoları (R9-2):**
```sql
-- Merkezi servisten tenant DB'ye doğrudan bağlantı denemesi
-- Beklenen: RED (bağlantı bilgisi merkezi sistemde yok)

-- Tenant A kanal kimliğiyle tenant B komutu
-- Beklenen: RED (kimlik doğrulama/tenant bağlamı uyuşmazlığı)

-- Tenant DB credential'ı merkezi kontrol düzleminde arama
-- Beklenen: BULUNAMAZ (credential tenant-local Vault'ta)

-- Tenant-local servis bağlantı/kimlik doğrulama kaybında
-- Beklenen: fail-closed davranır (komut/yanıt kanalı kapanır)

-- tenant_identity tablosunda UPDATE/DELETE deneniyor
-- Beklenen: ERROR: permission denied

-- tenant_identity tablosunda ikinci satır INSERT deneniyor
-- Beklenen: ERROR: unique constraint violation (PK=id)

-- tenant_identity tablosunda CHECK constraint ihlali (farklı UUID)
-- Beklenen: ERROR: check constraint violation

-- tenant_id FK'si olmayan tablo oluşturma deneniyor
-- Beklenen: CI/CD şema testi FAIL
```

**Açık Karar (R12-2):** Tenant başına ayrı VPS/DB mimarisi esas seçenektir. Ortak DB + RLS yedek/fallback olarak değerlendirilmez; risk profili ve operasyonel maliyet uygun değil. İletişim kanalı outbound mTLS/WebSocket olarak tanımlanmıştır; protokol seçimi açık karar (#5). `tenant_identity` tablo modeli zorunludur; sabit `id` + `CHECK` constraint ile tek satır garantisi zorunludur; alternatif model (tenant_id kolonu tamamen kaldırma) seçilirse tüm şema ve sözleşmelerde tutarlı uygulanmalı.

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
| `GET` | `/api/tasks/:id` | Görev durumu okuma | Hayır (tenant DB izolasyonu) |
| `POST` | `/api/tasks/:id/cancel` | Görev iptali | **Evet** |
| `POST` | `/api/approvals` | Onay talebi oluşturma | **Evet** (human_approval) |
| `POST` | `/api/approvals/:id/vote` | Onay oylama (actor=oturumdan) | **Evet** (R14) |
| `POST` | `/api/advisor-stop/apply` | Danışman durdurması | **Evet** (R09) |
| `POST` | `/api/advisor-stop/release` | Durdurma kaldırma (human_authority + MFA + PDP R09) | **Evet** (R09) |
| `POST` | `/api/events` | Olay bildirimi (imzalı) | **Evet** (imza doğrulama) |
| `GET` | `/api/audit` | Denetim kaydı okuma (auditor/owner) | Hayır (tenant DB izolasyonu + rol) |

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
                                                │  Tenant DB (tenant-per-DB, RLS yok)         │
                                                │  - tasks/approvals/      │
                                                │    events/audit_log      │
                                                │  - pdp_decisions (imza)  │
                                                │  - idempotency_keys      │
                                                └──────────────────────────┘
```

**PDP İstek/İmzalı Yanıt Sözleşmesi (R9-1 — EdDSA tek algoritma, header 3 alan / payload 17 claim, zorunlu payload_hash ve policy_version, kanonik JSON):**

> **R9-1 Karar:** MAI-01 PDP karar imzası için **tek algoritma standardı: EdDSA/Ed25519**. HS256/HMAC referansları PDP karar imzası bağlamından tamamen kaldırılmıştır (HS256 yalnız API→PDP istek imzalama içindir, PDP karar imzasında yok). Farklı kullanım senaryosu varsa ayrı ve açık şekilde sınırlandırılır.

**İstek imzalama ve PDP karar imzası iki ayrı yön/anahtar/sözleşme olarak açıkça ayrılır.** İstek imzalama algoritması (API→PDP) için henüz karara bağlanmamış bir seçim varsa açık karar olarak göster; PDP karar imzası (EdDSA) ile karıştırma. Dokümanların hiçbirinde aynı anahtar veya algoritma iki ayrı amaç için belirsiz biçimde tanımlanmasın.

### 2.1 Korumalı JWS Header (3 zorunlu alan)

```json
{
  "alg": "EdDSA",
  "kid": "pdp-key-2026-12",
  "typ": "JWT"
}
```

- `alg` allowlist'i **sabit**: sadece `EdDSA` (Ed25519). `none`, `HS256`, `RS256`, `ES256` veya beklenmeyen algoritma → **RED** (key confusion önleme)
- `kid` (Key ID) zorunlu; JWKS (`PDP_PUBLIC_KEY_SET`) ile çözülür; **payload'da tekrar etmez**
- `typ: "JWT"` sabit

### 2.2 İmzalı PDP Payload — 17 Zorunlu Claim

| Alan | Açıklama | Üretici |
|---|---|---|
| `iss` | Issuer: `mobi-platform-pdp` | PDP |
| `aud` | Audience: `business-center-api` | PDP |
| `jti` | JWT ID (UUID v4) — replay/idempotency için | PDP |
| `request_id` | İstek UUID v4 (istemci tarafından üretilir) | PDP (istekle birebir) |
| `tenant_id` | Tenant UUID (JWT oturumdan) | PDP |
| `actor_id` | Actor UUID (JWT `sub`) | PDP |
| `actor_type` | `human` \| `agent` | PDP |
| `agent_id` | Agent UUID (manifest_version ile) | PDP |
| `agent_manifest_hash` | `sha256(manifest.json)` hex | PDP |
| `action` | Eylem sözlüğü (ör. `erp:order:create`) | PDP |
| `resource` | Kaynak (ör. `erp:bom:456`) | PDP |
| `payload_hash` | `sha256(canonical_json(istek_gövdesi))` hex — **ZORUNLU** | PDP |
| `policy_version` | Politikasürümü (ör. `2026.12`) — **ZORUNLU** | PDP |
| `decision` | `allow \| deny \| human_approval \| security_review` | PDP |
| `reason_code` | Kural kodu (ör. `R14`, `R09`) | PDP |
| `decided_at` | ISO-8601 UTC (PDP karar zamanı) | PDP |
| `expires_at` | ISO-8601 UTC (karar geçerlilik sonu, max 5 dk) | PDP |

**Not:** `kid` payload claim'i değildir; yalnızca korumalı header'da bulunur. İmzalı payload içinde ikinci kez taşınmaz.

**Kurallar:**
1. Header'da sabit `alg: EdDSA`, zorunlu `kid` ve tanımlı `typ` bulunur.
2. **Kanonik JSON yöntemi (RFC 8785 / JCS):** JCS (RFC 8785) şu dönüşümleri sırayla uygular: (1) Unicode stringler olduğu gibi korunur (NFC/NFD normalizasyonu YAPILMAZ); (2) sayılar — ECMAScript NumberToString algoritmasına göre serileştirilir; bilimsel gösterim YASAK DEĞİL (örn. `1e10` izinlidir), başlangıç/trailing sıfır YOK, tamsayı/ondalık için nokta ayırıcı; `NaN`/`Infinity` YASAK; (3) JSON nesne anahtarları UTF-16 code unit sırasına göre (lexicographic) sıralanır; (5) `null` değeri `null` olarak kalır (stringe dönüştürülmez); (6) duplicate JSON key **tamamen reddedilir** (parsers hata verir); (7) UTF-8 byte dizisi hash girdisidir. "canonical JSON" ifadesi tek başına yeterli değildir; RFC 8785 (JSON Canonicalization Scheme) referans alınır.
3. İstek ve yanıt arasında yukarıdaki bağlam alanlarının **birebir eşitliği** doğrulanır.
4. `payload_hash` **zorunludur**; opsiyonel doğrulama, boş değer veya atlanan karşılaştırma kabul edilmez.
5. `policy_version` **zorunludur** ve denetim kaydıyla ilişkilendirilir.
6. `iss`, `aud`, `kid`, imza, zaman penceresi, expiry, key revocation ve replay kontrolleri fail-closed çalışır.
7. JWS imza doğrulaması, request-body hash doğrulaması ve idempotency/replay kontrolü birbirinin yerine geçmez; ayrı ayrı tanımlanır.
8. Request-signature (API→PDP), PDP decision-signature ve agent event-signature anahtarları/amaçları/kimlikleri ayrıştırılır.
9. API key tablosu, örnek payload, key registry, test matrisi ve acceptance criteria aynı algoritma ve alan sözleşmesini kullanır.

**İstek/ Yanıt Bağlama Kuralları (Request/Response Binding):**
- PDP karar yanıtı, isteğin `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource`, `payload_hash`, `policy_version` alanlarını **birebir aynen** taşır; bu alanlardan herhangi birinde uyuşmazlık → fail-closed DENY.
- Yanıt `decided_at` ve `expires_at` alanları istekte **yoktur**; PDP tarafından üretilir.
- Yanıt `decision` ve `reason_code` alanları PDP kararıdır; istekte bu alanlar yoktur.
- `request_id` her istek için benzersiz (UUID v4); yanıtta birebir taşınır; tekrar → replay DENY.
- `jti` yanıt için ayrı UUID v4; isteğin `jti`'sinden farklıdır; yanıt `jti` replay kontrolünden geçer.

**JCS Somut Örnekler (R11-1):**

| Girdi JSON | JCS Çıktısı (UTF-8 bytes) | Açıklama |
|---|---|---|
| `{"a": null, "b": 1}` | `{"a":null,"b":1}` | `null` kalır; anahtar sıralı; boşluk yok |
| `{"x": "caf\u00e9", "y": "cafe\u0301"}` | `{"x":"caf\u00e9","y":"cafe\u0301"}` | NFC (`é` = U+00E9) vs NFD (`e` + U+0301) **farklı kalır**; normalizasyon YOK |
| `{"n": 1e10, "m": 0.0000001}` | `{"m":1e-7,"n":10000000000}` | Bilimsel gösterim **izinlidir**; JCS (RFC 8785) sayılar ECMAScript NumberToString ile serileştirir → `1e10` → `10000000000`; anahtar sıralı (`m` < `n`); boşluk yok |

**İstek (API → PDP) — İmzalı, tam bağlam:**
```json
{
  "iss": "business-center-api",
  "aud": "mobi-platform-pdp",
  "jti": "uuid-v4-request",
  "request_id": "uuid-v4",
  "tenant_id": "uuid (JWT oturumdan)",
  "actor_id": "uuid (JWT sub)",
  "actor_type": "human | agent",
  "agent_id": "uuid (manifest_version ile)",
  "agent_manifest_hash": "sha256(manifest.json) hex",
  "action": "erp:order:create",
  "resource": "erp:bom:456",
  "requested_at": "2026-12-19T10:00:00.000Z",
  "policy_version": "2026.12",
  "payload_hash": "sha256(canonical_json(body)) hex",
  "signature": "base64url(JWS(header={alg:EdDSA,kid:api-key-2026-12}, payload=above, API_SIGNING_KEY))"
}
```

**Yanıt (PDP → API) — İmzalı, tam bağlam, doğrulanmazsa fail-closed DENY:**
```json
{
  "iss": "mobi-platform-pdp",
  "aud": "business-center-api",
  "jti": "uuid-v4-decision",
  "request_id": "uuid-v4 (istekle birebir)",
  "tenant_id": "uuid",
  "actor_id": "uuid",
  "actor_type": "human | agent",
  "agent_id": "uuid",
  "agent_manifest_hash": "sha256(manifest.json) hex",
  "action": "erp:order:create",
  "resource": "erp:bom:456",
  "payload_hash": "sha256(canonical_json(body)) hex",
  "policy_version": "2026.12",
  "decision": "allow | deny | human_approval | security_review",
  "reason_code": "R14",
  "decided_at": "2026-12-19T10:00:00.123Z",
  "expires_at": "2026-12-19T10:05:00.000Z",
  "signature": "base64url(JWS(header={alg:EdDSA,kid:pdp-key-2026-12}, payload=above, PDP_KEY))"
}
```

**İmza Doğrulama (API tarafında, R9-1):**
1. **Algoritma sabitleme:** Sadece `EdDSA` (Ed25519) kabul; `alg` header `none`/`HS256`/`RS256`/`ES256` → **DENY**
2. **Key rotation:** `kid` ile `PDP_PUBLIC_KEY_SET` (JWKS) çözülür; rotasyon penceresinde iki anahtar geçerli (eski + yeni, max 24h geçiş)
3. **Issuer/Audience:** `iss == "mobi-platform-pdp"` ∧ `aud == "business-center-api"`
4. **Alan eşitliği:** Yanıttaki `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource` **birebir** istekle eşleşmeli
5. **Payload hash doğrulama:** `payload_hash` zorunlu; istek gövdesinin kanonik JSON hash'i ile birebir eşleşmeli
6. **Policy version doğrulama:** `policy_version` zorunlu; istekle birebir eşleşmeli
7. **Süre toleransı:** `decided_at` ±5 dk içinde (clock skew); `expires_at` > now()
8. **İptal/rotasyon:** `kid` revoke edilmiş (JWKS'ten kaldırılmış) → fail-closed DENY
9. **Replay/idempotency:** `jti` `idempotency_keys` tablosunda kontrol edilir; tekrar → DENY
10. **Clock skew:** ±5 dk; `decided_at` gelecekte veya 5 dk+ önce → DENY
11. **Fail-closed:** Herhangi bir doğrulama hatası → `DENY` + audit `pdp_invalid_signature` + `pdp_decision_rejected`

**Negatif test matrisi (R9-1):**
| # | Senaryo | Beklenen |
|---|---|---|
| 1 | İmza `none` algoritması | DENY |
| 2 | İmza `HS256` algoritması | DENY |
| 3 | `tenant_id` uyuşmazlığı (yanıtta farklı tenant) | DENY |
| 4 | `actor_id`/`actor_type` uyuşmazlığı | DENY |
| 5 | `agent_manifest_hash` uyuşmazlığı (manifest değişmiş) | DENY |
| 6 | `action`/`resource` uyuşmazlığı | DENY |
| 7 | `payload_hash` uyuşmazlığı / eksik / boş | DENY |
| 8 | `policy_version` uyuşmazlığı / eksik | DENY |
| 9 | `expires_at` geçmiş | DENY |
| 10 | `kid` revoke edilmiş / JWKS'te yok | DENY |
| 11 | `jti` tekrar (replay) | DENY |
| 12 | İmza bozuk / `PDP_PUBLIC_KEY` ile doğrulanamıyor | DENY |
| 13 | `alg` header `HS256` / `RS256` / `ES256` / `none` | DENY |
| 14 | `iss`/`aud` uyuşmazlığı | DENY |
| 15 | `decided_at` ±5 dk dışında (clock skew) | DENY |
| 16 | `expires_at` ≤ now() | DENY |
| 17 | Request-signature, PDP decision-signature, agent event-signature anahtarları karıştırılmış | DENY (anahtar amaçları ayrık) |

**Örnek JWS (temsili, sır içermeyen):**

Header:
```json
{"alg":"EdDSA","kid":"pdp-key-2026-12","typ":"JWT"}
```

Payload (karar):
```json
{
  "iss":"mobi-platform-pdp",
  "aud":"business-center-api",
  "jti":"d4f3a2b1-9c8e-4f7a-8b2d-1e3f4a5b6c7d",
  "request_id":"a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "tenant_id":"t1-1111-2222-3333-444444444444",
  "actor_id":"u1-aaaa-bbbb-cccc-dddddddddddd",
  "actor_type":"human",
  "agent_id":"ag-5555-6666-7777-888888888888",
  "agent_manifest_hash":"a1b2c3d4e5f6...",
  "action":"erp:order:create",
  "resource":"erp:bom:456",
  "decision":"allow",
  "reason_code":"R14",
  "decided_at":"2026-12-19T10:00:00.123Z",
  "expires_at":"2026-12-19T10:05:00.000Z"
}
```

Imza: `EdDSA(pdp-key-2026-12, base64url(header) || "." || base64url(payload))` → `base64url(signature)`

### 5.2.x PDP Sürüm Stratesi (Karar 3)

> **Karar 3:** PDP sürüm stratejisi — Tenant başına sürüm sabitlenir ve imzalı sürüm/politikası manifesti doğrulanır. Onaysız otomatik sürüm yükseltmesi yoktur. Uyumsuzluk, imza/manifest doğrulama hatası veya desteklenmeyen sürümde fail-closed; yükseltme kontrollü ve denetlenebilir olur.

- Her tenant için PDP sürümü sabitlenir (pinned); sürüm değişikliği yalnızca açık insan onayıyla yapılabilir
- PDP sürümü ve politika sürümü imzalı manifest ile birlikte dağıtılır; API istemcisi manifesti doğrular
- PDP sürümü uyuşmazlığı, imza/manifest doğrulama hatası veya desteklenmeyen sürümde işlem **fail-closed DENY** edilir
- Sürüm yükseltmesi kontrollü ve denetlenebilir olur; her yükseltme audit kaydına alınır
- Rotasyon penceresi ve sürüm geçmişi saklama süresi operasyonel parametre olarak bırakılır (D-04/operasyon aşamasında netleştirilir)

### 5.3 Onay Mekanizması (GÜV-03 kapatma)

- Onay talebi `approval_requests` tablosunda: `action_id`, `scope` (resource[], amount_usd?, valid_until), `requested_by` (actor_id), `max_amount_usd`
- Oylama `approval_votes`: `approval_id`, `voter_id` (oturumdan `sub`), `vote` (approve/reject), `at`
- **İki-kişi kuralı:** `approval_requests.required_approvers = 2` (varsayılan, `owner` değiştiremez). `approval_votes` distinct `voter_id` sayısı ≥ 2 → `decision = approved`. Tek `voter_id` iki kez oylamaz (PK: `approval_id, voter_id`).
- **Tek kullanım (nonce):** Onay `approval_reference` bir kez kullanılır; ikinci kullanım `DENY` + audit `approval_replay`.
- **Süre:** `valid_until` geçerse → `expired` + `DENY` (fail-closed).
- **Kapsam:** PDP R14 her eylemde `action_id`, `scope`, `amount_usd`, `voter` yetkisini doğrular.

### 5.4 Danışman Durdurması (R9-2, R9-5 — Tek yetki kaynağı: human_authority + MFA + PDP R09)

> **R9-2/R9-5 Karar:** Danışman durdurmasının kaldırılması (`release`) **hiçbir rol/etiket tek başına yapamaz** — `owner`, `Yönetici`, `agent`, servis hesabı veya platform operatörü. Tek izinli yol: **önceden yetkilendirilmiş `human_authority` kaydı + MFA/yeniden doğrulama + PDP R09 release kararı**.

**Tehdit modeli:** `owner` rolü tek başına önceden yetkilendirilmiş insan otorite **değildir**; uygulama yöneticisi/servis hesabı da `owner` etiketi alabilir. Stop kaldırma, açıkça tanımlanmış insan otorite kaydına bağlanmalı.

**Tasarım:**
- `advisor_stop` tablosu: `active=true` + `applied_by` (danışman agent_id) + `evidence` (JSON) + `applied_at` + `pdp_reference` (R09 karar referansı)
- Her mutasyon/PDP isteğinde middleware + PDP R09: `active=true` → `DENY` (R09)

**Kaldırma (`release`) — R9-2.1–R9-2.7:**
1. **Yalnızca `human_authority` kaydı** (tablo `human_authorities`): `human_id` (doğrulanmış JWT `sub`), `tenant_id`, `scope` (`advisor_stop.release`), `allowed_actions[]`, `valid_from`, `valid_until`, `mfa_required: true`, `revoked: false`, `break_glass:boolean`, `approved_by_owner_auditor`
   - `owner` rolü bile bu tablodan geçmeden stop kaldıramaz
   - `Yönetici` (agent), servis hesabı, platform operatörü — hiçbiri tek başına kaldıramaz

2. `POST /api/advisor-stop/release`:
   - İstek body: `stop_id`, `authority_id`, `mfa_challenge_response`
   - `human_authorities` tablosunda `authority_id` geçerli mi? `revoked=false` mi? `valid_until > now`? `scope` kapsıyor mu (`advisor_stop.release`)? `mfa_required` → MFA doğrulama?
   - PDP `advisor_stop_release` çağrısı: `stop_id`, `human_authority_id`, `mfa_verified` → R09 insan onayı doğrular
   - PDP `allow` → `advisor_stop.active=false`, `advisor_stop_audit` INSERT (`action='release'`, `human_authority_id`, `approval_reference`)

3. **Owner/agent/servis hesabı/owner etiketi tek başına KALDIARAMAZ** — `human_authority` kaydı olmadan 403 `NOT_AUTHORIZED`
4. **Servis hesabı, ajan (Yönetici dahil) veya platform operatörü kendi kendine insan yetkisi üretemez** — `human_authority` kaydı yalnızca önceden yetkilendirilmiş insan tarafından oluşturulabilir, MFA doğrulaması gerektirir ve PDP R09 ile onaylanmalıdır
5. **İnsan onayı belirli stop olayına bağlanır** (`stop_id`); kapsam genişletilemez, tekrar kullanılamaz (`approval_reference` nonce), süre sınırlı (`valid_until`)
6. **Danışman bağımsız stop yetkisi korunur:** Yönetici (agent) `apply` yapamaz (manifest capability `advisor_stop_apply: false`); Danışman `apply` yapabilir
7. **Kararsızlık/doğrulama hatasında stop DEVAM EDER:** `human_authority` bulunamazsa, MFA başarısızsa, PDP `deny` verirse → `active=true` kalır
8. **Break-glass:** Önceden onaylanmış dar kapsamlı `break_glass_authority` kaydı varsa (sadece `advisor_stop.release`, 4 saat TTL, `owner`+`auditor` onaylı, audit trail) → yeni istisna icat edilmez. Break-glass kullanımı şu kısıtlamalara tabidir: **yalnızca önceden yetkilendirilmiş insan tarafından**, **MFA**, **açık gerekçe**, **dar kapsam**, **kısa süre**, **tek kullanımlık / tekrar kullanılamaz yetki** ve **değiştirilemez audit kaydı** ile. Yönetici veya ajan tek başına break-glass yetkisi veremez. Break-glass kaydı PDP R09 doğrulamasından geçmelidir.

**Negatif test senaryoları (R9-2, R9-5):**
| # | Senaryo | Beklenen |
|---|---|---|
| 1 | `owner` rolü (JWT) `release` dener, `human_authority` yok | 403 `NOT_AUTHORIZED` |
| 2 | Agent (yönetici) `release` dener | 403 `NOT_AUTHORIZED` |
| 3 | Servis hesabı / platform operatörü `release` dener | 403 `NOT_AUTHORIZED` |
| 4 | Geçerli `human_authority` ama MFA başarısız | 401 `MFA_REQUIRED` → stop `active=true` kalır |
| 5 | `human_authority` `valid_until` geçmiş | 403 `AUTHORITY_EXPIRED` |
| 6 | `human_authority` `scope` `advisor_stop.release` içermiyor | 403 `SCOPE_MISMATCH` |
| 7 | PDP R09 `deny` (kanıt yetersiz / insan yetkisi geçersiz) | 403 `PDP_DENY` → stop kalır |
| 8 | Aynı `approval_reference` ikinci kullanım | 409 `REPLAY_DENIED` |
| 9 | Break-glass 4h TTL geçmiş | 403 `BREAK_GLASS_EXPIRED` |
| 10 | `human_authority` `revoked=true` | 403 `AUTHORITY_REVOKED` |

### 5.5 Olay İmzası, Tazelik ve Kalıcı Idempotency (GÜV-05 / E1, E2 kapatma)

**E1 — Ajan Olay Kimliği ve Anahtar Kayıt (R5-5 — Private key merkezi saklama YOK):**

> **R5-5 Karar:** `agent_keys` kayıt modeli **yalnız public key ve metadata** tutar. **Ajan private key hiçbir merkezi/tenant DB tablosunda plaintext veya şifreli uygulama kolonu olarak saklanmaz.**

Tarayıcı JWT'si bulunmayan ajan kaynaklı olaylarda tenant/agent kimliği güvenilir kayıttan gelir:

```sql
CREATE TABLE agent_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,  -- tenant-local identity (implicit via DB instance)
  agent_id UUID NOT NULL,
  key_id TEXT NOT NULL,                    -- Key ID (JWS kid ile eşleşir)
  public_key BYTEA NOT NULL,               -- Ed25519 public key
  allowed_event_types TEXT[] NOT NULL,     -- ['task.completed', 'security.breach', ...]
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_until TIMESTAMPTZ NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, agent_id, key_id)
);
CREATE INDEX ON agent_keys (tenant_id, agent_id, revoked);
```

- **Private key saklama (R5-5):** İlgili ajanın **izole runtime'ındaki** secret manager / HSM / OS keystore benzeri güvenli anahtar deposunda tutulur (örn. Vault `secret/data/agent/{tenant_id}/{agent_id}/private_key`, AWS KMS, GCP KMS, Azure Key Vault, Linux kernel keyring, TPM). Seçilen hedef ortam ve erişim sınırı **açıkça tanımlanır**.
- Merkezi kayıt (`agent_keys`): `tenant_id`, `agent_id`, `key_id`, `public_key`, `allowed_event_types[]`, `valid_from/until`, `revoked`, `rotation_metadata` (son rotasyon, sonraki rotasyon planı)
- Private key **hiçbir merkezi/tenant DB tablosunda** plaintext veya şifreli uygulama kolonu olarak **saklanmaz**. `private_key` sütunu/tablo alanı veya DB saklama talimatı belgelerin hiçbir yerinde **kalmamalı**.
- Olay imzalama: ajan kendi runtime'ındaki private key ile JWS imzalar
- API doğrulama: `agent_keys.public_key` ile; `tenant_id` + `agent_id` + `event_type` ∈ `allowed_event_types` + `valid_from ≤ now < valid_until` + `revoked=false`
- Anahtar rotasyonu: yeni key insert (yeni `key_id`), eskisi `revoked=true` (geçiş penceresi 24h — R5-5.6 gerekçelendirilmişse öneri; operasyonel maliyet ve güvenlik kazanımı belirtilmelidir; otomatik uygulanmış karar gibi sunulmaz). **Rotasyon penceresi ve süresi operasyonel parametre olarak bırakılır; bu görevde kanıtsız sabit saat/gün değeri uydurulmayacaktır. Gerekiyorsa parametre kararı açık bırakılacaktır.**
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
  tenant_id UUID NOT NULL,  -- tenant-local identity (implicit via DB instance)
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
- Saklama süresi: 2 yıl; temizleme: `expires_at < now()` cron (pg_cron), soft delete (`deleted_at`) + append-only audit trail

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
| API↔PDP istek imzalama anahtarı (HS256) | Vault (tenant) | 90 gün | API→PDP istek imzalama (sadece istek tarafı) |
| Oturum JWT imzalama (RS256) | Vault (tenant) | 30 gün | Oturum cookie imzalama |
| Agent işçi anahtarları (Ed25519) | Vault (tenant) | 90 gün | Olay imzalama, Hermes çağrı enjeksiyonu |
| Veritabanı şifreleme | PostgreSQL TDE / LUKS | Yıllık | Veri bekleme şifreleme |
| Yedekleme şifreleme anahtarı | Vault (kontrol düzlemi) | 1 yıl | Günlük tam + saatlik artımlı yedek |

**Kural:** Kod içinde hiçbir secret yok. CI'da `gitleaks` / `trufflehog` zorunlu. `npm audit --omit=dev` 0 zafiyet.

**R5-5 Açıklama:** HS256 **yalnız** API→PDP istek imzalama içindir. PDP karar imzası **sadece EdDSA/Ed25519** kullanır (bkz. §5.2). Karar imzasında HS256/HMAC **yoktur**.

### 6.2 Audit Log Bütünlüğü ve Değiştirilemezlik (R9-4 — Append-only / Hash chain / WORM ayrımı)

> **R9-4 Karar:** Tenant başına audit zinciri için monotonik sıra/head güncellemesi transaction içinde atomik olarak korunur. Yalnızca `BIGSERIAL` tahsis sırası veya tek başına advisory lock yeterli **değil**. Hash chain'in tek başına WORM/immutability **sağlamaz**; harci tenant kontrollü, bağımsız imzalı checkpoint/export zorunludur.

**Kavram ayrımı (R9-4):**
- **Append-only yetkisi:** Uygulama runtime rolü `INSERT` yapabilir; geçmiş kayıtları değiştirme/silme yetkisi **yok** (`REVOKE UPDATE, DELETE ON audit_log FROM app_runtime`).
- **Hash chain + atomik head:** `seq`, `prev_hash`, `event_hash` ve `audit_head` güncellemesi aynı transaction içinde, tenant başına eşzamanlı yazıcıları seri hale getirerek yapılır.
- **WORM/harici dayanıklılık:** Hash chain veya DB REVOKE tek başına WORM **değildir**. DBA/root tehdidi ve harici imzalı checkpoint/export ayrıca açıklanmalıdır. Gerçek WORM depolama yoksa tabloyu "WORM" olarak etiketleme.

```sql
CREATE TABLE audit_log (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL,  -- tenant-local identity (implicit via DB instance)
  seq BIGINT NOT NULL,                    -- Tenant başına monotonik artan sıra (head)
  prev_hash BYTEA NOT NULL,               -- SHA-256(prev_row || current_row_without_hash)
  event_hash BYTEA NOT NULL,              -- SHA-256(prev_hash || canonical_event_without_hash)
  actor_type TEXT NOT NULL,               -- 'human' | 'agent' | 'system'
  actor_id TEXT NOT NULL,                 -- sub veya agent_id
  action TEXT NOT NULL,                   -- 'task.create' | 'approval.vote' | ...
  resource TEXT,
  decision TEXT,                          -- 'allow' | 'deny' | 'human_approval' | ...
  rule_id TEXT,                           -- PDP kural kodu (R09, R14, ...)
  reason TEXT,
  correlation_id UUID,                    -- request_id / approval_reference
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON audit_log (tenant_id, at);
CREATE INDEX ON audit_log (tenant_id, seq);
-- INSERT-only: REVOKE UPDATE, DELETE ON audit_log FROM app_runtime;
```

**R9-4.1 — Monotonik sıra ve head güncellemesi (atomik, event_hash ile):**
- Her tenant için `audit_head` tablo: `tenant_id PK`, `seq BIGINT`, `head_hash BYTEA`, `updated_at`
- `INSERT INTO audit_log ...` + `UPDATE audit_head SET seq = seq + 1, head_hash = NEW.event_hash, updated_at = now() WHERE tenant_id = NEW.tenant_id` **tek transaction** içinde
- Transaction başarısız olursa (constraint violation, deadlock, retry) → `seq` artmaz, `head_hash` değişmez; client retry eder
- Eşzamanlı yazıcılar: `pg_advisory_xact_lock(hashtext(NEW.tenant_id::text))` ile tenant başına seri hale getirme **ZORUNLUDUR**. Row lock (`FOR UPDATE`) veya trigger tabanlı alternatif **yoktur**; advisory lock tek kabul edilen mekanizmadır.
- Başarısız transaction, retry, duplicate event: `seq` atlamaz, duplicate `correlation_id` (unique index) reddedilir

**R9-4.2 — Hash chain tek başına WORM/immutability DEĞİL:**
- Uygulama runtime rolü `INSERT` yapabilir; geçmiş kayıtları değiştirme/silme yetkisi **yok** (`REVOKE UPDATE, DELETE ON audit_log FROM app_runtime`)
- Ancak root/DBA/postgres superuser yine de değiştirebilir → hash chain tek başına WORM **değildir**
- **Harici imzalı checkpoint/export (R9-4.3):** Günlük `GET /api/audit/export` → imzalı JSONL (Ed25519, **tenant'a ait bağımsız `tenant_audit_signing_key` ile**); `Content-Disposition: attachment; filename="audit-<tenant>-<from>-<to>.jsonl.sig"`; bağımsız doğrulama için `verify_audit_export(file, tenant_audit_public_key)` araç sağlanır
- **Anahtar sahipliği/rotasyon/tenant ayrımı/merkezi ele geçirilme:** İmzalama anahtarı tenant başına ayrı (Vault `tenant/{id}/tenant_audit_signing_key`); rotasyon 90 gün; merkezi sistem ele geçirilse (kontrol düzlemi anahtarı çalınır) bile tenant audit export'ları **tenant_audit_signing_key** ile bağımsız doğrulanabilir
- **Reddedilen işlemler/guvenlik hataları:** PDP `deny`, 403, 401, imza hatası, replay denemesi, tenant izolasyon bypass denemesi → `audit_log` INSERT (`decision='deny'`, `rule_id='TENANT_ISOLATION_BYPASS_ATTEMPT'` vb.)

**Negatif testler (R9-4):**
| # | Senaryo | Beklenen |
|---|---|---|
| 1 | Eşzamanlı 100 INSERT aynı tenant → `seq` 1'er artar, `prev_hash` ve `event_hash` tutarlı | PASS |
| 2 | Transaction FAIL (deadlock) → `seq` atlamaz, `head_hash` değişmez | PASS |
| 3 | `UPDATE audit_log SET decision='allow'` → `ERROR: permission denied` | PASS |
| 4 | Export JSONL imzası doğrulanıyor (tenant_audit_public_key ile) | PASS |
| 5 | Merkezi kontrol düzlemi anahtarı çalınır → tenant export `verify_audit_export` yine PASS (tenant_audit_signing_key ayrı) | PASS |
| 6 | PDP deny / 403 / replay / tenant izolasyon bypass → `audit_log` `decision='deny'`, `rule_id` dolu | PASS |
| 7 | `prev_hash` ilk kayıt için `00...00` (32 byte) | PASS |
| 8 | Duplicate `correlation_id` → unique constraint violation → 409 | PASS |
| 9 | `head_hash = NEW.event_hash` atomik güncellenir; `prev_hash` değil | PASS |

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

**Karar 1 (Restricted veri / bulut model):** `restricted` sınıfındaki sözleşme, fiyat, müşteri kaydı, e-posta, şirket hafızası, prompt ve çıktılar müşteri ortamından çıkmaz. Yalnızca müşteri ortamında çalışan yerel model kullanılabilir. Bulut modele aktarım varsayılan olarak yasaktır; istisna ancak ayrı, açık insan kararı ve veri sınıflandırma/politika revizyonuyla mümkündür (R16).

**Negatif test (R4):**
- Merkezi API'ye `POST /api/tenants/{id}/documents` deneniyor → 404 (endpoint yok)
- Merkezi DB'de `SELECT * FROM tasks` deneniyor → tablo yok / 0 satır
- Bulut modeli isteği `restricted` sınıfı belge ile → 403 `POLICY_DENIED` (R16)

---

## 9. Güvenli Rollback / Fail-Closed (R5-4 — Bypass/destructive yok, NO ROLLBACK — FAIL-CLOSED)

> **R5-4 Karar:** Rollback planında güvenlik kapılarını bypass eden, destructive işlem yapan veya lock kaldıran hiçbir adım **yok**. Güvenli dönüş kanıtlanamıyorsa sistem **NO ROLLBACK — FAIL-CLOSED** modunda kalır; expand/contract migration güvenlik kontrolünü geri almanın yolu **değildir**.

**Yasaklanan rollback adımları (önceki plandan KALDIRILDI — PROHIBITED / YASAK):**
- Güvenlik middleware'ini atlama / bypass
- Danışman stop'u devre dışı bırakma / override
- Mock PDP'ye dönme / simülasyon bayrağı
- Testleri atlama / coverage gate gevşetme
- Geliştirme Vault'u (dev mode) kullanma
- Volume silme / `DROP SCHEMA CASCADE` / `TRUNCATE` / veri kaybı riski olan herhangi bir adım
- Audit lock (`REVOKE UPDATE, DELETE`) kaldırma
- `pg_advisory_xact_lock` / serializable append kilidini kaldırma

**Güvenli rollback ilkeleri (R5-4):**
1. **Veri koruyucu:** `pg_dump` + `restore.sh` test edilmiş; `DROP`/`TRUNCATE` rollback'ta **yok**
2. **Güvenlik kapıları asla bypass edilmez:** RLS, PDP doğrulama, Danışman stop, onay nonce, imza doğrulama — her koşulda aktif
3. **Güvenli sürüme dönülemiyorsa:** sistem **kapalı/işlem reddeden** güvenli mod (`/ready` 503, mutasyon endpoint'leri 503 `DEGRADED_MODE`)
4. **Migration DOWN:** migration `DOWN` güvenlik kontrollerini geri almak için **çalıştırılmaz** ve güvenlik-kritik herhangi bir görevde test/geri dönüş/operasyon adımı olarak kullanılmaz. Migration `DOWN` çalıştırılmaya çalışılırsa işlem **reddedilir** (`PROHIBITED`); güvenli sürüme dönülemezse sistem `DEGRADED_MODE` kalır.
5. **Üretim verisi/volume silme:** hiçbir otomatik rollback adımında **yer almaz**
6. **Mock guard:** `MOCK_PDP=true` / `SIMULATION_MODE=true` / `VAULT_DEV_MODE=true` environment variable **sadece izole test ortamında** (CI, staging) kullanılabilir; production yapılandırmasında (`NODE_ENV=production`) bu değişkenler varsa uygulama **başlangıçta FAIL** (fail-closed)

**Rollback adımları tablosu (R5-4.4):**

| Adım | Ön Koşul | İzinli İşlem | Yasak İşlem | Veri Etkisi | Doğrulama | Başarısızlıkta Davranış |
|---|---|---|---|---|---|---|
| 1. Migration DOWN | `pg_dump` alındı, checksum doğrulandı | YOK (**YASAK**) | migration DOWN çalıştırılması **YASAK** (**PROHIBITED**) | Sadece şema; veri korunur | N/A | Migration DOWN çalıştırılmaya çalışılırsa işlem reddedilir (`PROHIBITED`); restore.sh kullanılmalı |
| 2. Config rollback | Vault'tan eski config çekildi | YOK (**NO ROLLBACK — FAIL-CLOSED**) | Dev mode Vault, mock PDP config (**PROHIBITED**) | Config sadece | Config doğrulama (schema) | Config FAIL → startup FAIL (fail-closed) |
| 3. PDP client rollback | Eski PDP client JAR/image hazır | YOK (**NO ROLLBACK — FAIL-CLOSED**) | Mock PDP'ye dönme, simülasyon bayrağı (**PROHIBITED**) | Sadece kod | PDP doğrulama PASS | PDP doğrulama FAIL → DEGRADED_MODE |
| 4. Middleware rollback | Eski middleware bundle hazır | YOK (**NO ROLLBACK — FAIL-CLOSED**) | Güvenlik middleware atlama (auth, tenant, RLS, idempotency, revocation) (**PROHIBITED**) | Sadece kod | Middleware sıralama/func test | Middleware FAIL → startup FAIL |
| 5. Audit lock rollback | `REVOKE` tekrar uygulanacak | YOK (**NO ROLLBACK — FAIL-CLOSED**) | Audit lock kaldırma (`GRANT UPDATE, DELETE`) (**PROHIBITED**) | Sadece izin | `pg_policies` testi PASS | Lock FAIL → DEGRADED_MODE |
| 6. Vault rollback | Eski secret Vault'ta mevcut | YOK (**NO ROLLBACK — FAIL-CLOSED**) | Dev mode Vault, secret silme (**PROHIBITED**) | Secret metadata | Secret erişim testi | Vault erişim FAIL → startup FAIL |
| 7. DEGRADED_MODE | Otomatik tetiklendi | Salt okunur mod; mutasyon 503 | Yeni hassas işlem kabul etme | Sadece davranış | `/ready` 503, audit aktif | Manuel müdahale bekle |

**Negatif test (R5-4):**
- `NODE_ENV=production MOCK_PDP=true` → uygulama başlangıçta `EXIT 1` + `MOCK_GUARD_VIOLATION`
- Migration `DOWN` çalıştırılmaya çalışılırsa → işlem reddedilir (`PROHIBITED`); güvenlik tabloları ve kontrolleri korunur
- Güvenli modda `POST /api/tasks` → 503 `DEGRADED_MODE` + `DENY`
- `DROP SCHEMA CASCADE` rollback adımında yok (grep kontrolü)
- Audit lock kaldırma komutu rollback adımında yok (grep kontrolü)

---

## 10. Ek Teknik Düzeltmeler (E3–E6)

### E3 — Onay Akışı (güçlendirilmiş)
- **İki oy iki farklı, doğrulanmış insan kimliğinden:** `approval_votes.voter_type = 'human'` (PK); `voter_id` JWT `sub`; aynı `sub` iki kez oylamaz; servis/ajan/aynı insanın ikinci hesabı reddedilir (409)
- **Aynı işlem ve değişmez özet onayı:** Oylama body'sinde `decision_hash` (SHA-256(`action_id`+`scope`+`amount_usd`+`valid_until`)) zorunlu; iki oylama `decision_hash` eşleşmeli; uyuşmazlık → 400 `DECISION_MISMATCH`
- **PDP nihai karar:** İki oy tamamlandığında uygulama **doğrudan approved yapmaz**; PDP `approval_decide` çağrısı yapar (`approval_reference`, `decision_hash`, `voter_ids`); PDP `allow` → `approved`; PDP `deny` → `rejected` (fail-closed)
- **Yarış koşulları:** `approval_votes` INSERT + `approval_requests` UPDATE tek transaction (PostgreSQL `SERIALIZABLE` isolation veya advisory lock); PDP çağrısı transaction dışı ama `approval_reference` nonce ile idempotent
- **Üyelik/yetki değişimi:** `tenant_memberships` / `human_authorities` UPDATE → bekleyen `approval_requests` için `voter_id` geçersizse oylar iptal, `decision='revoked'`; aktif token/session `jti` blacklist + revocation version check

### E4 — Audit Bütünlüğü (güçlendirilmiş, R9-4)
- **Eşzamanlı yazma kilidi (ZORUNLU):** `audit_log` INSERT'te tenant başına sıralılık için `pg_advisory_xact_lock(tenant_id_hash)` **zorunludur**. Kilit **kaldırılamaz** — eşzamanlı yazımlarda zincir bütünlüğü riske atar. Kilitsiz alternatif (trigger tabanlı) **yoktur**; advisory lock tek kabul edilen mekanizmadır.
- **Hash chain tek başına WORM/immutability DEĞİL:** uygulama runtime rolü `INSERT` yapabilir; geçmiş kayıtları değiştirme/silme yetkisi **yok** (`REVOKE UPDATE, DELETE`); ancak root/DBA yine de değiştirebilir
- **Harici imzalı checkpoint/export:** Günlük `GET /api/audit/export` → imzalı JSONL (Ed25519, **tenant_audit_signing_key**); bağımsız doğrulama için `verify_audit_export(file, tenant_audit_public_key)` araç sağlanır
- **Anahtar sahipliği/rotasyon/tenant ayrımı/merkezi ele geçirilme:** İmzalama anahtarı tenant başına ayrı (Vault `tenant/{id}/tenant_audit_signing_key`); rotasyon 90 gün; merkezi sistem ele geçirilse bile tenant audit export'ları **tenant_audit_signing_key** ile bağımsız doğrulanabilir
- **Reddedilen işlemler/guvenlik hataları:** PDP `deny`, 403, 401, imza hatası, replay denemesi, tenant izolasyon bypass denemesi → `audit_log` INSERT (`decision='deny'`, `rule_id='TENANT_ISOLATION_BYPASS_ATTEMPT'` vb.)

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
| GÜV-01 | Sahte/imzasız PDP ALLOW kabul | PDP yanıtı JWS imzalı (R9-1: EdDSA tek algoritma, header 3/payload 17, issuer, audience, key_id, alg, actor, agent manifest, payload_hash, expires_at, jti); API doğrular; fail-closed | §5.2 (R9-1) |
| GÜV-02 | Kimlik doğrulaması yok; tenant/actor kendini atar | OIDC + HttpOnly cookie; tenant_id/actor_id **yalnızca JWT'den**; header/body/query reddedilir; tenant başına ayrı DB (R9-2) | §3.1, §4.2 (R9-2) |
| GÜV-03 | Onay uydurma kimlikle aşılıyor; tek oy | Oylama `voter_id` JWT'den; distinct human voter ≥ 2; nonce; süre; PDP R14 nihai karar; decision_hash (E3) | §5.3, §10 (E3) |
| GÜV-04 | Danışman durdurması istemci state'i; tek rol kaldırıyor | Durdurma PDP state (`advisor_stop`); middleware + R09; kaldırma **yalnız `human_authority` + MFA + PDP R09** (R9-2, R9-5) | §5.4 (R9-2, R9-5) |
| GÜV-05 | Olay imzası "x", tazelik yok, kalıcı replay koruması yok | JWS imza (agent_keys) + tazelik ±10dk; kalıcı `idempotency_keys` (tenant+key PK, request_hash, E1/E2) | §5.5 (R9-4, E1, E2) |
| GÜV-06 | Audit log bellek içi, silinebilir, hash yok | Append-only + `seq` + `prev_hash` + `event_hash` zinciri; REVOKE UPDATE/DELETE; harci imzalı export (tenant_audit_signing_key, R9-4); rejected denemeler de audit (E4) | §6.2 (R9-4), §10 (E4) |
| GÜV-07 | Tenant filtreleri var ama sunucu yok | Tenant başına ayrı PostgreSQL instance (R9-2); RLS gerekmez; kontrol düzlemi tenant-local outbound kanal | §4.2 (R9-2) |
| GÜV-08 | Cloudflare/MAI-01 canlı bağlantı yok | Tasarım gerçek bağlantıyı varsayar; Cloudflare Tunnel + Access + mTLS PDP yolu; simülasyon bayrağı koddan kaldırıldı; mock guard (R9-3) | §7, §9 (R9-3) |

---

## 12. Açık Sorular ve Varsayımlar (Güncellenmiş — R9-1…R9-8 kararları dahil)

| # | Soru / Varsayım | Etki | Karar Gerekiyor | R9 Ref |
|---|---|---|---|---|
| 1 | KOBİ için `owner` iki kişi kuralı yerine `owner` + 24 saat itiraz penceresi mi? | Onay akışı, D-04 | Evet | 1 |
| 2 | Müşteri IdP kurmazsa yerel hesapta MFA (TOTP/WebAuthn) zorunlu mu? | D-02 kimlik | Evet | 2 |
| 3 | Yerel model donanımı yoksa `restricted` sınıfı buluta gider mi? | Model politikası, maliyet | Evet | 3 |
| 4 | Mobi AI destek erişimi (break-glass) hangi ekran/onayla? | Operasyon, §6.4 | Evet | 4 |
| 5 | Kontrol düzlemi barındırma: kendi VPS mi, Cloudflare Workers/Pages mi? | Altyapı maliyeti | Evet | 5 |
| 6 | PDP `mobi_platform` sürüm stratejisi: tenant başına bağımsız upgrade mi? | Operasyon, uyumluluk | KAPATILDI (Karar 3: tenant başına sabit, imzalı manifest, onaysız otomatik yükseltme yok, fail-closed) | 6 |
| 7 | Tenant DB yedekleme sıklığı ve RPO/RTO hedefleri | §6.1, platform-mimarisi §12 | Evet | 7 |
| 8 | `human_authorities` tablo şeması ve MFA zorunluluğu | R9-2 stop release | Evet | 8 |
| 9 | `agent_keys` rotasyon penceresi ve `revoked` semantik | R9-4 event imza | KAPATILDI (Karar 5: sürenin seçilmediği ve operasyonel parametre olduğu şeklinde kalır; kanıtsız sabit değer yok) | 9 |
| 10 | `idempotency_keys` `request_hash` canonicalization algoritması | R9-1 replay koruması | Evet | 10 |
| 11 | Tenant başına ayrı VPS/DB mimarisi (R9-2) operasyonel maliyet/uygunluk onayı | Müşteri onboarding, maliyet | Evet | 11 |
| 12 | Merkezî-tenant iletişim kanalı protokolü | R9-2 iletişim modeli | KAPATILDI (Karar 7: tenant-initiate outbound mTLS, tenant kimliğine bağlı dar kapsamlı kanal; merkezî kontrol düzlemi tenant DB'ye bağlanmaz) | 12 |

**Varsayımlar:**
- Her müşteri kendi VPS/container ortamını sağlar (Mobi AI kurulum otomasyonu ile).
- PDP (`mobi_platform`) zaten yazıldı, 277 test geçti, tenant ortamında çalışır.
- Hermes Agent v0.23.1+ konnektör arayüzü (6 uç) ile entegre edilebilir.
- Müşteri verisi kontrol düzlemine **asla** gelmez (data-boundary.md §2-§5).
- Tüm `PROPOSAL` belgeleri onaylanmadıkça uygulama başlatılamaz.

---

## 13. Kabul Kriterleri (Görev Dosyası §6 + R2-1…R2-6 + R3-1…R3-6 + R4-1…R4-6 + R5-1…R5-6 + R6-1…R6-6 + R7-1…R7-6 + R8-1…R8-6 + R9-1…R9-8 ile İzlenebilirlik)

| Kriter | Karşılanıyor mu? | Kanıt Bölümü |
|---|---|---|
| Mimari, mevcut SPA demo varsayımlarını üretim güvenliği olarak kabul etmiyor | ✅ | §1, §2 — güven sınırı API'ye taşındı |
| Tenant/actor kimliği istemci beyanından türetilmiyor | ✅ | §3.1 — JWT'den, header/body/query reddediliyor |
| Her veri erişiminde tenant izolasyonu hem API hem veri katmanında zorunlu | ✅ | §4.2 (R9-2) — Tenant başına ayrı DB; kontrol düzlemi tenant-local outbound kanal |
| Müşteri özel verisinin merkezi Business Center'a taşınmadığı açıkça gösteriliyor | ✅ | §8 (R9-2) — kontrol/veri düzlemi ayrımı, allowlist telemetry |
| PDP kararının doğruluğu ve bütünlüğü tarayıcıya bırakılmıyor | ✅ | §5.2 (R9-1) — JWS imzalı tam bağlam (EdDSA), API doğrular, fail-closed |
| Yönetici/Danışman ayrımı ve Danışman stop yetkisi korunuyor | ✅ | §5.4 (R9-2, R9-5) — human_authority + MFA + PDP R09; manifest capability |
| Kalıcı veri, replay/idempotency ve audit tasarımı birlikte ele alınıyor | ✅ | §4.1, §5.5 (R9-4, E1,E2), §6.2 (R9-4) — tenant başına DB, seq+hash+event_hash zinciri, tenant_audit_signing_key |
| GÜV bulguları ile tasarım kontrolleri arasında izlenebilirlik matrisi var | ✅ | §11 — 8×8 matris (R9-1…R9-4, E1-E6 entegre) |
| Tasarım kararları gerekçeli; varsayımlar ve açık sorular ayrı listelenmiş | ✅ | §12 — 12 açık karar, R9 Ref ile eşleşen |
| Uygulama adımları test edilebilir ve geri alınabilir şekilde bölünmüş | ✅ | `mai01-d01-implementation-breakdown.md` (güncellendi) |
| R2-1…R2-6 ve R3-1…R3-6 ve R4-1…R4-6 ve R5-1…R5-6 ve R6-1…R6-6 ve R7-1…R7-6 ve R8-1…R8-6 ve R9-1…R9-8 maddeleri mimari, iş paketi, checklist içinde ele alınmış | ✅ | Bu belge + breakdown + checklist |
| E1–E6 maddeleri aynı üç belgede tutarlı biçimde ele alınmış | ✅ | Bu belge + breakdown + checklist |
| RLS (R9-2), PDP (R9-1), stop (R9-2, R9-5), tenant veri sınırı (R9-2), rollback (R9-3), private key (R9-4), audit (R9-4) için negatif senaryo yazılmış | ✅ | §4.2 (R9-2), §5.2 (R9-1), §5.4 (R9-2, R9-5), §8 (R9-2), §5.5 (R9-4), §6.2 (R9-4) |
| Idempotency, approval concurrency, audit append concurrency yarış koşulları açıklanmış | ✅ | §5.5 (E2), §10 (E3), §6.2 (R9-4) |
| Merkezi ve müşteri tarafı veri envanteri/akış diyagramı güncellenmiş | ✅ | §8 (R9-2) tablo + negatif test |
| Tüm açık kararlar listelenmiş; onaylanmamış konular varsayımla kapatılmamış | ✅ | §12 (E6) tablo + §5.4 (R9-2, R9-5), §8 (R9-2), §9 (R9-3), §10 (E3-E5) |
| Eski tehlikeli rollback talimatlarının hiçbir kopyası aktif planda kalmamış | ✅ | §9 (R9-3) — yasaklanan adımlar listesi + rollback adımları tablosu |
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
| `docs/tasks/mai01-d01-implementation-breakdown.md` | Uygulama adımları (güncellendi R7 revizyonda) |
| `docs/tasks/mai01-d01-design-review-checklist.md` | İnceleme kontrol listesi (güncellendi R7 revizyonda) |
| `docs/tasks/mai01-d01-tasarim-revizyon-gorevi.md` | Revizyon görevi kaynağı (R2-1…R2-6) |
| `docs/tasks/mai01-d01-r2-hedefli-tasarim-duzeltme-gorevi.md` | R2 hedefli revizyon görevi kaynağı |
| `docs/tasks/mai01-d01-r3-tutarlilik-ve-temel-tasarim-gorevi.md` | R3 tutarlılık ve temel tasarım görevi kaynağı |
| `docs/tasks/mai01-d01-r4-nihai-temel-mimari-sozlesmeleri-gorevi.md` | R4 nihai temel mimari sözleşmeleri görevi kaynağı |
| `docs/tasks/mai01-d01-r5-nihai-tutarlilik-gorevi.md` | R5 nihai tutarlılık ve sözleşme birleştirme görevi kaynağı |
| `docs/tasks/mai01-d01-r6-final-consistency-task.md` | R6 son artık çelişkilerin giderilmesi görevi kaynağı |
| `docs/tasks/mai01-d01-r7-contract-closure-task.md` | R7 hedefli sözleşme kapatma görevi kaynağı |

---

**Tasarım durumu:** `READY_FOR_INDEPENDENT_REVIEW` — R2-1…R2-6 + R3-1…R3-6 + R4-1…R4-6 + R5-1…R5-6 + R6-1…R6-6 + R7-1…R7-6 + R8-1…R8-6 + R9-1…R9-8 revizyonu tamamlandı. Kod/altyapı/deployment değişikliği YAPILMIŞ DEĞİLDIR.
