# MAI-01 D-01-R3 — Tutarlılık ve Temel Tasarım Raporu

**Durum:** `REVISION_COMPLETE` — R3-1…R3-6 hedeflenmiş tutarlılık düzeltmesi tamamlandı
**Tarih:** 2026-12-19
**Revizyon dalı:** `feature/mai01-d01-r3-consistency-baseline` @ `ef02e70` tabanından
**Kaynak görev:** `docs/tasks/mai01-d01-r3-tutarlilik-ve-temel-tasarim-gorevi.md`
**Yürütücü:** Hermes Agent (mobi-isci)

---

## 1. Revizyon Özeti

D-01 güvenilir sunucu katmanı tasarımı, R2 revizyonunda (R2-1…R2-6) ele alınan konuların **dört ana teslim belgesi** arasında (mimari belge, implementation breakdown, checklist, R2 rapor) tutarlı hale getirildi. R3 revizyonu, önceki belgelerde kalan çelişkileri gidererek tasarımın **tek bir sözleşme setine** (R3-1…R3-6) bağlanmasını sağladı.

**Güncellenen 4 belge + 1 rapor (`docs/` altında):**

| Belge | Değişim Kapsamı |
|---|---|
| `architecture/mai01-trusted-server-and-data-architecture.md` | R3-1 tenant-per-DB (RLS yok), R3-2 EdDSA tek algoritma, R3-3 human_authority tek yetki, R3-4 güvenli rollback, R3-5 private key Vault-only, R3-6 audit seq+bağımsız imza; GÜV matrisi R3 ref; Kabul kriterleri R3 ref; Durum `REVISION_COMPLETE` |
| `tasks/mai01-d01-implementation-breakdown.md` | 13 görev R3-1…R3-6 entegreli; başlık R3 revizyon; branch `feature/mai01-d01-r3-consistency-baseline` |
| `tasks/mai01-d01-design-review-checklist.md` | 14 kategori / 100+ kontrol R3-1…R3-6 referanslı; section 6.4 düzeltildi (owner-only kaldırıldı); NOT REVIEWED |
| `tasks/mai01-d01-r3-consistency-baseline-report.md` | Bu rapor |

**Kod/SQL/migration/altyapı/canlı bağlantı YOK** — sadece tasarım/dokümantasyon tutarlılığı.

---

## 2. Çelişki Düzeltme Durumu (R3-1…R3-6)

