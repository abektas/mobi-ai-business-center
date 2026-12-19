# MAI-01 D-01-R2 — Hedefli Tasarım Düzeltme Raporu

**Durum:** `REVISION_COMPLETE` — R2-1…R2-6 hedeflenmiş revizyon tamamlandı
**Tarih:** 2026-12-19
**Revizyon dalı:** `feature/mai01-d01-r2-targeted-revision` @ `891e565` tabanından
**Kaynak görev:** `docs/tasks/mai01-d01-r2-hedefli-tasarim-duzeltme-gorevi.md`
**Yürütücü:** Hermes Agent (mobi-isci)

---

## 1. Revizyon Özeti

D-01 güvenilir sunucu katmanı tasarımı, önceki incelemede belirlenen **6 hedeflenmiş düzeltme (R2-1…R2-6)** kapsamında revize edildi. Dört ana teslim belgesi birbiriyle tutarlı şekilde güncellendi:

| Belge | Değişim Kapsamı |
|---|---|
| `docs/architecture/mai01-trusted-server-and-data-architecture.md` | R2-1: Tenant başına ayrı DB (RLS yok), R2-2: EdDSA tek algoritma JWS, R2-3: human_authority tek yetki, R2-4: Güvenli rollback (bypass/destructive yok), R2-5: Private key Vault-only, R2-6: Audit seq+hash+bagmsız imza; GÜV matrisi, açık kararlar, PROPOSAL temizliği |
| `docs/tasks/mai01-d01-implementation-breakdown.md` | 13 görev R2-1…R2-6 entegreli güncellendi; kabul kriterleri, negatif test matrisleri, geri dönüş planları |
| `docs/tasks/mai01-d01-design-review-checklist.md` | 14 kategori / 100+ kontrol R2-1…R2-6 referanslı; GÜV izlenebilirlik, R2 ref, NOT REVIEWED |
| `docs/tasks/mai01-d01-r2-revision-report.md` | Bu rapor |

**Kod/SQL/migration/altyapı değişikliği YAPILMIŞ DEĞİLDIR.** Sadece tasarım ve dokümantasyon revizyonu.

---

## 2. Hedefli Düzeltme Kapatma Durumu (R2-1…R2-6)

