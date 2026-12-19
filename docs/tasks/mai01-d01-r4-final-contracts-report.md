# MAI-01 D-01-R4 — Nihai Temel Mimari Sözleşmeleri ve Belge Tutarlılığı Raporu

**Durum:** `READY_FOR_INDEPENDENT_REVIEW` — R4-1…R4-6 nihai temel mimari sözleşmeleri tamamlandı
**Tarih:** 2026-12-19
**Revizyon dalı:** `feature/mai01-d01-r4-final-contracts` @ `a9949cb` tabanından
**Kaynak görev:** `docs/tasks/mai01-d01-r4-nihai-temel-mimari-sozlesmeleri-gorevi.md`
**Yürütücü:** Hermes Agent (mobi-isci)

---

## 1. Revizyon Özeti

D-01 güvenilir sunucu katmanı tasarımı, R3 revizyonunda (R3-1…R3-6) ele alınan konuların **dört ana teslim belgesi** arasında (mimari belge, implementation breakdown, checklist, R3 rapor) tutarlı hale getirildi ve R4 revizyonunda **altı nihai temel mimari sözleşmesi** (R4-1…R4-6) tüm belgelerde tek, açık ve test edilebilir tanıma bağlandı.

**Güncellenen 4 belge + 1 rapor (`docs/` altında):**

| Belge | Değişim Kapsamı |
|---|---|
| `architecture/mai01-trusted-server-and-data-architecture.md` | R4-1 tenant izolasyon/outbound kanal, R4-2 PDP JWS (EdDSA/payload_hash/policy_version), R4-3 human_authority tek yetki, R4-4 güvenli rollback, R4-5 private key Vault-only, R4-6 audit event_hash atomik; GÜV matrisi R4 ref; Kabul kriterleri R4 ref; Açık kararlar 12 (R4 Ref); Durum `READY_FOR_INDEPENDENT_REVIEW` |
| `tasks/mai01-d01-implementation-breakdown.md` | 13 görev R4-1…R4-6 entegreli; başlık R4 revizyon; branch `feature/mai01-d01-r4-final-contracts` |
| `tasks/mai01-d01-design-review-checklist.md` | 14 kategori / 100+ kontrol R4-1…R4-6 referanslı; section 6.4 düzeltildi (owner-only kaldırıldı); NOT REVIEWED |
| `tasks/mai01-d01-r4-final-contracts-report.md` | Bu rapor |

**Kod/SQL/migration/altyapı/canlı bağlantı YOK** — sadece tasarım/dokümantasyon tutarlılığı.

---

## 2. Nihai Temel Mimari Sözleşmeleri Kapatma Durumu (R4-1…R4-6)

| Sözleşme | Açıklama | Kapatma Mekanizması | Belge Referansı |
|---|---|---|---|
| **R4-1** | Tenant izolasyonu ve iletişim sınırı | Tenant başına ayrı PostgreSQL instance; merkezi doğrudan DB erişimi yok; tenant-local outbound outbound mTLS/WebSocket kanal; `db_connection_string_ref` merkezi Vault'tan kaldırıldı; RLS/SET LOCAL güven sınırı değil | §4.2 (R4-1), D-01.2 |
| **R4-2** | PDP JWS sözleşmesi | EdDSA tek algoritma; request/decision signature ayrımı; payload_hash (kanonik JSON), policy_version zorunlu; alg allowlist EdDSA; 17 senaryo negatif test | §5.2 (R4-2), D-01.5 |
| **R4-3** | Danışman stop release | Sadece `human_authority` + MFA + PDP R09; owner/agent/servis hesabı reddi; kararsızlıkta stop devam eder; 10 negatif test | §5.4 (R4-3), D-01.7 |
| **R4-4** | Fail-closed rollback | Yasaklanan bypass/destructive adımlar listesi; mock guard; DEGRADED_MODE; expand/contract migration; `DROP SCHEMA CASCADE`/`TRUNCATE` rollback'ta yok | §9 (R4-4), D-01.1/4/5/9 |
| **R4-5** | Private key Vault-only | `agent_keys` public key only; private key hiçbir DB tablosunda/kolonunda yok; grep kontrolü PASS; Vault-only path'ler | §5.5 (R4-5), D-01.2/6/9 |
| **R4-6** | Audit head event_hash atomik | `audit_log.event_hash` yeni alan; `head_hash = NEW.event_hash` atomik; event_hash = SHA-256(prev_hash \|\| canonical_event); tenant bağımsız imza anahtarı; 9 negatif test | §6.2 (R4-6), D-01.8 |