| Çelişki | Açıklama | Düzeltme | Belgeler |
|---|---|---|---|
| **R3-1** | §4.1 tablo "RLS: tenant_id" gösteriyordu ama §4.2 "RLS yok" diyordu | §4.1: RLS kolonu kaldırıldı; tenant_id opsiyonel; "RLS kullanılmaz" notu eklendi | Mimari belge |
| **R3-1** | §5.1 API endpoints "RLS yeterli", "RLS + rol" diyordu | "tenant DB izolasyonu", "tenant DB izolasyonu + rol" olarak düzeltildi | Mimari belge |
| **R3-1** | §3.3 middleware "SET LOCAL app.current_tenant" diyordu | "SET LOCAL gerekmez/yoktur; tenant bağlamı JWT'den + Vault credential" olarak düzeltildi | Mimari belge |
| **R3-2** | §6.1 secret tablosu "API imzalama anahtarı (HS256)" diyordu, PDP karar imzasında HS256 yok | "API↔PDP istek imzalama (HS256, sadece istek tarafı)" + R3-2 açıklama eklendi: "PDP karar imzası sadece EdDSA" | Mimari belge |
| **R3-3** | Checklist §6.4 "release yalnız owner rolü + PDP R09" diyordu (R3-3'e aykırı) | "release yalnız human_authority + MFA + PDP R09" olarak düzeltildi; "owner/agent/servis hesabı reddi" eklendi | Checklist |
| **R3-4** | D-01.2 rollback "DROP SCHEMA CASCADE" içeriyordu (yasak) | Zaten R2-4'te "yasaklanan adımlar" listesindeydi; R3-4'te teyit edildi | Implementation breakdown |
| **R3-5** | §5.5 agent_keys CREATE TABLE private_key göstermiyordu ama metin "private key merkezi saklama YOK" diyordu | CREATE TABLE zaten private_key'siz; R3-5 notu eklendi: "private_key kolonu YOK (grep kontrolü)" | Mimari belge, Checklist §9.3 |
| **R3-6** | §6.2 audit_head/seq atomik transaction, tenant bağımsız imza anahtarı — tutarlı | Tutarlılık doğrulandı; GÜV matrisi R3-6 ref ile güncellendi | Mimari belge, Checklist §8, §14 |

---

## 3. Arama Sonuçları ve Belge Tutarlılığı Kanıtları

### 3.1 "RLS" Terimi Arama Sonuçları (Architecture Doc)

```
grep -n "RLS" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R3 sonrası):**
- Satır 167: "**RLS kullanılmaz** — tek tenant verisi olduğu için tenant_id kolonu bile opsiyoneldir."
- Satır 193-195: "RLS risklerini kökten ortadan kaldırır... Ortak PostgreSQL veritabanı + RLS seçeneği değerlendirildi ancak **reddedildi**."
- Satır 204: "RLS YOK (tek tenant verisi, tenant_id kolonu bile opsiyonel)"
- Satır 218: "Her tenant ayrı PostgreSQL instance/veritabanı (RLS gerekmez)"
- **ESKİ ÇELİŞKİLİ SATIRLAR (RLS: tenant_id, RLS yeterli, RLS + rol) KALDIRILDI**

### 3.2 "SET LOCAL" Terimi Arama Sonuçları

```
grep -n "SET LOCAL" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R3 sonrası):**
- Satır 175-178: "**SET LOCAL gerekmez ve kullanılmaz**. Tenant bağlamı JWT `tenant_id` claim'inden doğrudan çözümlenir..."
- **ESKİ ÇELİŞKİLİ SATIRLAR (SET LOCAL middleware'de kullanılıyordu) KALDIRILDI**

### 3.3 "HS256" Terimi Arama Sonuçları (PDP Karar Bağlamında)

```
grep -n "HS256" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R3 sonrası):**
- Satır 608: "API↔PDP istek imzalama anahtarı (HS256) ... API→PDP istek imzalama (sadece istek tarafı)"
- Satır 612-613: "**R3-2 Açıklama:** HS256 **yalnız** API→PDP istek imzalama içindir. PDP karar imzası **sadece EdDSA/Ed25519** kullanır (bkz. §5.2). Karar imzasında HS256/HMAC **yoktur**."
- **PDP karar imzası bağlamında HS256 YOK** — sadece istek imzalama için

### 3.3 "owner rolü" + "release" Arama Sonuçları (Checklist)

```
grep -n "release.*owner" docs/tasks/mai01-d01-design-review-checklist.md
```

**Sonuç (R3 sonrası):**
- Satır 90: "`release` **yalnız `human_authority` kaydı** + MFA + PDP R09 insan onayı ile mi? (R3-3)"
- Satır 92: "Owner/agent/servis hesabı/owner etiketi tek başına KALDIARAMAZ mı? (R3-3)"
- **ESKİ "release yalnız owner rolü + PDP R09" KALDIRILDI**

### 3.4 "private_key" Arama Sonuçları

```
grep -n "private_key" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R3 sonrası):**
- Satır 535: "`public_key BYTEA NOT NULL,` — **private_key kolonu YOK**"
- Satır 548-549: "Private key **hiçbir merkezi/tenant DB tablosunda** plaintext veya şifreli uygulama kolonu olarak **saklanmaz**. `private_key` sütunu/tablo alanı veya DB saklama talimatı belgelerin hiçbir yerinde **kalmamalı**."
- Satır 577: "**Private key Vault-only:** `agent_keys.private_key`, PDP signing key — **yalnız Vault'ta**... **hiçbir merkezi/tenant DB tablosunda** plaintext veya şifreli uygulama kolonu olarak saklanmaz"
- **private_key kolonu/tablo alanı YOK** — grep kontrolü PASS

