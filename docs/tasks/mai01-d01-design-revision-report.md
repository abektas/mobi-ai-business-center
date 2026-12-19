# MAI-01 D-01 Tasarım Revizyon Raporu

**Durum:** `REVISION_READY_FOR_INDEPENDENT_REVIEW`
**Tarih:** 2026-12-19
**Revizyon dalı:** `feature/mai01-d01-design-revision` @ `fa081f7` tabanından
**Kaynak görev:** `docs/tasks/mai01-d01-tasarim-revizyon-gorevi.md`
**Yürütücü:** Hermes Agent (mobi-isci)

---

## 1. Revizyon Özeti

D-01 güvenilir sunucu katmanı tasarımı, önceki incelemede belirlenen **5 bloklayıcı (R1–R5)** ve **6 ek teknik düzeltme (E1–E6)** kapsamında revize edildi. Üç ana teslim belgesi birbiriyle tutarlı şekilde güncellendi:

| Belge | Değişim Kapsamı |
|---|---|
| `docs/architecture/mai01-trusted-server-and-data-architecture.md` | R1–R5 bloklayıcı kapatma mekanizmaları, E1–E6 teknik detaylar, GÜV izlenebilirlik matrisi, açık kararlar (E6), PROPOSAL referans temizliği |
| `docs/tasks/mai01-d01-implementation-breakdown.md` | 13 görev (D-01.1–D-01.13) R1–R5 + E1–E6 entegreli güncellendi; kabul kriterleri, negatif testler, geri dönüş planları revize edildi |
| `docs/tasks/mai01-d01-design-review-checklist.md` | 17 kategori / 100+ kontrol R1–R5 + E1–E6 için genişletildi; GÜV izlenebilirlik, E6 açık kararlar, imza alanları |

**Kod/SQL/migration/altyapı değişikliği YAPILMIŞ DEĞİLDIR.** Sadece tasarım ve dokümantasyon revizyonu.

---

## 2. Bloklayıcı Madde Kapatma Durumu (R1–R5)

