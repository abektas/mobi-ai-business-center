# MAI-01 / Workers — Business Center Entegrasyon Sözleşmesi

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-D (BC-SaaS-P0-D)
**Repo:** abektas/mobi-ai-business-center (dokümantasyon); abektas/mobi-ai-workers (kaynak, doğrulanamadı)
**Workers HEAD:** e8a1222c (main) — `git ls-remote` ile doğrulanmış
**Workers kaynak denetimi:** BLOCKED — clone engellendi; GitHub API ve web sayfası erişimi 404

---

## 1. Ürün Sınırı

| Bileşen | Rol | Konum |
|---|---|---|
| **Business Center** | Ana SaaS ürünü, merkezi kontrol düzlemi, müşteri arayüzü | Mobi AI kontrolünde, merkezi |
| **MAI-01 / Workers** | Müşteri ortamında çalışan güvenlik/politik bileşeni | Müşteri bilgisayarı / VPS / izole sunucu |
| **Hermes** | Müşteri başına izole ajan yürütme motoru | Müşteri ortamı |

---

## 2. Değişmez Kararlar

1. Business Center ana ürün, müşteri arayüzü ve merkezi SaaS kontrol düzlemidir.
2. MAI-01 / Workers; ajan kimliği ve yetkisi, görev/eylem sınırları, PDP kararı, insan onayı, bütçe kontrolü, Danışman durdurması ve audit için güvenlik katmanıdır.
3. PDP'nin tek politika otoritesi müşteri tarafındaki MAI-01 bileşenidir. Merkezi SaaS, Hermes veya Yönetici Hermes PDP kararını geçersiz kılamaz.
4. Hermes ve Workers müşteri bilgisayarında veya müşteriye tahsis edilmiş izole sunucu/VPS ortamında çalışır.
5. Müşterinin özel dosyaları, hafızası, promptları, ham çıktıları, ticari verileri, sırları ve MCP/OAuth tokenları merkezi SaaS'a taşınmaz.
6. Merkezi SaaS'a yalnızca açıkça izin verilen asgari operasyon metadata'sı ve güvenli sonuç özeti aktarılır.
7. Müşteri ortamı merkezi SaaS'a tenant-bound outbound mTLS bağlantısını kendisi başlatır.
8. Keyfi uzaktan komut, shell, terminal, dosya sistemi veya müşteri DB erişimi oluşturulmaz.
9. D-01/D-01.1 kapsamı, dosyaları, kabul kriterleri ve sırası değiştirilmez.

---

## 3. Entegrasyon Sözleşmesi (API / Olay)

### 3.1 PDP İstek/Yanıt Şeması

| Alan | Tür | Açıklama |
|---|---|---|
| `request_id` | UUID | İstek kimliği, idempotency anahtarı |
| `tenant_id` | string | Müşteri tenant kimliği |
| `agent_id` | string | Ajan kimliği |
| `task_id` | string | Görev kimliği |
| `action_id` | string | Eylem kimliği |
| `action_type` | enum | task.execute, task.cancel, config.read, etc. |
| `correlation_id` | UUID | Zincir / eylemsel korelasyon |
| `timestamp` | ISO-8601 | İstek zamanı |
| `ttl_seconds` | int | Talimatın geçerlilik süresi |
| `signature` | string | Imzalı talimat (HMAC / JWT / JWS) |
| `payload_hash` | string | Kanonikleştirilmiş payload hash (RFC 8785 / JCS) |
| `policy_version` | string | Uygulanacak politika sürümü |

Yanıt:
| Alan | Tür | Açıklama |
|---|---|---|
| `decision` | enum | ALLOW / DENY / REQUIRE_APPROVAL |
| `rule_id` | string | Uygulanan politika kuralı kimliği |
| `reason` | string | Karar gerekçesi |
| `ttl_seconds` | int | Yanıt geçerlilik süresi |
| `signature` | string | PDP imzası |

### 3.2 ALLOW / DENY / REQUIRE_APPROVAL Semantiği