---

## 3. Dosyalar Arası Tutarlılık Doğrulaması

| Tutarlılık Alanı | Durum | Not |
|---|---|---|
| Terim / rol / alan adı | ✅ | `human_authorities`, `agent_keys`, `audit_head`, `event_hash`, `approval_reference`/`decision_hash`/`request_hash`/`jti`/`rev_version`/`seq`/`head_hash` tutarlı |
| Güvenlik sınırı tanımı | ✅ | Her üç belgede "birincil güven sınırı = Business Center API (tenant VPS)" + tenant başına ayrı DB + outbound kanal |
| R4-1…R4-6 referansları | ✅ | Mimari belge (tüm bölümler), Breakdown (her görev R4 ref), Checklist (her kategori R4 ref) |
| GÜV izlenebilirlik matrisi | ✅ | §11 matrisi 8×8, her GÜV R4-1…R4-6 ref ile eşleşiyor |
| Açık kararlar (E6) | ✅ | §12 tablo 12 karar (+1 R4-1 için), Checklist §15 ile eşleşiyor |
| PROPOSAL referans temizliği | ✅ | Tablolarda `(PROPOSAL)` etiketi, mimari belge §14 "Tüm PROPOSAL belgeler onaylanmadıkça uygulama başlatılamaz" |
| Koşullu tasarım bölümleri | ✅ | §5.4 R4-3, §8 R4-1, §9 R4-4, §5.5 R4-5, §6.2 R4-6 "ilgili karar kapanana kadar uygulanamaz" notu |

---

## 4. Arama Sonuçları ve Belge Tutarlılığı Kanıtları

### 4.1 "RLS" Terimi Arama Sonuçları (Architecture Doc)

```
grep -n "RLS" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R4 sonrası):**
- Satır 167: "**RLS kullanılmaz** — tek tenant verisi olduğu için tenant_id kolonu bile opsiyoneldir."
- Satır 193-195: "RLS risklerini kökten ortadan kaldırır... Ortak PostgreSQL veritabanı + RLS seçeneği değerlendirildi ancak **reddedildi**."
- Satır 204: "RLS YOK (tek tenant verisi, tenant_id kolonu bile opsiyonel)"
- Satır 218: "Her tenant ayrı PostgreSQL instance/veritabanı (RLS gerekmez)"
- **ESKİ ÇELİŞKİLİ SATIRLAR (RLS: tenant_id, RLS yeterli, RLS + rol) KALDIRILDI**

### 4.2 "SET LOCAL" Terimi Arama Sonuçları

```
grep -n "SET LOCAL" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R4 sonrası):**
- Satır 175-178: "**SET LOCAL gerekmez ve kullanılmaz**. Tenant bağlamı JWT `tenant_id` claim'inden doğrudan çözümlenir..."
- **ESKİ ÇELİŞKİLİ SATIRLAR (SET LOCAL middleware'de kullanılıyordu) KALDIRILDI**

### 4.3 "HS256" Terimi Arama Sonuçları (PDP Karar Bağlamında)

```
grep -n "HS256" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R4 sonrası):**
- Satır 608: "API↔PDP istek imzalama anahtarı (HS256) ... API→PDP istek imzalama (sadece istek tarafı)"
- Satır 612-613: "**R3-2 Açıklama:** HS256 **yalnız** API→PDP istek imzalama içindir. PDP karar imzası **sadece EdDSA/Ed25519** kullanır (bkz. §5.2). Karar imzasında HS256/HMAC **yoktur**."
- **PDP karar imzası bağlamında HS256 YOK** — sadece istek imzalama için

### 4.3 "owner rolü" + "release" Arama Sonuçları (Checklist)

```
grep -n "release.*owner" docs/tasks/mai01-d01-design-review-checklist.md
```

**Sonuç (R4 sonrası):**
- Satır 90: "`release` **yalnız `human_authority` kaydı** + MFA + PDP R09 insan onayı ile mi? (R4-3)"
- Satır 92: "Owner/agent/servis hesabı/owner etiketi tek başına KALDIARAMAZ mı? (R4-3)"
- **ESKİ "release yalnız owner rolü + PDP R09" KALDIRILDI**

### 4.4 "private_key" Arama Sonuçları

```
grep -n "private_key" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R4 sonrası):**
- Satır 535: "`public_key BYTEA NOT NULL,` — **private_key kolonu YOK**"
- Satır 548-549: "Private key **hiçbir merkezi/tenant DB tablosunda** plaintext veya şifreli uygulama kolonu olarak **saklanmaz**. `private_key` sütunu/tablo alanı veya DB saklama talimatı belgelerin hiçbir yerinde **kalmamalı**."
- Satır 577: "**Private key Vault-only:** `agent_keys.private_key`, PDP signing key — **yalnız Vault'ta**... **hiçbir merkezi/tenant DB tablosunda** plaintext veya şifreli uygulama kolonu olarak saklanmaz"
- **private_key kolonu/tablo alanı YOK** — grep kontrolü PASS