| Bloklayıcı | Açıklama | Tasarım Kapatma Mekanizması | Belge Referansı |
|---|---|---|---|
| **R2-1** | PostgreSQL tenant izolasyonu: tenant bağlamı güven sınırı | **Tenant başına ayrı PostgreSQL instance/veritabanı** (RLS gerekmez); kontrol düzlemi tenant-specific credential/Vault path ile bağlanır; cross-tenant connection pool reuse yok; background job tenant_id zorunlu; admin erişimi tenant-specific credential + MFA | §4.2 (R2-1), D-01.2 |
| **R2-2** | PDP JWS sözleşmesi: tek algoritma EdDSA, kanonik payload | **EdDSA/Ed25519 tek algoritma**; HS256/HMAC referansları PDP karar imzasından kaldırıldı; JWS header (`alg`,`kid`,`typ`) sabit; payload: `iss`,`aud`,`jti`,`request_id`,`tenant_id`,`actor_id`,`actor_type`,`agent_id`,`agent_manifest_hash`,`action`,`resource`,`payload_hash`(kanonik JSON),`policy_version`,`decision`,`issued_at`,`expires_at`; alg allowlist EdDSA; issuer/audience; alan eşitliği; payload_hash kanonik JSON; key rotation/JWKS; clock skew ±5dk; expiry; JTI replay; fail-closed; tam örnek JWS + 15 senaryo negatif test matrisi | §5.2 (R2-2), D-01.5 |
| **R2-3** | Danışman stop kaldırma: tek yetki kaynağı human_authority | **Owner/agent/servis hesabı tek başına KALDIARAMAZ**; sadece `human_authority` kaydı (`scope: advisor_stop.release`, `mfa_required:true`, `valid_from/until`, `break_glass:bool`, `approved_by_owner_auditor`) + MFA + PDP R09 release kararı; owner/manager/agent/service account tek başına reddedilir; kararsızlıkta stop DEVAM EDER; break-glass 4h TTL, owner+auditor onaylı; 10 senaryo negatif test matrisi | §5.4 (R2-3), D-01.7 |
| **R2-4** | Güvenli rollback: bypass/destructive yok, expand/contract | **Yasaklanan adımlar listesi** (middleware bypass, mock PDP, test atlama, dev Vault, volume silme, DROP SCHEMA CASCADE, audit lock kaldırma); güvenlik kapıları asla bypass edilmez; DEGRADED_MODE; mock guard (production'da MOCK_PDP/SIMULATION/VAULT_DEV_MODE → startup FAIL); expand/contract migration; backup doğrulama; rollback adımları tablosu (ön koşul/izinli/yasak/veri etkisi/doğrulama/başarısızlıkta davranış); negatif testler | §9 (R2-4), D-01.1/4/5/9 |
| **R2-5** | Ajan private key saklama: merkezi DB'de YOK, Vault-only | `agent_keys` **yalnız public key + metadata** (`key_id`, `public_key`, `allowed_event_types[]`, `valid_from/until`, `revoked`); **private key hiçbir merkezi/tenant DB tablosunda/kolonunda plaintext veya şifreli uygulama kolonu olarak saklanmaz**; private key ajan runtime'ındaki secret manager/HSM/OS keystore/Vault'ta (`secret/data/agent/{tenant_id}/{agent_id}/private_key`); PDP signing key de Vault'ta; 24h rotasyon gerekçelendirilmişse öneri; `private_key` kolonu/tablo alanı belgelerde YOK | §5.5 (R2-5), D-01.2/6/9 |
| **R2-6** | Audit append sıralaması + bağımsız imza anahtarı | `audit_log` **`seq` monotonik + `prev_hash`** + `audit_head` tablosu; `seq` + `head_hash` atomik transaction içinde (`pg_advisory_xact_lock` / `FOR UPDATE`); `seq` atlamaz, duplicate `correlation_id` reddedilir; **hash chain tek başına WORM DEĞİL**; harci imzalı export **tenant bağımsız anahtarla** (Ed25519, Vault `tenant/{id}/audit_signing_key`); merkezi sistem ele geçirilse tenant export bağımsız doğrulanabilir; rejected denemeler audit; 7 senaryo negatif test matrisi | §6.2 (R2-6), D-01.8 |

---

## 3. Ek Teknik Düzeltme Durumu (E1–E6) — R2 Referanslı

| Ek | R2 Referans | Kapatma Mekanizması | Belge Referansı |
|---|---|---|---|
| **E1** | R2-5 | `agent_keys` public key only; private key Vault-only; 24h rotasyon gerekçelendirilmişse öneri | §5.5 (R2-5), D-01.2/6 |
| **E2** | R2-2 | `idempotency_keys` PK=`(tenant_id,key)` + `request_hash` (SHA-256 kanonik JSON); atomic conflict 409; kalıcı 2 yıl TTL | §5.5 (E2), D-01.2/4/6 |
| **E3** | — | `voter_type='human'` PK; `decision_hash` zorunlu; PDP nihai karar (`approval_decide`); SERIALIZABLE/advisory lock; üyelik değişimi → oylar iptal + token revocation | §10 (E3), D-01.6 |
| **E4** | R2-6 | `pg_advisory_xact_lock`/`FOR UPDATE` append; hash chain not WORM; tenant bağımsız imzalı export (tenant audit key); rejected denemeler audit | §6.2 (R2-6), D-01.8 |
| **E5** | — | Access token 15dk + refresh rotation + `rev_version`; membership/authority UPDATE → `jti` blacklist + `rev_version` artışı → 401 `SESSION_REVOKED`; MFA kritik işlemlerde | §3.1/6.3/10 (E5), D-01.3/4/6 |
| **E6** | — | 11 açık karar tablo (R2 Ref ile eşleşen); PROPOSAL etiketi; koşullu tasarım bölümleri işaretlendi | §12 (E6), Checklist §15 |

---

## 4. Dosyalar Arası Tutarlılık Doğrulaması

| Tutarlılık Alanı | Durum | Not |
|---|---|---|
| Terim / rol / alan adı | ✅ | `human_authorities`, `agent_keys`, `audit_head`, `approval_reference`/`decision_hash`/`request_hash`/`jti`/`rev_version`/`seq`/`head_hash` tutarlı |
| Güvenlik sınırı tanımı | ✅ | Her üç belgede "birincil güven sınırı = Business Center API (tenant VPS)" + tenant başına ayrı DB |
| R2-1…R2-6 referansları | ✅ | Mimari belge (§4.2 R2-1, §5.2 R2-2, §5.4 R2-3, §8/9 R2-4, §5.5 R2-5, §6.2 R2-6), Breakdown (her görev R2 ref), Checklist (her kategori R2 ref) |
| GÜV izlenebilirlik matrisi | ✅ | §11 matrisi 8×8, her GÜV R2-1…R2-6 ref ile eşleşiyor |
| Açık kararlar (E6) | ✅ | §12 tablo 11 karar (+1 R2-1 için), Checklist §15 ile eşleşiyor |
| PROPOSAL referans temizliği | ✅ | Tablolarda `(PROPOSAL)` etiketi, mimari belge §14 "Tüm PROPOSAL belgeler onaylanmadıkça uygulama başlatılamaz" |
| Koşullu tasarım bölümleri | ✅ | §5.4 R2-3, §8 R2-4, §9 R2-4, §5.5 R2-5, §6.2 R2-6 "ilgili karar kapanana kadar uygulanamaz" notu |

---

## 5. Kabul Ölçütleri Gerçekleşimi (Revizyon Görevi §5)

| Ölçüt | Gerçekleşme | Kanıt |
|---|---|---|
| 1. R2-1…R2-6 tüm belgelerde tutarlı ve kanıtlanabilir şekilde ele alındı | ✅ | §2 tablosu + mimari belge + breakdown + checklist |
| 2. PostgreSQL tenant güven sınırı GUC-only varsayımına dayanmıyor; çözülmemiş mimari seçim açık karar olarak işaretli | ✅ | §4.2 (R2-1): tenant başına ayrı DB esas seçenek; ortak DB+RLS reddedildi; açık karar #11 |
| 3. PDP için tek algoritma (EdDSA) ve tam, kanonik, işlem-bağlı JWS sözleşmesi mevcut | ✅ | §5.2 (R2-2): EdDSA tek algoritma, JWS header/payload sözleşmesi, payload_hash kanonik JSON, 15 senaryo negatif test |
| 4. Stop kaldırma hiçbir belgede owner/manager/agent/service-only ile mümkün görünmüyor | ✅ | §5.4 (R2-3): sadece `human_authority` + MFA + PDP R09; 10 negatif test (owner/agent/service account reddi) |
| 5. Private key DB saklama yaklaşımı tamamen kaldırıldı | ✅ | §5.5 (R2-5): `agent_keys` public key only; private key Vault-only; `private_key` kolonu/tablo alanı belgelerde YOK; grep kontrolü |
| 6. Rollback ve migration planında bypass/destructive/lock-disabling talimat kalmadı | ✅ | §9 (R2-4): yasaklanan adımlar listesi + rollback adımları tablosu; mock guard; expand/contract |
| 7. Audit sıralama (`seq`+`head_hash` atomik) ve tenant bağımsız imza anahtarı sözleşmesi tutarlı | ✅ | §6.2 (R2-6): `seq` monotonik + `audit_head` atomik; tenant bağımsız imza anahtarı; 7 negatif test |
| 8. Checklist dosyası commit diff'inde güncellenmiş ve bağımsız inceleme için boş bırakılmış | ✅ | Checklist `NOT REVIEWED`; R2-1…R2-6 referanslı; 14 kategori/100+ kontrol |
| 9. Dört belge arasında çelişki taraması raporlandı | ✅ | Bu rapor §4 tutarlılık doğrulaması |
| 10. Kod/SQL/migration/altyapı/deployment/live connection yapılmadığı teyidi | ✅ | Sadece tasarım/dokümantasyon; `feature/mai01-d01-r2-targeted-revision` branch'inde |

---

## 6. Değişiklik Özeti (Commit Bazlı)

| Commit | Dosyalar | Açıklama |
|---|---|---|
| `891e565` (baz) | 4 belge | Önceki D-01 revizyon (R1–R5 + E1–E6) |
| Bu R2 revizyon | 4 belge + rapor | R2-1…R2-6 hedeflenmiş revizyon: tenant başına ayrı DB (R2-1), EdDSA JWS (R2-2), human_authority stop release (R2-3), güvenli rollback (R2-4), private key Vault-only (R2-5), audit seq+bağımsız imza (R2-6); GÜV matrisi, açık kararlar (11), PROPOSAL temizliği, checklist NOT REVIEWED |

**Değişen dosyalar:**
1. `docs/architecture/mai01-trusted-server-and-data-architecture.md` — Ana mimari belge (R2-1…R2-6 kapatma, GÜV matris, E6 açık kararlar 11, PROPOSAL temizliği)
2. `docs/tasks/mai01-d01-implementation-breakdown.md` — 13 görev R2-1…R2-6 entegreli; kabul kriterleri, negatif test matrisleri, geri dönüş planları
3. `docs/tasks/mai01-d01-design-review-checklist.md` — 14 kategori/100+ kontrol R2-1…R2-6 referanslı; NOT REVIEWED; GÜV matris R2 ref
4. `docs/tasks/mai01-d01-r2-revision-report.md` — Bu rapor

---

## 7. Açık Kararlar ve Koşullu Bölümler (E6 — R2 Ref ile)

| # | Açık Karar | Etki | Sahip | Gerekli Onay | Durum | R2 Ref | Koşullu Bölümler |
|---|---|---|---|---|---|---|---|
| 1 | KOBİ iki kişi kuralı vs 24h itiraz | D-04 onay akışı | Product Owner | Yönetici | AÇIK | 1 | §5.3, §10(E3) |
| 2 | Müşteri IdP yoksa MFA zorunlu | D-02 kimlik | Security Lead | Yönetici | AÇIK | 2 | §3.1, §6.3 |
| 3 | `restricted` buluta gider mi | Model politikası, maliyet | CTO+Müşteri | Müşteri yazılı | AÇIK | 3 | §8(R2-4), model policy |
| 4 | Break-glass ekran/onay | Operasyon | Platform Lead | Yönetici+Müşteri | AÇIK | 4 | §5.4(R2-3), §6.4 |
| 5 | Kontrol düzlemi barındırma | Altyapı maliyeti | Infra Lead | Yönetici | AÇIK | 5 | §1, §8(R2-4) |
| 6 | PDP sürüm stratejisi | Uyumluluk | Platform Lead | Yönetici | AÇIK | 6 | §5.2(R2-2) |
| 7 | Yedekleme RPO/RTO | Operasyon | Infra Lead | Yönetici | AÇIK | 7 | §6.1 |
| 8 | `human_authorities` şema/MFA | R2-3 stop release | Security Lead | Yönetici | AÇIK | 8 | §5.4(R2-3) |
| 9 | `agent_keys` rotasyon 24h/revoked | R2-5 event imza | Security Lead | Yönetici | AÇIK | 9 | §5.5(R2-5) |
| 10 | `request_hash` canonicalization | R2-2 replay koruması | Platform Lead | Yönetici | AÇIK | 10 | §5.5(E2) |
| 11 | Tenant başına ayrı VPS/DB (R2-1) maliyet/uygunluk | Müşteri onboarding | Infra Lead | Yönetici+Müşteri | AÇIK | 11 | §4.2(R2-1) |

**Not:** Yukarıdaki kararlar kapanana kadar ilgili tasarım bölümleri (**§5.4 R2-3, §8 R2-4, §9 R2-4, §5.5 R2-5, §6.2 R2-6**) **uygulanamaz** sayılır.

---

## 8. Güvenlik ve Sınırlar Doğrulaması

- ✅ Kod/SQL/migration/altyapı/deployment değişikliği **YAPILMIŞ DEĞİLDIR**
- ✅ `main` dalına push, PR açma/birleştirme, merge **YAPILMIŞ DEĞİLDIR**
- ✅ Canlı müşteri sistemi, Cloudflare, VPS, Vault, MAI-01 bağlantısı **YOK**
- ✅ Gerçek kimlik bilgisi, müşteri verisi, secret **KULLANILMAMIŞ**
- ✅ Çalışma dalı: `feature/mai01-d01-r2-targeted-revision` (yalnızca bu dalda değişiklik)
- ✅ Çalışma ağacı temiz (sadece 4 belge + rapor değişti)

---

## 9. Sonraki Adımlar

1. **Bağımsız inceleme:** Güvenlik mimarı, tenant izolasyon uzmanı, MAI-01/PDP sorumlusu, operasyon lideri, yönetici (owner) inceleme ve imza (Checklist §17 NOT REVIEWED alanları)
2. **Karar kapanışı:** E6 tablosundaki 11 açık karar onaylandıktan sonra koşullu bölümler uygulanabilir hale gelir
3. **Onay sonrası:** `APPROVED` → D-02 (Gerçek Kimlik/Oturum) uygulama başlatılabilir
4. **Red/Revizyon:** `BLOCKED` → ilgili madde düzeltildiğinde yeniden inceleme

---

**Durum etiketi:** `REVISION_COMPLETE` — R2-1…R2-6 hedeflenmiş revizyon tamamlandı. Tasarım bağımsız incelemeye hazır. Kod/altyapı/deployment değişikliği **YAPILMIŞ DEĞİLDIR**. Bu revizyon `891e565` tabanından R2-1…R2-6 kapsamını kapatır.