- **ALLOW:** Eylem yürütülür; olay ve audit kaydı oluşturulur.
- **DENY:** Eylem yürütülmez; kural ve neden denetim kaydına yazılır; müşteriye bildirilir.
- **REQUIRE_APPROVAL:** Eylem bekletilir; insan onayı beklenir; onay tükendiğinde yürütülür veya zaman aşımına uğrar.

### 3.3 Kimlikler ve Bağlam

- `tenant_id`: Müşteri izolasyon sınırı; çapraz tenant erişim DENY.
- `agent_id`: Ajan kimliği; manifest sürümü ile birlikte imzalanır.
- `task_id`: Görev kimliği; durum geçişleriyle ilişkilidir.
- `action_id`: Tek kullanımlık eylem kimliği; tekrar çalıştırma koruması.
- `correlation_id`: Zincir içi olay korelasyonu.

### 3.4 İmzalı, Tenant-Bound, Süreli Talimat

- Her talimat tenant kimliği ile bağlanır.
- Talimat imzalanır (PDP tarafında doğrulanabilir).
- `ttl_seconds` ile süresi sınırlanır; süresi dolan talimat reddedilir.
- Replay koruması: aynı `action_id` iki kez kullanılamaz.

### 3.5 Timeout, Retry, Idempotency, Sıra/Ölüm Bütünlüğü

- Timeout: Eylem belirli süre içinde tamamlanmazsa askıya alınır.
- Retry: Aynı eylemin tekrar çalıştırılması idempotent olmalıdır.
- Idempotency: `request_id` / `action_id` üzerinden tek işlenme garantisi.
- Sıra/olay bütünlüğü: Olaylar kronolojik sırayla işlenir; kayıp olay tespiti.
- Bağlantı kesintisi: Müşteri tarafında kuyruğa alınır; bağlantı geri döndüğünde işleme devam eder.

### 3.6 Audit Olayları ve Güvenli Metadata Aktarım Allowlist

Audit olayı (yalınca INSERT, `prev_hash` zinciri):
- `event_id`, `tenant_id`, `agent_id`, `task_id`, `action_id`, `decision`, `rule_id`, `timestamp`, `actor`, `reason`, `prev_hash`, `signature`

Güvenli metadata aktarım allowlist (merkeze giden):
- `agent_id`, `agent_role`, `task_id`, `task_status`, `task_started_at`, `task_finished_at`, `decision`, `error_code`, `security_event_category`, `permission_metrics`, `usage_cost_summary`

Yasak (merkeze asla aktarılmaz):
- Görev metni, dosya, belge, e-posta, CRM/ERP içeriği
- Restricted içerik, özel hafıza, prompt, ham model çıktısı
- Sırlar, API anahtarları, MCP/OAuth tokenları

---

## 4. İş Akışı

```
Kullanıcı talevi
    │
    ▼
Müşteri tenant Hermes ortamı
    │
    ├─> Yerel PDP (MAI-01) — ALLOW / DENY / REQUIRE_APPROVAL
    │       │
    │       ├─ ALLOW  → İzinli eylem → Olay / Audit → Müşteri connector → Business Center
    │       ├─ DENY   → Reddedildi → Audit → Müşteriye bildirim
    │       └─ REQUIRE_APPROVAL → Insan onayı → (onaylandıysa) eylem
    │
    └─ Danışman stop → Tüm yürütme yollarını keser (kaldırılamaz)
```

---

## 5. Test Matrisi

| Senaryo | Beklenen davranış |
|---|---|
| PDP DENY | Eylem başlamaz; audit kaydı oluşturulur |
| PDP REQUIRE_APPROVAL | Eylem bekletilir; insan onayı gerekiyor |
| Danışman stop | Tüm yürütme yolları kesilir; kaldırılamaz |
| Replay (aynı action_id) | İkinci kullanım reddedilir |
| Timeout | Eylem askıya alınır; kuyruk korunur |
| Bağlantı kesintisi | Müşteri tarafında kuyruğa alınır; bağlantı geri geldiğinde devam |
| Çapraz tenant erişim | DENY |

---

## 6. Depo ve Kaynak Doğruluğu (P0-D'li kısım)

### 6.1 Doğrulanabilen bilgiler

