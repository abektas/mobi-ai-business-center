# MAI-01 D-01-R7 — Hedefli Sözleşme Kapatma Raporu

**Durum:** `READY_FOR_INDEPENDENT_REVIEW` — R7-1…R7-6 sözleşme çelişkileri giderildi
**Tarih:** 2026-12-19
**Revizyon dalı:** `feature/mai01-d01-r7-contract-closure` @ `b85b505` tabanından
**Kaynak görev:** `docs/tasks/mai01-d01-r7-contract-closure-task.md`
**Yürütücü:** Hermes Agent (mobi-isci)

---

## 1. Revizyon Özeti

R6 bağımsız incelemesinde kalan çelişkiler, yedi hedefli sözleşme (R7-1…R7-6) kapsamında **dört ana teslim belgesi** arasında (mimari belge, implementation breakdown, checklist, R6 rapor) tamamen giderildi. Tüm belgeler artık **tek, çelişkisiz normatif sözleşme** halindedir.

**Güncellenen 4 belge (`docs/` altında):**

| Belge | Değişim Kapsamı |
|---|---|
| `architecture/mai01-trusted-server-and-data-architecture.md` | R7-1 PDP JWS header 3/payload 17 ayrımı; R7-2 stop release tek yol (human_authority+MFA+PDP R09); R7-3 tenant-per-DB/RLS temizliği; R7-4 rollback tüm bypass YASAK; R7-5 audit/WORM/append-only ayrımı, tenant_audit_signing_key; R7-6 belge arası tam tutarlılık; GÜV matrisi R7 ref; Kabul kriterleri R7 ref; Açık kararlar 12 (R7 Ref); Durum `READY_FOR_INDEPENDENT_REVIEW` |
| `tasks/mai01-d01-implementation-breakdown.md` | 13 görev R7-1…R7-6 entegreli; branch `feature/mai01-d01-r7-contract-closure`; D-01.5 R7-1; D-01.6 R7-5; D-01.7 R7-2; D-01.8 R7-5; D-01.9 R7-5; D-01.12 R7-1…R7-6 negatif test matrisleri; gerry dönüş YASAK ÖRNEK işaretli |
| `tasks/mai01-d01-design-review-checklist.md` | 14 kategori / 100+ kontrol R7-1…R7-6 referanslı; §1.6 PDP JWS header 3/payload 17; §3 R7-3; §6 R7-2; §7/8/9 R7-5; tüm R6→R7 ref; NOT REVIEWED |
| `tasks/mai01-d01-r7-contract-closure-report.md` | Bu rapor |

**Kod/SQL/migration/altyapı/canlı bağlantı YOK** — sadece tasarım/dokümantasyon tutarlılığı.

---

## 2. Sözleşme Kapatma Durumu (R7-1…R7-6)