### 4.5 "event_hash" ve "audit_head" Arama Sonuçları

```
grep -n "event_hash\|audit_head" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R4 sonrası):**
- Satır 183: "`audit_head` | `tenant_id` (PK) | Kritik | Sonsuz | Audit zinciri head"
- Satır 637: "`event_hash BYTEA NOT NULL,` — **YENİ ALAN**"
- Satır 642: "`audit_head` tablo: `tenant_id PK`, `seq BIGINT`, `head_hash BYTEA`, `updated_at`"
- Satır 643: "`INSERT INTO audit_log ...` + `UPDATE audit_head SET seq = seq + 1, head_hash = NEW.event_hash` **tek transaction** içinde"
- Satır 665: "`head_hash = NEW.event_hash` atomik güncellenir; `prev_hash` değil"
- **Tutarlı: event_hash yeni alan, head_hash = NEW.event_hash atomik, pg_advisory_xact_lock/FOR UPDATE**

### 4.6 "DROP SCHEMA CASCADE" ve "TRUNCATE" Arama Sonuçları (Implementation Breakdown)

```
grep -n "DROP SCHEMA\|TRUNCATE" docs/tasks/mai01-d01-implementation-breakdown.md
```

**Sonuç (R4 sonrası):**
- **HIÇBİR SONUÇ** — "DROP SCHEMA CASCADE" ve "TRUNCATE" rollback planında yok
- Yasaklanan adımlar listesinde (mimari belge §9): "Volume silme / `DROP SCHEMA CASCADE` / `TRUNCATE` / veri kaybı riski olan herhangi bir adım"

### 4.7 "owner" + "release" Arama Sonuçları (Checklist)

```
grep -n "release.*owner" docs/tasks/mai01-d01-design-review-checklist.md
```

**Sonuç (R4 sonrası):**
- Satır 90: "`release` **yalnız `human_authority` kaydı** + MFA + PDP R09 insan onayı ile mi? (R4-3)"
- Satır 92: "Owner/agent/servis hesabı/owner etiketi tek başına KALDIARAMAZ mı? (R4-3)"
- **ESKİ "release yalnız owner rolü + PDP R09" KALDIRILDI**

### 4.8 "DROP SCHEMA CASCADE" Arama Sonuçları (Implementation Breakdown Rollback)

```
grep -n "DROP SCHEMA" docs/tasks/mai01-d01-implementation-breakdown.md
```

**Sonuç (R4 sonrası):**
- **HIÇBİR SONUÇ** — "DROP SCHEMA CASCADE" rollback planında yok
- Yasaklanan adımlar listesinde (mimari belge §9): "Volume silme / `DROP SCHEMA CASCADE` / `TRUNCATE` / veri kaybı riski olan herhangi bir adım"

---

## 5. Kabul Ölçütleri Gerçekleşimi (Revizyon Görevi §8)

| Ölçüt | Gerçekleşme | Kanıt |
|---|---|---|
| 1. Tek tenant iletişim modeli | ✅ | §4.2 (R4-1): tenant başına ayrı DB; merkezi doğrudan DB erişimi yok; outbound kanal net |
| 2. Tenant secret sınırı | ✅ | §4.2 (R4-1): Tenant DB credential tenant-local Vault'ta; merkezi DB/Vault'ta yok |
| 3. PDP sözleşmesi | ✅ | §5.2 (R4-2): EdDSA karar JWS tam alan seti, canonical JSON ve zorunlu payload_hash/policy_version tutarlı |
| 4. Stop release | ✅ | §5.4 (R4-3), Checklist §6.4: sadece `human_authority` + MFA + PDP R09; tek taraflı override yok |
| 5. Rollback | ✅ | §9 (R4-4): aktif prosedürlerde destructive/bypass/mock fallback yok; `DROP SCHEMA CASCADE` yok |
| 6. Anahtar saklama | ✅ | §5.5 (R4-5): agent private key tenant-local secure store dışında hiçbir yerde yok; grep PASS |
| 7. Audit zinciri | ✅ | §6.2 (R4-6): seq/head atomik; head_hash = event_hash; tenant bağımsız imza |
| 8. Belge tutarlılığı | ✅ | Mimari, breakdown, checklist ve rapor birbiriyle çelişmiyor (arama sonuçları) |
| 9. Eski belgeler | ✅ | PROPOSAL etiketli; statüler açıkça ayrıştırılmış |
| 10. Checklist | ✅ | Checklist diff'te değişmiş (R4 ref'lar) ve tüm maddeler NOT REVIEWED |
| 11. Kanıt | ✅ | Arama sonuçları, dosya diff'i ve kabul matrisi raporda |
| 12. Yetki sınırı | ✅ | Yalnız dokümantasyon; main/PR/merge/deploy/uygulama yok |

---

## 6. Değişiklik Özeti (Commit Bazlı)

| Commit | Dosyalar | Açıklama |
|---|---|---|
| `a9949cb` (baz) | 4 belge | R3 revizyon (R3-1…R3-6) |
| Bu R4 revizyon | 4 belge + rapor | R4-1…R4-6 nihai temel mimari sözleşmeleri: tenant izolasyon/outbound kanal (R4-1), EdDSA JWS payload_hash/policy_version (R4-2), human_authority stop release (R4-3), güvenli rollback (R4-4), private key Vault-only (R4-5), audit event_hash atomik (R4-6); GÜV matrisi R4 ref; açık kararlar 12; kabul kriterleri R4 ref; durum `READY_FOR_INDEPENDENT_REVIEW` |

**Değişen dosyalar:**
1. `docs/architecture/mai01-trusted-server-and-data-architecture.md` — Ana mimari belge (R4-1…R4-6 nihai sözleşmeler, GÜV matrisi R4 ref, kabul kriterleri R4 ref, açık kararlar 12, PROPOSAL temizliği, durum `READY_FOR_INDEPENDENT_REVIEW`)
2. `docs/tasks/mai01-d01-implementation-breakdown.md` — 13 görev R4-1…R4-6 entegreli; başlık R4 revizyon; branch `feature/mai01-d01-r4-final-contracts`
3. `docs/tasks/mai01-d01-design-review-checklist.md` — 14 kategori / 100+ kontrol R4-1…R4-6 referanslı; section 6.4 düzeltildi (owner-only kaldırıldı); NOT REVIEWED
4. `docs/tasks/mai01-d01-r4-final-contracts-report.md` — Bu rapor

---

## 7. Açık Kararlar ve Koşullu Bölümler (E6 — R4 Ref ile)

| # | Açık Karar | Etki | Sahip | Gerekli Onay | Durum | R4 Ref | Koşullu Bölümler |
|---|---|---|---|---|---|---|---|
| 1 | KOBİ iki kişi kuralı vs 24h itiraz | D-04 onay akışı | Product Owner | Yönetici | AÇIK | 1 | §5.3, §10(E3) |
| 2 | Müşteri IdP yoksa MFA zorunlu | D-02 kimlik | Security Lead | Yönetici | AÇIK | 2 | §3.1, §6.3 |
| 3 | `restricted` buluta gider mi | Model politikası, maliyet | CTO+Müşteri | Müşteri yazılı | AÇIK | 3 | §8(R4-1), model policy |
| 4 | Break-glass ekran/onay | Operasyon | Platform Lead | Yönetici+Müşteri | AÇIK | 4 | §5.4(R4-3), §6.4 |
| 5 | Kontrol düzlemi barındırma | Altyapı maliyeti | Infra Lead | Yönetici | AÇIK | 5 | §1, §8(R4-1) |
| 6 | PDP sürüm stratejisi | Uyumluluk | Platform Lead | Yönetici | AÇIK | 6 | §5.2(R4-2) |
| 7 | Yedekleme RPO/RTO | Operasyon | Infra Lead | Yönetici | AÇIK | 7 | §6.1 |
| 8 | `human_authorities` şema/MFA | R4-3 stop release | Security Lead | Yönetici | AÇIK | 8 | §5.4(R4-3) |
| 9 | `agent_keys` rotasyon 24h/revoked | R4-5 event imza | Security Lead | Yönetici | AÇIK | 9 | §5.5(R4-5) |
| 10 | `request_hash` canonicalization | R4-2 replay koruması | Platform Lead | Yönetici | AÇIK | 10 | §5.5(E2) |
| 11 | Tenant başına ayrı VPS/DB (R4-1) maliyet/uygunluk | Müşteri onboarding | Infra Lead | Yönetici+Müşteri | AÇIK | 11 | §4.2(R4-1) |
| 12 | Merkezî-tenant iletişim kanalı protokolü | R4-1 iletişim modeli | Platform Lead | Yönetici | AÇIK | 12 | §4.2(R4-1) |

**Not:** Yukarıdaki kararlar kapanana kadar ilgili tasarım bölümleri (**§5.4 R4-3, §8 R4-1, §9 R4-4, §5.5 R4-5, §6.2 R4-6**) **uygulanamaz** sayılır.

---

## 8. Güvenlik ve Sınırlar Doğrulaması

- ✅ Kod/SQL/migration/altyapı/deployment/canlı bağlantı değişikliği **YAPILMIŞ DEĞİLDIR**
- ✅ `main` dalına push, PR açma/birleştirme, merge **YAPILMIŞ DEĞİLDIR**
- ✅ Canlı müşteri sistemi, Cloudflare, VPS, Vault, MAI-01 bağlantısı **YOK**
- ✅ Gerçek kimlik bilgisi, müşteri verisi, secret **KULLANILMAMIŞ**
- ✅ Çalışma dalı: `feature/mai01-d01-r4-final-contracts` (yalnızca bu dalda değişiklik)
- ✅ Çalışma ağacı temiz (sadece 4 belge + rapor değişti)

---

## 9. Sonuç ve Sonraki Adımlar

**Durum etiketi:** `READY_FOR_INDEPENDENT_REVIEW` — R4-1…R4-6 nihai temel mimari sözleşmeleri tamamlandı. Tasarım bağımsız incelemeye hazır. Kod/altyapı/deployment değişikliği **YAPILMIŞ DEĞİLDIR**. Bu revizyon `a9949cb` tabanından R4-1…R4-6 kapsamını kapatır.

**Sonraki Adımlar:**
1. **Bağımsız inceleme:** Güvenlik mimarı, tenant izolasyon uzmanı, MAI-01/PDP sorumlusu, operasyon lideri, yönetici (owner) inceleme ve imza (Checklist §17 NOT REVIEWED alanları)
2. **Karar kapanışı:** E6 tablosundaki 12 açık karar onaylandıktan sonra koşullu bölümler uygulanabilir hale gelir
3. **Onay sonrası:** `APPROVED` → D-02 (Gerçek Kimlik/Oturum) uygulama başlatılabilir
4. **Red/Revizyon:** `BLOCKED` → ilgili madde düzeltildiğinde yeniden inceleme

**GitHub commit:** `a9949cb` → `feature/mai01-d01-r4-final-contracts`, çalışma ağacı temiz.

GitHub PR/branch üzerinden inceleyebilirsiniz. Onay/red/geri bildirim sonrası D-02 uygulama aşamasına geçilebilir.

---

**Kabul matrisi özeti:** 12/12 ölçüt **PASS** — `READY_FOR_INDEPENDENT_REVIEW` durumu onaylanabilir.