| Özellik | Değer | Kanıt |
|---|---|---|
| Repo | abektas/mobi-ai-workers | `git ls-remote` ile doğrulandı |
| HEAD commit | e8a1222c | `git ls-remote` ile doğrulandı |
| Varsayılan dal | main | `git ls-remote` ile doğrulandı |
| Diğer dallar | review/independent-strategic-assessment, review/mobi-ai-current-state-update, review/r29-r11-independent-review, work/mobi-ai-architecture-review, work/r29-r11-review-findings-remediation | `git ls-remote --heads --tags` ile doğrulandı |

### 6.2 BLOCKED — Kaynak kodu, testler ve CI dosyalarına erişim

Aşağıdakiler **doğrulanamadı** (clone engellendi; GitHub API/web 404):

- Python kaynak dosyaları (`src/`, `workers/`, `pdp/`, vb.)
- Test dosyaları (`tests/`)
- Paketleme/build dosyaları (`setup.py`, `pyproject.toml`, `Dockerfile`, `requirements.txt`)
- CI workflow'ları (`.github/workflows/`)
- Commit geçmişi detayı (commit mesajları, yazar, tarih)
- Tagler
- `git ls-remote` dışındaki başka hiçbir ref veya nesne

### 6.3 UNKNOWN — MAI-01 / Workers yetenekleri

Aşağıdakiler **kaynak doğrulaması yapılmadığı için kesinleşmemiştir**:

- PDP motoru mevcut ve çalışır durumda mı?
- Ajan kimliği / yetki sistemi nasıl uygulanmış?
- Görev / eylem sınırları nasıl tanımlanmış?
- Insan onayı akışı nasıl çalışıyor?
- Bütçe kontrolü nasıl uygulanır?
- Danışman durdurma nasıl kontrol edilir?
- Audit zinciri nasıl kayıt altına alınır?
- Kaynak kodu var mı yoksa sadece derleme çıktısı mı?

**Kural:** Kaynak doğrulamasından bağımsız olarak hiçbir yetenek varsayılmaz. `UNKNOWN` olarak işaretlenir; kaynak erişildiğinde güncellenir.

---

## 7. Kapsam Dışı

- Kod, API, SQL, migration, UI veya altyapı değişikliği.
- Depoları birleştirme, kod kopyalama veya kontrolsüz cherry-pick.
- Canlı müşteri sistemine bağlanma veya müşteri verisi çekme.
- D-01/D-01.1 dosyalarını veya kabul kapılarını değiştirme.
- Yeni politika kuralını onaysız yürürlüğe koyma.

---

## 8. Teslimatlar

- `docs/architecture/mai01-workers-business-center-integration.md` (bu belge)
- `docs/architecture/mai01-workers-source-provenance-audit.md` (aşağıda)
- Gerekirse yalnızca dokümantasyon amaçlı API/event şema örnekleri.
- `docs/tasks/` altında sonraki uygulama işlerine ayrılabilecek, bağımlılıkları belirlenmiş task önerileri.

---

## 9. Kabul Kriterleri

- Workers kaynak kodunun hangi repo/branch/commit'te bulunduğu kanıtla belirtilir; bulunamıyorsa **BLOCKED** olarak raporlanır. (Şu an: repo var, commit e8a1222c, ama kaynak içeriği BLOCKED)
- Business Center ile Workers'ın sorumlulukları ve güven sınırları çakışmasızdır.
- PDP tek otorite olarak kalır ve merkezden atlanamaz.
- Müşteri verisi egress sınırı ve izinli metadata listesi açıkça tanımlıdır.
- Tenant-bound outbound mTLS ve imzalı talimat akışı belgelenmiştir.
- DENY, REQUIRE_APPROVAL, Danışman stop, replay, timeout ve bağlantı kesintisi için test matrisi vardır.
- Hiçbir repo birleştirme veya uygulama değişikliği yapılmamıştır.

---

## 10. Raporlama

Her iddia için dosya yolu, commit SHA, test/CI çıktısı veya kaynak referansı ver. Doğrulanamayanı varsayım olarak değil, açık **BLOCKED** / **UNKNOWN** olarak işaretle.