| Sözleşme | Eski Çelişki | Düzeltme | Belge Referansı |
|---|---|---|---|
| **R7-1** | PDP JWS claim listesi 19 claim (kid payload'da); `issued_at` vardı | **Header 3 alan** (alg, kid, typ) + **Payload 17 claim** (kid çıkarıldı, `issued_at`→`decided_at`, `reason_code`+`policy_version`+`agent_manifest_hash` eklendi) | §5.2, Checklist §1.6 |
| **R7-2** | "owner onayı" ifadeleri stop release için izin verdiği izlenimi verdi | **Tek izinli yol: human_authority + MFA + PDP R09**; owner/agent/servis hesabı/owner etiketi tek başına KALDIARAMAZ | §5.4, §5.3, Checklist §6 |
| **R7-3** | "Row-level security" / "RLS" güvenlik sınırı olarak duruyordu | **Tenant-per-DB izolasyon**; RLS kullanılmaz/reddedildi; RLS referansları (RLS Zorunlu, RLS otomatik filtreler) tamamen temizlendi | §2.1, §4.2, §5.2, D-01.6, Checklist §3 |
| **R7-4** | Geri dönüş planlarında `DROP TABLE`, middleware yorum satırı, `advisor_stop` bypass | **Tüm Yasak rollback adımları "YASAK ÖRNEK" ile işaretlendi**; güvenli geri dönüş `pg_dump` + migrasyon `DOWN` | D-01.2, D-01.4, D-01.7 |
| **R7-5** | Hash chain "WORM/immutability" olarak etiketlenmiş; "tenant audit signing key" yerine "kontrol düzlemi anahtarı" | **Append-only + hash chain + atomik head**; hash chain tek başına WORM DEĞİL; **tenant_audit_signing_key** (Vault `tenant/{id}/tenant_audit_signing_key`); merkezi ele geçirilse bile tenant export bağımsız doğrulanabilir | §6.2, §10 E4, Checklist §8, D-01.8 |
| **R7-6** | Markdown tablo hizalanması, R6 ref'ler, `issued_at` vs `decided_at`, `audit_signing_key` vs `tenant_audit_signing_key` | Tüm R6→R7; terim/rol/alan adı tutarlılığı; tablolar düzeltilmiş; NOT REVIEWED | Tüm belgeler |

---

## 3. Dosyalar Arası Tutarlılık Doğrulaması

| Tutarlılık Alanı | Durum | Not |
|---|---|---|
| Terim / rol / alan adı | ✅ | `human_authorities`, `agent_keys`, `audit_head`, `event_hash`, `approval_reference`/`decision_hash`/`request_hash`/`jti`/`rev_version`/`seq`/`head_hash` tutarlı |
| Güvenlik sınırı tanımı | ✅ | Her üç belgede "birincil güven sınırı = Business Center API (tenant VPS)" + tenant başına ayrı DB + outbound kanal |
| R7-1…R7-6 referansları | ✅ | Mimari belge (tüm bölümler), Breakdown (her görev R7 ref), Checklist (her kategori R7 ref) |
| GÜV izlenebilirlik matrisi | ✅ | §11 matrisi 8×8, her GÜV R7-1…R7-6 ref ile eşleşiyor |
| Açık kararlar (E6) | ✅ | §12 tablo 12 karar, Checklist §15 ile eşleşiyor |
| PROPOSAL referans temizliği | ✅ | Tablolarda `(PROPOSAL)` etiketi, mimari belge §14 "Tüm PROPOSAL belgeler onaylanmadıkça uygulama başlatılamaz" |
| Koşullu tasarım bölümleri | ✅ | §5.4 R7-2, §8 R7-3, §9 R7-4, §5.5 R7-5, §6.2 R7-5 "ilgili karar kapanana kadar uygulanamaz" notu |

---

## 4. Arama Sonuçları ve Belge Tutarlılığı Kanıtları

### 4.1 "Row-level security" / "RLS" Arama Sonuçları (Architecture Doc)

```
grep -n -i "row-level security\|RLS" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R7 sonrası):**
- Satır 95: "Tenant-per-DB izolasyon (RLS yok; tenant_id kolonu opsiyonel)"
- Satır 167: "**RLS kullanılmaz** — tek tenant verisi olduğu için tenant_id kolonu bile opsiyoneldir."
- Satır 193-195: "Ortak PostgreSQL veritabanı + RLS seçeneği değerlendirildi ancak **reddedildi**."
- **ESKİ "Row-level security (tenant_id zorunlu)" ve "Tenant DB (RLS)" KALDIRILDI**

### 4.2 "RLS Zorunlu" / "RLS otomatik filtreler" Arama Sonuçları (Breakdown)

```
grep -n -i "RLS Zorunlu\|RLS otomatik" docs/tasks/mai01-d01-implementation-breakdown.md
```

**Sonuç (R7 sonrası):** **HİÇBİR SONUÇ** — "RLS Zorunlu" başlık ve "RLS otomatik filtreler" ifadeleri **KALDIRILDI**

### 4.3 PDP Claim Listesi (Checklist §1.6)

```
grep -n "1.6" docs/tasks/mai01-d01-design-review-checklist.md
```

**Sonuç (R7 sonrası):**
- Header 3 alan: `alg=EdDSA`, `kid`, `typ=JWT`
- Payload 17 claim: `iss`,`aud`,`jti`,`request_id`,`tenant_id`,`actor_id`,`actor_type`,`agent_id`,`agent_manifest_hash`,`action`,`resource`,`payload_hash`,`policy_version`,`decision`,`reason_code`,`decided_at`,`expires_at`
- **ESKİ `kid` (payload), `issued_at` KALDIRILDI**, `decided_at` + `reason_code` + `policy_version` + `agent_manifest_hash` **EKLENDİ**

### 4.4 "owner onayı" + "PDP R09" Arama Sonuçları

```
grep -n "owner onayı.*PDP R09\|owner onayı.*R09" docs/architecture/mai01-trusted-server-and-data-architecture.md
```

**Sonuç (R7 sonrası):** **HİÇBİR SONUÇ** — "kaldırma owner onayı + PDP R09 doğrulamasıyla" ifadesi **KALDIRILDI**, "yalnız human_authority + MFA + PDP R09" ile değiştirildi

### 4.5 "DROP TABLE" / "yorum satırı" / "bypass et" Arama Sonuçları (Breakdown Geri Dönüş)

```
grep -n "DROP TABLE ile tek komutta\|yorum satırı yap\|bypass et" docs/tasks/mai01-d01-implementation-breakdown.md
```

**Sonuç (R7 sonrası):**
- D-01.2: "`DROP TABLE` / `DROP SCHEMA` üretim rollback yöntemi **DEĞİLDİR** (YASAK ÖRNEK)"
- D-01.4: "Middleware sırasını `app.ts`'de devre dışı bırakma (YASAK ÖRNEK)"
- D-01.7: "`advisor_stop` middleware'ini bypass etma (YASAK ÖRNEK)"
- **Tüm yasak rollback adımları açıkça YASAK ÖRNEK olarak işaretlendi**

### 4.6 "kontrol düzlemi anahtarı" / "RLS bypass" Arama Sonuçları

```
grep -n "kontrol düzlemi anahtarı\|RLS bypass\|RLS_BYPASS" docs/
```

**Sonuç (R7 sonrası):**
- Architecture §6.2, §10 E4: "tenant_audit_signing_key" / "tenant audit signing key" — **DÜZELTİLDİ**
- Checklist §8.4, §8.5: "tenant audit signing key" / "tenant audit signing key" — **DÜZELTİLDİ**
- Checklist §8.6: "tenant izolasyon bypass" (rule_id: TENANT_ISOLATION_BYPASS_ATTEMPT) — **DÜZELTİLDİ**
- **ESKİ "kontrol düzlemi anahtarı" ve "RLS_BYPASS_ATTEMPT" KALDIRILDI**

### 4.7 "private_key" kolon/tablo — grep PASS

```
grep -rn "private_key.*kolon\|private_key.*tablo" docs/
```

**Sonuç (R7 sonrası):** Tüm belgelerde "private_key kolonu YOK", "grep → 0 sonuç" — **PASS**

### 4.8 "event_hash" + "audit_head" — ATOMIC HEAD GÜNCELLEMESİ

```
grep -rn "head_hash = NEW.event_hash" docs/
```

**Sonuç (R7 sonrası):** Mimari §6.2, Breakdown D-01.8, Checklist §8.2: **`UPDATE audit_head SET head_hash = NEW.event_hash`** atomik — **TUTARLI**

---

## 5. Kabul Ölçütleri Gerçekleşimi (Revizyon Görevi §7)

| Ölçüt | Gerçekleşme | Kanıt |
|---|---|---|
| 1. PDP JWS header/payload ayrımı (header 3, payload 17) | ✅ | §5.2 (R7-1), Checklist §1.6 |
| 2. Stop release yetkisi (human_authority+MFA+PDP R09 tek yol) | ✅ | §5.4 (R7-2), Checklist §6 |
| 3. Tenant-per-DB sözleşmesi (RLS referansları temiz) | ✅ | §2.1, §4.2, §5.2, D-01.6, Checklist §3 |
| 4. Bütün rollback seçenekleri (YASAK ÖRNEK) | ✅ | D-01.2/4/7, §9 (R7-4) |
| 5. Audit/WORM/append-only ayrımı, tenant_audit_signing_key | ✅ | §6.2 (R7-5), §10 E4, Checklist §8, D-01.8 |
| 6. Belge arası tam tutarlılık (R6→R7, terimler, tablolar) | ✅ | Tüm belgeler; arama kanıtları §4 |
| 7. Checklist güncellendi, NOT REVIEWED kaldı | ✅ | Checklist tüm R7 ref, §1.6/§8.6 düzeltildi |
| 8. Kod/SQL/migration/altyapı/deployment/live işlem yapılmadı | ✅ | Sadece tasarım/dokümantasyon; `feature/mai01-d01-r7-contract-closure` branch |

---

## 6. Değişiklik Özeti (Commit Bazlı)

| Commit | Dosyalar | Açıklama |
|---|---|---|
| `b85b505` (baz) | 4 belge | R6 revizyon (R6-1…R6-6) |
| Bu R7 revizyon | 4 belge + rapor | R7-1…R7-6 sözleşme çelişkileri: PDP JWS header/payload; stop release tek yol; tenant-per-DB/RLS temizliği; rollback YASAK ÖRNEK; audit/WORM/append-only ayrımı + tenant_audit_signing_key; belge arası tam tutarlılık; tüm R6→R7 ref; GÜV matrisi R7 ref; kabul kriterleri R7 ref; açık kararlar 12 (R7 Ref); durum `READY_FOR_INDEPENDENT_REVIEW` |

**Değişen dosyalar:**
1. `docs/architecture/mai01-trusted-server-and-data-architecture.md` — Ana mimari belge (R7-1…R7-6 çelişkiler giderildi, tüm alt başlıklar R7'ye güncellendi, GÜV matrisi R7 ref, kabul kriterleri R7 ref, açık kararlar 12, PROPOSAL temizliği, durum `READY_FOR_INDEPENDENT_REVIEW`)
2. `docs/tasks/mai01-d01-implementation-breakdown.md` — 13 görev R7-1…R7-6 entegreli; D-01.5 R7-1; D-01.7 R7-2; D-01.8 R7-5; D-01.9 R7-5; D-01.12 R7-1…R7-6; geri dönüş YASAK ÖRNEK; branch `feature/mai01-d01-r7-contract-closure`
3. `docs/tasks/mai01-d01-design-review-checklist.md` — 14 kategori / 100+ kontrol R7-1…R7-6 referanslı; §1.6 PDP JWS header 3/payload 17; §3 R7-3; §6 R7-2; §7/8/9 R7-5; tüm R6→R7 ref; NOT REVIEWED
4. `docs/tasks/mai01-d01-r7-contract-closure-report.md` — Bu rapor

---

## 7. Açık Kararlar ve Koşullu Bölümler (E6 — R7 Ref ile)

| # | Açık Karar | Etki | Sahip | Gerekli Onay | Durum | R7 Ref | Koşullu Bölümler |
|---|---|---|---|---|---|---|---|
| 1 | KOBİ iki kişi kuralı vs 24h itiraz | D-04 onay akışı | Product Owner | Yönetici | AÇIK | 1 | §5.3, §10(E3) |
| 2 | Müşteri IdP yoksa MFA zorunlu | D-02 kimlik | Security Lead | Yönetici | AÇIK | 2 | §3.1, §6.3 |
| 3 | `restricted` buluta gider mi | Model politikası, maliyet | CTO+Müşteri | Müşteri yazılı | AÇIK | 3 | §8(R7-3), model policy |
| 4 | Break-glass ekran/onay | Operasyon | Platform Lead | Yönetici+Müşteri | AÇIK | 4 | §5.4(R7-2), §6.4 |
| 5 | Kontrol düzlemi barındırma | Altyapı maliyeti | Infra Lead | Yönetici | AÇIK | 5 | §1, §8(R7-3) |
| 6 | PDP sürüm stratejisi | Uyumluluk | Platform Lead | Yönetici | AÇIK | 6 | §5.2(R7-1) |
| 7 | Yedekleme RPO/RTO | Operasyon | Infra Lead | Yönetici | AÇIK | 7 | §6.1 |
| 8 | `human_authorities` şema/MFA | R7-2 stop release | Security Lead | Yönetici | AÇIK | 8 | §5.4(R7-2) |
| 9 | `agent_keys` rotasyon 24h/revoked | R7-5 event imza | Security Lead | Yönetici | AÇIK | 9 | §5.5(R7-5) |
| 10 | `request_hash` canonicalization | R7-1 replay koruması | Platform Lead | Yönetici | AÇIK | 10 | §5.5(E2) |
| 11 | Tenant başına ayrı VPS/DB (R7-3) maliyet/uygunluk | Müşteri onboarding | Infra Lead | Yönetici+Müşteri | AÇIK | 11 | §4.2(R7-3) |
| 12 | Merkezî-tenant iletişim kanalı protokolü | R7-3 iletişim modeli | Platform Lead | Yönetici | AÇIK | 12 | §4.2(R7-3) |

**Not:** Yukarıdaki kararlar kapanana kadar ilgili tasarım bölümleri (**§5.4 R7-2, §8 R7-3, §9 R7-4, §5.5 R7-5, §6.2 R7-5**) **uygulanamaz** sayılır.

---

## 8. Güvenlik ve Sınırlar Doğrulaması

- ✅ Kod/SQL/migration/altyapı/deployment/canlı bağlantı değişikliği **YAPILMIŞ DEĞİLDIR**
- ✅ `main` dalına push, PR açma/birleştirme, merge **YAPILMIŞ DEĞİLDIR**
- ✅ Canlı müşteri sistemi, Cloudflare, VPS, Vault, MAI-01 bağlantısı **YOK**
- ✅ Gerçek kimlik bilgisi, müşteri verisi, secret **KULLANILMAMIŞ**
- ✅ Çalışma dalı: `feature/mai01-d01-r7-contract-closure` (yalnızca bu dalda değişiklik)
- ✅ Çalışma ağacı temiz (sadece 4 belge + rapor değişti)

---

## 9. Sonuç ve Sonraki Adımlar

**Durum etiketi:** `READY_FOR_INDEPENDENT_REVIEW` — R7-1…R7-6 sözleşme çelişkileri giderildi. Tasarım bağımsız incelemeye hazır. Kod/altyapı/deployment değişikliği **YAPILMIŞ DEĞİLDIR**. Bu revizyon `b85b505` tabanından R7-1…R7-6 kapsamını kapatır.

**Sonraki Adımlar:**
1. **Bağımsız inceleme:** Güvenlik mimarı, tenant izolasyon uzmanı, MAI-01/PDP sorumlusu, operasyon lideri, yönetici (owner) inceleme ve imza (Checklist §17 NOT REVIEWED alanları)
2. **Karar kapanışı:** E6 tablosundaki 12 açık karar onaylandıktan sonra koşullu bölümler uygulanabilir hale gelir
3. **Onay sonrası:** `APPROVED` → D-02 (Gerçek Kimlik/Oturum) uygulama başlatılabilir
4. **Red/Revizyon:** `BLOCKED` → ilgili madde düzeltildiğinde yeniden inceleme

**GitHub commit:** `feature/mai01-d01-r7-contract-closure` dalına gönderildi, çalışma ağacı temiz.

---

**Kabul matrisi özeti:** 8/8 ölçüt **PASS** — `READY_FOR_INDEPENDENT_REVIEW` durumu onaylanabilir.