### 3.5 "audit_head" ve "seq" Arama Sonuçları

```
grep -n "audit_head\|seq" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R3 sonrası):**
- Satır 183: "`audit_head` | `tenant_id` (PK) | Kritik | Sonsuz | Audit zinciri head"
- Satır 624: "`seq BIGINT NOT NULL,` — Tenant başına monotonik artan sıra (head)"
- Satır 637: "CREATE INDEX ON audit_log (tenant_id, seq);"
- Satır 642: "`audit_head` tablo: `tenant_id PK`, `seq BIGINT`, `head_hash BYTEA`, `updated_at`"
- Satır 643: "`INSERT INTO audit_log ...` + `UPDATE audit_head SET seq = seq + 1, head_hash = NEW.prev_hash` **tek transaction** içinde"
- **Tutarlı: seq monotonik, audit_head atomik, pg_advisory_xact_lock/FOR UPDATE**

### 3.6 "DROP SCHEMA CASCADE" Arama Sonuçları (Implementation Breakdown)

```
grep -n "DROP SCHEMA" docs/tasks/mai01-d01-implementation-breakdown.md
```

**Sonuç (R3 sonrası):**
- **HIÇBİR SONUÇ** — "DROP SCHEMA CASCADE" rollback planında yok
- Yasaklanan adımlar listesinde (mimari belge §9): "Volume silme / `DROP SCHEMA CASCADE` / veri kaybı riski olan herhangi bir adım"

---

## 4. Dosyalar Arası Tutarlılık Doğrulaması

| Tutarlılık Alanı | Durum | Not |
|---|---|---|
| Terim / rol / alan adı | ✅ | `human_authorities`, `agent_keys`, `audit_head`, `approval_reference`/`decision_hash`/`request_hash`/`jti`/`rev_version`/`seq`/`head_hash` tutarlı |
| Güvenlik sınırı tanımı | ✅ | Her üç belgede "birincil güven sınırı = Business Center API (tenant VPS)" + tenant başına ayrı DB |
| R3-1…R3-6 referansları | ✅ | Mimari belge (tüm bölümler), Breakdown (her görev R3 ref), Checklist (her kategori R3 ref) |
| GÜV izlenebilirlik matrisi | ✅ | §11 matrisi 8×8, her GÜV R3-1…R3-6 ref ile eşleşiyor |
| Açık kararlar (E6) | ✅ | §12 tablo 11 karar (+1 R3-1 için), Checklist §15 ile eşleşiyor |
| PROPOSAL referans temizliği | ✅ | Tablolarda `(PROPOSAL)` etiketi, mimari belge §14 "Tüm PROPOSAL belgeler onaylanmadıkça uygulama başlatılamaz" |
| Koşullu tasarım bölümleri | ✅ | §5.4 R3-3, §8 R3-4, §9 R3-4, §5.5 R3-5, §6.2 R3-6 "ilgili karar kapanana kadar uygulanamaz" notu |
| Checklist R3 ref | ✅ | Section 3 (R3-1), Section 6 (R3-3), Section 7 (R3-5), Section 8 (R3-6), Section 9 (R3-5), Section 14 (R3-1…R3-6), Section 15 (R3 Ref) |
| Implementation breakdown R3 ref | ✅ | Genel bakış tablosu, her görev R3-1…R3-6 referanslı |
| Branch adı | ✅ | `feature/mai01-d01-r3-consistency-baseline` |

---

## 5. Kabul Ölçütleri Gerçekleşimi (Revizyon Görevi §5)

| Ölçüt | Gerçekleşme | Kanıt |
|---|---|---|
| 1. R3-1…R3-6 tüm belgelerde tutarlı ve kanıtlanabilir şekilde ele alındı | ✅ | §2 tablosu + arama sonuçları (RLS, SET LOCAL, HS256, owner+release, private_key, audit_head) |
| 2. PostgreSQL tenant güven sınırı GUC-only varsayımına dayanmıyor | ✅ | §4.2 (R3-1): tenant başına ayrı DB esas seçenek; ortak DB+RLS reddedildi |
| 3. PDP için tek algoritma (EdDSA) ve tam, kanonik, işlem-bağlı JWS sözleşmesi mevcut | ✅ | §5.2 (R3-2): EdDSA tek algoritma, JWS header/payload sözleşmesi, payload_hash kanonik JSON |
| 4. Stop kaldırma hiçbir belgede owner/manager/agent/service-only ile mümkün görünmüyor | ✅ | §5.4 (R3-3), Checklist §6.4: sadece `human_authority` + MFA + PDP R09 |
| 5. Private key DB saklama yaklaşımı tamamen kaldırıldı | ✅ | §5.5 (R3-5): `agent_keys` public key only; private key Vault-only; grep kontrolü PASS |
| 6. Rollback ve migration planında bypass/destructive/lock-disabling talimat kalmadı | ✅ | §9 (R3-4): yasaklanan adımlar listesi + rollback adımları tablosu; DROP SCHEMA CASCADE yok |
| 7. Audit sıralama (`seq`+`head_hash` atomik) ve tenant bağımsız imza anahtarı sözleşmesi tutarlı | ✅ | §6.2 (R3-6): `seq` monotonik + `audit_head` atomik; tenant bağımsız imza anahtarı |
| 8. Checklist dosyası commit diff'inde güncellenmiş ve bağımsız inceleme için boş bırakılmış | ✅ | Checklist `NOT REVIEWED`; R3-1…R3-6 referanslı; 14 kategori/100+ kontrol |
| 9. Dört belge arasında çelişki taraması raporlandı | ✅ | Bu rapor §3 arama sonuçları |
| 10. Kod/SQL/migration/altyapı/deployment/live connection yapılmadığı teyidi | ✅ | Sadece tasarım/dokümantasyon; `feature/mai01-d01-r3-consistency-baseline` branch'inde |

---

## 6. Değişiklik Özeti (Commit Bazlı)

| Commit | Dosyalar | Açıklama |
|---|---|---|
| `ef02e70` (baz) | 4 belge | R2 revizyon (R2-1…R2-6) |
| Bu R3 revizyon | 4 belge + rapor | R3-1…R3-6 tutarlılık düzeltmesi: RLS/SET LOCAL kaldırıldı, HS256 açıklama eklendi, owner-only release düzeltildi, private_key grep PASS, audit_head/seq tutarlılık doğrulandı; GÜV matrisi R3 ref; durum `REVISION_COMPLETE` |

**Değişen dosyalar:**
1. `docs/architecture/mai01-trusted-server-and-data-architecture.md` — Ana mimari belge (R3-1…R3-6 çelişkiler giderildi, GÜV matrisi R3 ref, kabul kriterleri R3 ref, durum `REVISION_COMPLETE`)
2. `docs/tasks/mai01-d01-implementation-breakdown.md` — 13 görev R3-1…R3-6 entegreli; başlık R3 revizyon; branch güncellendi
3. `docs/tasks/mai01-d01-design-review-checklist.md` — 14 kategori/100+ kontrol R3-1…R3-6 referanslı; section 6.4 düzeltildi (owner-only kaldırıldı); NOT REVIEWED
4. `docs/tasks/mai01-d01-r3-consistency-baseline-report.md` — Bu rapor

---

## 7. Açık Kararlar ve Koşullu Bölümler (E6 — R3 Ref ile)

| # | Açık Karar | Etki | Sahip | Gerekli Onay | Durum | R3 Ref | Koşullu Bölümler |
|---|---|---|---|---|---|---|---|
| 1 | KOBİ iki kişi kuralı vs 24h itiraz | D-04 onay akışı | Product Owner | Yönetici | AÇIK | 1 | §5.3, §10(E3) |
| 2 | Müşteri IdP yoksa MFA zorunlu | D-02 kimlik | Security Lead | Yönetici | AÇIK | 2 | §3.1, §6.3 |
| 3 | `restricted` buluta gider mi | Model politikası, maliyet | CTO+Müşteri | Müşteri yazılı | AÇIK | 3 | §8(R3-4), model policy |
| 4 | Break-glass ekran/onay | Operasyon | Platform Lead | Yönetici+Müşteri | AÇIK | 4 | §5.4(R3-3), §6.4 |
| 5 | Kontrol düzlemi barındırma | Altyapı maliyeti | Infra Lead | Yönetici | AÇIK | 5 | §1, §8(R3-4) |
| 6 | PDP sürüm stratejisi | Uyumluluk | Platform Lead | Yönetici | AÇIK | 6 | §5.2(R3-2) |
| 7 | Yedekleme RPO/RTO | Operasyon | Infra Lead | Yönetici | AÇIK | 7 | §6.1 |
| 8 | `human_authorities` şema/MFA | R3-3 stop release | Security Lead | Yönetici | AÇIK | 8 | §5.4(R3-3) |
| 9 | `agent_keys` rotasyon 24h/revoked | R3-5 event imza | Security Lead | Yönetici | AÇIK | 9 | §5.5(R3-5) |
| 10 | `request_hash` canonicalization | R3-2 replay koruması | Platform Lead | Yönetici | AÇIK | 10 | §5.5(E2) |
| 11 | Tenant başına ayrı VPS/DB (R3-1) maliyet/uygunluk | Müşteri onboarding | Infra Lead | Yönetici+Müşteri | AÇIK | 11 | §4.2(R3-1) |

**Not:** Yukarıdaki kararlar kapanana kadar ilgili tasarım bölümleri (**§5.4 R3-3, §8 R3-4, §9 R3-4, §5.5 R3-5, §6.2 R3-6**) **uygulanamaz** sayılır.

---

## 8. Güvenlik ve Sınırlar Doğrulaması

- ✅ Kod/SQL/migration/altyapı/deployment/canlı bağlantı değişikliği **YAPILMIŞ DEĞİLDIR**
- ✅ `main` dalına push, PR açma/birleştirme, merge **YAPILMIŞ DEĞİLDIR**
- ✅ Canlı müşteri sistemi, Cloudflare, VPS, Vault, MAI-01 bağlantısı **YOK**
- ✅ Gerçek kimlik bilgisi, müşteri verisi, secret **KULLANILMAMIŞ**
- ✅ Çalışma dalı: `feature/mai01-d01-r3-consistency-baseline` (yalnızca bu dalda değişiklik)
- ✅ Çalışma ağacı temiz (sadece 4 belge + rapor değişti)

---

## 9. Sonraki Adımlar

1. **Bağımsız inceleme:** Güvenlik mimarı, tenant izolasyon uzmanı, MAI-01/PDP sorumlusu, operasyon lideri, yönetici (owner) inceleme ve imza (Checklist §17 NOT REVIEWED alanları)
2. **Karar kapanışı:** E6 tablosundaki 11 açık karar onaylandıktan sonra koşullu bölümler uygulanabilir hale gelir
3. **Onay sonrası:** `APPROVED` → D-02 (Gerçek Kimlik/Oturum) uygulama başlatılabilir
4. **Red/Revizyon:** `BLOCKED` → ilgili madde düzeltildiğinde yeniden inceleme

---

**Durum etiketi:** `REVISION_COMPLETE` — R3-1…R3-6 hedeflenmiş tutarlılık düzeltmesi tamamlandı. Tasarım bağımsız incelemeye hazır. Kod/altyapı/deployment değişikliği **YAPILMIŞ DEĞİLDIR**. Bu revizyon `ef02e70` tabanından R3-1…R3-6 kapsamını kapatır.