| Bloklayıcı | Açıklama | Tasarım Kapatma Mekanizması | Belge Referansı |
|---|---|---|---|
| **R1** | PostgreSQL tenant izolasyonu / RLS — `current_setting` bypass riski | `FORCE RLS` + ayrı `app_runtime` rolü (BYPASSRLS yok) + `SET LOCAL` transaction scope + connection pool guard + background job guard + fail-closed (bağlam yoksa 0 rows) | §4.2 (R1), D-01.2 |
| **R2** | PDP imzası tam işlem bağlamına bağlanmıyordu | JWS imza: issuer, audience, key_id, alg (EdDSA), actor_id/type, agent_id+manifest_hash, action, resource, payload_hash, expires_at, jti; alg sabitleme, anahtar rotasyonu, issuer/audience, alan eşitliği, süre toleransı, iptal, replay/idempotency; fail-closed | §5.2 (R2), D-01.5 |
| **R3** | Danışman durdurması kaldırma — owner tek başına kaldıramaz | `human_authorities` tablo (MFA, scope, validity, break-glass 4h), PDP R09 release, owner/agent/servis hesabı reddi, kararsızlıkta stop devam eder | §5.4 (R3), D-01.7 |
| **R4** | Merkezi kontrol düzlemi / müşteri veri sınırı tutarsızlığı | Kontrol düzlemi = sadece meta/telemetry/operatör; veri düzlemi = tenant DB (tam müşteri verisi); merkezi `users`/`tenant_memberships` yok; telemetry allowlist; bulut modeli izinsiz kapalı | §8 (R4), D-01.2, D-01.6 |
| **R5** | Güvenli rollback / fail-closed — tehlikeli bypass adımları | Yasaklanan adımlar listesi; güvenlik kapıları asla bypass edilmez; güvenli mod (DEGRADED_MODE); mock guard (production'da MOCK_PDP/SIMULATION_MODE/VAULT_DEV_MODE → startup FAIL); expand/contract migration; veri koruyucu rollback | §9 (R5), D-01.1, D-01.4, D-01.5, D-01.9 |

---

## 3. Ek Teknik Düzeltme Durumu (E1–E6)

| Ek Düzeltme | Açıklama | Kapatma Mekanizması | Belge Referansı |
|---|---|---|---|
| **E1** | Ajan olay kimliği ve anahtar kaydı | `agent_keys` tablo (tenant_id, agent_id, public_key, allowed_event_types[], valid_from/until, revoked); olay imzalama/doğrulama agent_keys ile; rotasyon 24h geçiş | §5.5 (E1), D-01.2, D-01.6 |
| **E2** | Idempotency güçlendirme | PK = `(tenant_id, key)` + `request_hash` (SHA-256 canonical JSON); aynı key+hash → güvenli tekrar; farklı hash → 409; atomic `INSERT ... ON CONFLICT`; kalıcı 2 yıl TTL | §5.5 (E2), D-01.2, D-01.4, D-01.6 |
| **E3** | Onay akışı güçlendirme | `voter_type='human'` PK; `decision_hash` zorunlu; PDP nihai karar (`approval_decide`); SERIALIZABLE/advisory lock yarış koruması; üyelik değişimi → oylar iptal + token revocation | §10 (E3), D-01.6 |
| **E4** | Audit bütünlüğü güçlendirme | `pg_advisory_xact_lock` / serializable append; hash chain not WORM; harici imzalı export (tenant anahtarı ayrı); rejected denemeler audit; merkezi ele geçirilse tenant export bağımsız doğrulanabilir | §6.2, §10 (E4), D-01.8 |
| **E5** | Oturum ve yetki iptali | Access token 15dk + refresh rotation + `rev_version`; `tenant_memberships`/`human_authorities` UPDATE → `jti` blacklist + `rev_version` artışı → 401 `SESSION_REVOKED`; MFA kritik işlemlerde | §3.1, §6.3, §10 (E5), D-01.3, D-01.4, D-01.6 |
| **E6** | Tasarım statüsü ve açık kararlar | Tüm PROPOSAL belgeler `PROPOSAL (onay bekliyor)` etiketi; 10 açık karar tablosu (sahip, onay, durum); koşullu tasarım bölümleri işaretlendi | §12 (E6), Checklist §15 |

---

## 4. Dosyalar Arası Tutarlılık Doğrulaması

| Tutarlılık Alanı | Durum | Not |
|---|---|---|
| Terim / rol / alan adı | ✅ | `app_runtime`/`app_migrator`, `human_authorities`, `agent_keys`, `human_authorities`, `approval_reference`/`decision_hash`/`request_hash`/`jti`/`rev_version` tutarlı |
| Güvenlik sınırı tanımı | ✅ | Her üç belgede "birincil güven sınırı = Business Center API (tenant VPS)" |
| R1–R5, E1–E6 referansları | ✅ | Mimari belge (§4.2 R1, §5.2 R2, §5.4 R3, §8 R4, §9 R5, §10 E1–E6), Breakdown (her görev R/E ref), Checklist (her kategori R/E ref) |
| GÜV izlenebilirlik matrisi | ✅ | §11 matrisi 8×8, her GÜV R/E ref ile eşleşiyor |
| Açık kararlar (E6) | ✅ | §12 tablo 10 karar, Checklist §15 ile eşleşiyor |
| PROPOSAL referans temizliği | ✅ | Tablolarda `(PROPOSAL)` etiketi, mimari belge §14 "Tüm PROPOSAL belgeler onaylanmadıkça uygulama başlatılamaz" |
| Koşullu tasarım bölümleri | ✅ | §5.4 R3, §8 R4, §9 R5, §10 E3-E5 "ilgili karar kapanana kadar uygulanamaz" notu |

---

## 5. Kabul Ölçütleri Gerçekleşimi (Revizyon Görevi §5)

| Ölçüt | Gerçekleşme | Kanıt |
|---|---|---|
| 1. R1–R5 her biri mimari, iş paketi, checklist içinde ele alınmış | ✅ | §4.2, §5.2, §5.4, §8, §9 + D-01.2, D-01.5, D-01.7 + Checklist §3,5,6,8,11 |
| 2. E1–E6 her biri üç belgede tutarlı ele alınmış | ✅ | §5.5(E1,E2), §10(E3,E4,E5,E6) + D-01.2, D-01.4, D-01.5, D-01.6, D-01.7, D-01.8 + Checklist §7,10,5,8,13,15 |
| 3. RLS, PDP, stop, tenant sınırı, rollback için negatif senaryo yazılmış | ✅ | §4.2(R1.8), §5.2(R2 matris), §5.4(R3 tablo), §8(R4), §9(R5) + D-01.2, D-01.5, D-01.7, D-01.4, D-01.9 |
| 4. Idempotency, approval concurrency, audit append concurrency yarış koşulları açıklanmış | ✅ | §5.5(E2 atomic), §10(E3 SERIALIZABLE/advisory lock), §10(E4 pg_advisory_xact_lock) |
| 5. Merkezi/müşteri veri envanteri/akış diyagramı güncellenmiş | ✅ | §8 (R4) tablo + negatif test |
| 6. Tüm açık kararlar listelenmiş; varsayımla kapatılmamış | ✅ | §12 (E6) 10 karar tablo + Checklist §15 |
| 7. Eski tehlikeli rollback talimatları kaldırılmış | ✅ | §9 (R5) yasaklanan adımlar listesi + D-01.1, D-01.4, D-01.5, D-01.9 geri dönüş planları temizlendi |
| 8. Üç belge terim/rol/alan/sınır tutarlılığı | ✅ | Revizyon raporu §4 doğrulama |

---

## 6. Değişiklik Özeti (Commit Bazlı)

| Commit | Dosyalar | Açıklama |
|---|---|---|
| `fa081f7` (baz) | 3 belge | Orijinal D-01 tasarımı |
| Bu revizyon | 3 belge + rapor | R1–R5 + E1–E6 kapatma, PROPOSAL temizliği, tutarlılık |

**Değişen dosyalar:**
1. `docs/architecture/mai01-trusted-server-and-data-architecture.md` — Ana mimari belge (R1–R5, E1–E6, GÜV matris, E6 açık kararlar, PROPOSAL temizliği)
2. `docs/tasks/mai01-d01-implementation-breakdown.md` — 13 görev R1–R5+E1–E6 entegreli güncellendi
3. `docs/tasks/mai01-d01-design-review-checklist.md` — 17 kategori/100+ kontrol R/E ref ile genişletildi
4. `docs/tasks/mai01-d01-design-revision-report.md` — Bu rapor

---

## 7. Açık Kararlar ve Koşullu Bölümler (E6)

| # | Açık Karar | Etki | Sahip | Gerekli Onay | Durum | Koşullu Bölümler |
|---|---|---|---|---|---|---|
| 1 | KOBİ iki kişi kuralı vs 24h itiraz | D-04 onay akışı | Product Owner | Yönetici | AÇIK | §5.3, §10(E3) |
| 2 | Müşteri IdP yoksa MFA zorunlu | D-02 kimlik | Security Lead | Yönetici | AÇIK | §3.1, §6.3 |
| 3 | `restricted` buluta gider mi | Model maliyet | CTO+Müşteri | Müşteri yazılı | AÇIK | §8(R4), model policy |
| 4 | Break-glass ekran/onay | Operasyon | Platform Lead | Yönetici+Müşteri | AÇIK | §5.4(R3), §6.4 |
| 5 | Kontrol düzlemi barındırma | Altyapı maliyeti | Infra Lead | Yönetici | AÇIK | §1, §8(R4) |
| 6 | PDP sürüm stratejisi | Uyumluluk | Platform Lead | Yönetici | AÇIK | §5.2(R2) |
| 7 | Yedekleme RPO/RTO | Operasyon | Infra Lead | Yönetici | AÇIK | §6.1 |
| 8 | `human_authorities` şema/MFA | R3 stop release | Security Lead | Yönetici | AÇIK | §5.4(R3) |
| 9 | `agent_keys` rotasyon 24h/revoked | E1 event imza | Security Lead | Yönetici | AÇIK | §5.5(E1) |
| 10 | `request_hash` canonicalization | E2 replay | Platform Lead | Yönetici | AÇIK | §5.5(E2) |

**Not:** Yukarıdaki kararlar kapanana kadar ilgili tasarım bölümleri (**§5.4 R3, §8 R4, §9 R5, §10 E3–E5**) **uygulanamaz** sayılır.

---

## 8. Güvenlik ve Sınırlar Doğrulaması

- ✅ Kod/SQL/migration/altyapı/deployment değişikliği **YAPILMIŞ DEĞİLDIR**
- ✅ `main` dalına push, PR açma/birleştirme, merge **YAPILMIŞ DEĞİLDIR**
- ✅ Canlı müşteri sistemi, Cloudflare, VPS, Vault, MAI-01 bağlantısı **YOK**
- ✅ Gerçek kimlik bilgisi, müşteri verisi, secret **KULLANILMAMIŞ**
- ✅ Çalışma dalı: `feature/mai01-d01-design-revision` (yalnızca bu dalda değişiklik)
- ✅ Çalışma ağacı temiz (sadece 3 belge + rapor değişti)

---

## 9. Sonraki Adımlar

1. **Bağımsız inceleme:** Güvenlik mimarı, tenant izolasyon uzmanı, MAI-01/PDP sorumlusu, operasyon lideri, yönetici (owner) inceleme ve imza
2. **Karar kapanışı:** E6 tablosundaki 10 açık karar onaylandıktan sonra koşullu bölümler uygulanabilir hale gelir
3. **Onay sonrası:** `APPROVED` → D-02 (Gerçek Kimlik/Oturum) uygulama başlatılabilir
3. **Red/Revizyon:** `BLOCKED` → ilgili madde düzeltildiğinde yeniden inceleme

---

**Durum etiketi:** `REVISION_READY_FOR_INDEPENDENT_REVIEW` — Bu etiket uygulama onayı **değildir**; yalnızca tasarım belgesi bağımsız incelemeye hazır olduğunu bildirir.
