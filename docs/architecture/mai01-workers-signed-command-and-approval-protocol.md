# MAI-01 / Workers İmzalı Talimat ve Onay Protokolü

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION (rev. 2 — P0 zorunlu teknik düzeltme)
**Tarih:** 2026-12-20
**Görev:** BC-SaaS-P0-GAP-CLOSURE — Paket D (P0-D)
**Repo:** `abektas/mobi-ai-business-center`
**Dal:** `feature/business-center-saas-product-plan`
**Uygulama izni:** YOK

---

## 1. Amaç

P0-H denetiminde açık kalan P0-D kabul kriterlerini dokümantasyon seviyesinde somutlaştırmak. MAI-01 / Workers ile Business Center arasındaki entegrasyon protokolünü normatif olarak tanımlamak: imzalı talimat, PDP onayı, insan onayı, audit ve egress sınırları.

Bu belge uygulama kodu, SQL, migration, altyapı veya deployment değişikliği içermiyor. Kaynak kodun varlığı, main/release durumu veya CI başarısı yeniden doğrulanmadan iddia edilmez. Mevcut kaynak provenance belgesindeki doğrulanmış ve doğrulanmamış alanlar korundu. Bu görev kod entegrasyonu değildir.

---

## 2. Talimat İmzası ve Anahtar Yönetimi

### 2.1 İmza algoritması (güvenli varsayılan önerisi)

| Öğe | Öneri | Durum |
|---|---|---|
| **İmza algoritması** | Ed25519 (EdDSA); alternatif RS256 (2048 bit) veya ES256 (P-256) | PROPOSED — kararlaştırılmadı |
| **Canonical payload biçimi** | RFC 8785 (JCS) JSON kanonikleştirmesi | PROPOSED |
| **Hash algoritması** | SHA-512 (Ed25519 ile) / SHA-256 (RS256/ES256 ile) | PROPOSED |
| **Anahtar türü / uzunluğu** | Ed25519: 32 bayt; RS256: 2048 bit; ES256: P-256 | PROPOSED |

### 2.2 Anahtar yaşam döngüsü

| Öğe | Gereksinim | Durum |
|---|---|---|
| **Anahtar üretimi** | HSM veya şifreli anahtar deposu; parola ile korunan PEM dışarı aktarımı yok | PROPOSED |
| **Anahtar saklama** | Tenant/ortam ayrı anahtar havuzları; ortam değişkeni veya secret store üzerinden erişim | PROPOSED |
| **Anahtar rotasyonu** | Azami 90 gün; rotasyonda çift-anhtar penceresi (eski+yeni birlikte geçerli) | PROPOSED |
| **Anahtar iptali** | İptal listesi (CRL/OCSP stili) audit ile korunur; iptal edilmiş `kid` imzayı geçersiz kılar | PROPOSED |
| **Tenant / ortam ayrımı** | Her tenant için ayrı `kid` alanları; production/staging anahtarları karıştırılmaz | PROPOSED |
| **Key-id doğrulaması** | `kid` zorunlu; bilinmeyen `kid` → DENY; `kid` rotasyon penceresi dışında → DENY | PROPOSED |

### 2.3 İmzalanan alanlar

| Alan | Açıklama |
|---|---|
| `tenant_id` | Müşteri izolasyon sınırı; çapraz tenant erişim DENY |
| `agent_id` | Ajan kimliği; manifest sürümü ile birlikte imzalanır |
| `task_id` | Görev kimliği; durum geçişleriyle ilişkilidir |
| `action_id` | Tek kullanımlık eylem kimliği; tekrar çalıştırma koruması |
| `payload_hash` | Kanonikleştirilmiş payload hash (RFC 8785 / JCS) |

---

## 3. Zaman ve Tekrar Koruması

| Özellik | Davranış | Durum |
|---|---|---|
| **TTL** | Talimatın geçerlilik süresi; önerilen varsayılan 15 dakika; süresi dolan talimat reddedilir | PROPOSED (süre kararlaştırılmadı) |
| **Nonce** | Her talimat için tek seferlik nonce; replay koruması | PROPOSED |
| **Replay store** | Kullanılmış nonce / action_id listesi; tekrar çalıştırma engellenen; azami boyut ve temizleme politikası belirlenmemiş | PROPOSED |
| **Idempotency** | Aynı `request_id` / `action_id` tek işlenme garantisi; ikinci istek aynı sonucu döndürür, işlem tekrar çalıştırılmaz | PROPOSED |
| **Expired / revoked** | Süresi dolmuş veya iptal edilmiş talimat / onay, reconnect sonrasında hiçbir koşulda otomatik çalışmaz | KESİN |

---

## 4. Onay Akışı (REQUIRE_APPROVAL)

| Öğe | Gereksinim | Durum |
|---|---|---|
| **Kapsamlı onay kaydı** | `action_id`, `scope` (tenant/agent/task/action), `payload_hash`, `policy_version`, `valid_until`, `max_amount`, `consumed_at`, `human_approver_id` | PROPOSED |
| **Yetkili insan kimliği** | Onay veren kişinin kimliği audit kaydına kaydedilir; anonim onay yok | KESİN |
| **Politika sürümü** | Uygulanan politika sürümü kaydedilir; sürüm eşleşmezse DENY | PROPOSED |
| **Tek kullanım** | Onay kaydı tükendikten sonra yeniden kullanılamaz; `consumed_at` doldurulduktan sonra tekrar ihtiyaç varsa yeni onay gerekir | KESİN |
| **Tek kullanımlık onayın replay koruması** | `action_id` bir kez tüketilir; aynı `action_id` ile ikinci istek RED | KESİN |
| **Atomik tüketim** | Onay tüketimi ve işlem başlatma atomik; race condition'da yalnızca bir işlem başarılı | PROPOSED |
| **Idempotency davranışı** | Aynı `action_id` ile tekrar yapılan istek, önceki sonucu aynen döndürür; işlem iki kez çalıştırılmaz | PROPOSED |

### Onay kapsamı (zorunlu alanlar)

| Kapsam alanı | Açıklama |
|---|---|
| `tenant` | Hangi tenant için geçerli |
| `agent` | Hangi ajan için yetkili |
| `task` | Hangi görev kapsamında |
| `action` | Hangi eylem tipi (örn. oluştur, iptal, rol-değişikliği) |
| `payload_hash` | İlgili payload'ın kanonik hash'i |
| `policy_version` | Uygulanan politika sürümü |
| `TTL` | Onayın geçerlilik süresi |
| `human_approver_id` | Onay veren yetkili insan kimliği |

---

## 5. PDP Yeniden Değerlendirme ve Danışman Stop

| Akış | Davranış | Durum |
|---|---|---|
| **Yürütme öncesi PDP** | Müşteri tarafındaki PDP her eylem öncesi yeniden değerlendirilir; karar değişirse DENY | KESİN |
| **Danışman stop** | Tüm yürütme yollarını keser; ajanlar/müşteri/Danışman'ın kendisi kaldıramaz; yalnızca önceden yetkilendirilmiş insan tanımlı reversal süreciyle kaldırabilir | KESİN |
| **DENY** | Eylem yürütülmez; kural ve neden denetim kaydına yazılır | KESİN |
| **REQUIRE_APPROVAL** | Eylem bekletilir; insan onayı beklenir | KESİN |
| **Danışman stop kaldırma** | Yalnızca önceden yetkilendirilmiş insan, tanımlı kapsam ve audit kaydıyla; süreli/kapsamlı erişim | KESİN |

---

## 6. Olay Sırası ve Audit Korelasyonu

| Özellik | Davranış | Durum |
|---|---|---|
| **Olay sıra numarası** | Olaylar kronolojik sırayla işlenir; monoton artan cursor | PROPOSED |
| **Event ordering** | Her tenant için ayrı sıra; çapraz tenant olay karıştırması yok | PROPOSED |
| **Sequence / cursor** | Her olay `seq_no` ile işaretlenir; sonraki işlenen olay öncekinden büyük olmalı | PROPOSED |
| **Gap detection / recovery** | Kayıp `seq_no` tespit edildiğinde işlem durur; gap onayı için insan müdahalesi gerekir | PROPOSED |
| **Duplicate event** | Aynı `event_id` iki kez geldiğinde ikinci işlem görmez; ilk sonucun tekrarı döndürülür | PROPOSED |
| **Audit korelasyonu** | `event_id`, `tenant_id`, `agent_id`, `task_id`, `action_id`, `decision`, `rule_id`, `timestamp`, `actor`, `reason`, `prev_hash`, `signature` | KESİN |
| **Yalnızca INSERT** | Audit kaydı yalnızca INSERT; `prev_hash` zinciri, değiştirme/silme yok | KESİN |

---

## 7. Bağlantı Kesintisi ve Offline Davranış

| Senaryo | Davranış | Durum |
|---|---|---|
| **Offline queue** | Bağlantı kesildiğinde görevler yerelde kuyruğa alınır; sırayla işlenir | PROPOSED |
| **Reconnect** | Bağlantı geri döndüğünde kuyruktaki her komut için aşağıdaki kontroller tekrar yapılır: imza, TTL, tenant, replay, güncel PDP, Danışman stop, idempotency | KESİN |
| **Expiry** | Süresi dolan talimat / onay reconnect sonrasında otomatik çalışmaz | KESİN |
| **İptal / expired komut** | Kuyrukta beklerken süresi dolmuş veya iptal edilmiş komut, çalıştırılmadan düşürülür; audit kaydı oluşturulur | KESİN |
| **Yeniden PDP** | Reconnect sırasında PDP yeniden değerlendirilir; karar DENY ise komut düşürülür | KESİN |

---

## 8. Güvenli Telemetry / Summary Allowlist

Merkezi SaaS'a yalnızca aşağıdaki asgari metadata aktarılır:

| İzinli alan | Tür | Maks. uzunluk | Format | Redaction | Durum |
|---|---|---|---|---|---|
| `agent_id` | string | 64 | lowercase alfanumerik + tire | yok | KESİN |
| `agent_role` | string | 32 | sabit sözlük (yönetici/danışman/ürün/operasyon/araştırma) | yok | KESİN |
| `task_id` | string | 64 | UUID formatı | yok | KESİN |
| `task_status` | string | 16 | sabit sözlük (beklemede/onaylandı/reddedildi/tamamlandı/hata) | yok | KESİN |
| `task_started_at` | datetime | 32 | ISO 8601 UTC | yok | KESİN |
| `task_finished_at` | datetime | 32 | ISO 8601 UTC | yok | KESİN |
| `decision` | string | 16 | sabit sözlük (DENY/REQUIRE_APPROVAL/ALLOW) | yok | KESİN |
| `error_code` | string | 32 | sabit sözlük | yok | KESİN |
| `security_event_category` | string | 32 | sabit sözlük | yok | KESİN |
| `permission_metrics` | integer | 10 | sayısal, negatif değil | yok | KESİN |
| `usage_cost_summary` | decimal | 32 | para birimi + miktar | yok | KESİN |

### Boyut / format sınırları
- Her telemetry alanı için maksimum boyut sınırı yukarıdaki tabloda belirtilmiştir; aşım durumunda alanı kısaltmak yerine mesajı RED
- Format: JSON, şema doğrulaması zorunlu; şema sürümü imzalanır

### Redaction
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP / OAuth tokenları redact edilir veya aktarılmaz
- Redaction kuralı: `***REDACTED***` ile değiştir, alan adını koru, değeri sil

### Egress test gereksinimleri (negatif testler)
| Test ID | Senaryo | Beklenen sonuç |
|---|---|---|
| EG-01 | `restricted` müşteri içeriği egress alanına yazılmaya çalışılır | Mesaj RED; audit kaydı |
| EG-02 | `max_uzunluk` aşan `agent_id` (65+ karakter) | Mesaj RED; şema doğrulama hatası |
| EG-03 | `task_id` UUID formatında değil | Mesaj RED |
| EG-04 | Yasak alan (`musteri_hafiza`, `prompt_icerigi`, `oauth_token`) egress'te | Mesaj RED; alarm |
| EG-05 | `decision` alanı sabit sözlük dışında değer | Mesaj RED |
| EG-06 | `permission_metrics` negatif değer | Mesaj RED |
| EG-07 | JSON şema dışı ek alan | Mesaj RED |

---

## 9. Kaynak Kod Durumu (Doğrulanamadı)

| Öğe | Durum | Gerekçe |
|---|---|---|
| Repo | `abektas/mobi-ai-workers` | `git ls-remote` ile doğrulandı |
| HEAD commit | `e8a1222c` (main) | `git ls-remote` ile doğrulandı |
| Kaynak kodu | DOĞRULANAMADI | Clone engellendi; GitHub API ve web 404 |
| Testler | DOĞRULANAMADI | Clone engellendi; GitHub API ve web 404 |
| CI / build | DOĞRULANAMADI | Clone engellendi; GitHub API ve web 404 |

Kaynak kodun varlığını, main/release durumunu veya CI başarısını yeniden doğrulamadan iddia edilmez. Mevcut kaynak provenance belgesindeki doğrulanmış ve doğrulanmamış alanlar korundu.

---

## 10. Değişmez Güvenlik ve Ürün Sınırları

- MAI-01 müşteri tarafı PDP tek politika otoritesidir; Cloudflare yalnızca bağlantı / erişim katmanıdır.
- Danışman stop bağımsız güvenlik kontrolüdür.
- Tenant izolasyonu zorunludur; tenantlar arası hafıza / veri erişimi yoktur.
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP / OAuth tokenları müşteri ortamında kalır.
- Merkezi SaaS'a yalnızca açıkça izin verilmiş asgari metadata ve güvenli sonuç özeti aktarılır.
- Business Center genel amaçlı terminal, shell veya uzaktan komut paneli değildir.
- Müşteri teknik ajan, model, politika, entegrasyon veya Hermes yapılandırması değiştiremez.
- P1–P5 uygulama görevleri bu dokümantasyon göreviyle başlatılamaz.

---

## 11. Kesinlikle Yapılmayacaklar

- Uygulama kodu, SQL, migration, altyapı veya deployment değişikliği.
- Canlı müşteri bağlantısı, gerçek token / secret kullanımı veya uzaktan komut.
- D-01 / D-01.1 dosyalarına, kararlarına, testlerine veya dallarına dokunmak.
- D-01.2 başlatmak.
- ADR'leri ACCEPTED yapmak veya insan kararı gerektiren ürün / güvenlik kararlarını kesinleştirmek.
- P0-H'yi self-review ile kapatmak; bağımsız inceleme yapılmış gibi göstermek.
- PR açmak, merge etmek veya main dalını değiştirmek.

---

## 12. Teslimatlar

- `docs/architecture/mai01-workers-signed-command-and-approval-protocol.md` (bu belge)

---

## 13. Doğrulama ve Raporlama

- Mevcut belgelerle çelişki taraması yapıldı; çelişki sessizce çözülmedi.
- İmzalı talimat, PDP onayı, insan onayı, audit ve egress sınırları normatif gereksinime dönüştürüldü.
- Kaynak kod durumu DOĞRULANAMADI olarak işaretlenmiş.
- Durum: `DOCUMENTATION_DELIVERED — INDEPENDENT REVIEW REQUIRED`.

---

## 14. P0-D Açık Teknik Boşluklar (B1–B5)

Aşağıdaki her alt başlıkta, dokümantasyonun teknik garantiyi kanıtlamadığı noktalar `EVIDENCE_MISSING` olarak işaretlenmiştir. Runtime/CI kanıtı yoksa bu alanlar tanımlı kalır.

### B1. Replay Store

| Öğe | Gereksinim | Durum |
|---|---|---|
| **Kalıcılık ve dayanıklılık** | Replay kaydı, işlem sunucusu yeniden başlatıldığında kaybolmamalı; disk veya kalıcı veritabanında tutulmalı | EVIDENCE_MISSING |
| **Tenant / ortam ayrımı** | Replay kaydı, tenant veya ortam bazında ayrı tutulmalı; çapraz tenant replay koruması yok | EVIDENCE_MISSING |
| **Anahtar ve benzersizlik kuralı** | Replay anahtarı: `action_id` (veya `nonce`); aynı anahtar ile ikinci kayıt RED | PROPOSED_NOT_APPROVED |
| **TTL ve temizleme** | Kullanılmış kayıtların azami süresi ve temizleme politikası tanımlanmalı; eski kayıtlar silinmeden önce audit'e kaydedilmeli | PROPOSED_NOT_APPROVED |
| **Kapasite sınırı** | Replay store'ın maksimum boyutu ve dolu olduğunda davranış (en eski kayıtları sil vs. yeni kayıtları RED) tanımlanmalı | EVIDENCE_MISSING |
| **Atomik tek-kullanım** | Eşzamanlı iki tüketim denemesinde yalnızca birinin başarılı olması garanti edilmeli (veritabanı transaction veya kilit ile) | EVIDENCE_MISSING |
| **Fail-closed davranış** | Replay deposuna erişilemez, dolu veya tutarsız olduğunda yeni işlem RED; "fail-open" yok | PROPOSED_NOT_APPROVED |
| **Test kanıtı** | Replay store'un tek-kullanım, fail-closed, kapasite sınırı davranışlarını kapsayan otomatik test yok | EVIDENCE_MISSING |

### B2. Onay Tüketimi ve Idempotency

| Öğe | Gereksinim | Durum |
|---|---|---|
| **Kapsam alanları** | Onay: `tenant`, `agent`, `task`, `action`, `payload_hash`, `policy_version`, `TTL`, `human_approver_id` — tüm alanlar onay geçerliliğine dahil | DOCUMENTED_REQUIREMENT |
| **Atomik tüketim** | Onay tüketimi ve işlem başlatma atomik; race condition'da yalnızca bir işlem başarılı | EVIDENCE_MISSING |
| **Idempotency anahtarı** | `action_id` idempotency anahtarı; aynı anahtar ile farklı payload gelirse RED | PROPOSED_NOT_APPROVED |
| **Saklama süresi** | Idempotency kaydının ne kadar süre tutulacağı (örn. 24 saat, 7 gün) tanımlanmalı | PROPOSED_NOT_APPROVED |
| **Farklı payload ile aynı anahtar** | Aynı `action_id` ama farklı `payload_hash` ile ikinci istek: RED (idempotency kuralı ihlali) | PROPOSED_NOT_APPROVED |
| **Delivery semantisi** | "Exactly once" gibi kanıtlanmamış garanti ifadesi yok; "at least once + deduplication" veya "at most once" açıkça belirtilmeli | HUMAN_DECISION_REQUIRED |
| **Test kanıtı** | Onay tüketimi, idempotency, farklı-payload-ile-aynak-idempotency-red testleri yok | EVIDENCE_MISSING |

### B3. Event Sıralaması ve Kurtarma

| Öğe | Gereksinim | Durum |
|---|---|---|
| **Sequence / cursor** | Her tenant veya akış için monoton artan `seq_no` veya cursor | PROPOSED_NOT_APPROVED |
| **Gap detection** | Eksik `seq_no` tespit edildiğinde işlem durur; gap onayı için insan müdahalesi gerekir | PROPOSED_NOT_APPROVED |
| **Yeniden oynatma / snapshot** | Gap sonrası kurtarma için snapshot veya yeniden oynatma mekanizması | EVIDENCE_MISSING |
| **Duplicate event** | Aynı `event_id` iki kez geldiğinde ikinci işlem görmez; ilk sonucun tekrarı döndürülür | PROPOSED_NOT_APPROVED |
| **Out-of-order event** | Sırasız olayların nasıl ele alınacağı (bekletme vs. red) tanımlanmalı | PROPOSED_NOT_APPROVED |
| **Cursor ilerletme** | Cursor ilerletmenin atomik ve dayanıklılık koşulları (veritabanı transaction ile) tanımlanmalı | EVIDENCE_MISSING |
| **Event kaybı** | Olay kaybı veya belirsiz sıra durumunda fail-safe davranış (işlem durur, insan müdahalesi gerekir) | PROPOSED_NOT_APPROVED |
| **Kabul / negatif testler** | Event sıralaması, gap detection, duplicate, out-of-order testleri yok | EVIDENCE_MISSING |

### B4. Anahtar Yaşam Döngüsü

| Öğe | Gereksinim | Durum |
|---|---|---|
| **Algoritma seçimi** | Ed25519 (EdDSA); alternatif RS256 (2048 bit) veya ES256 (P-256) — yalnızca PROPOSED, bağımsız güvenlik onayı olmadan normatif değil | PROPOSED_NOT_APPROVED |
| **Anahtar üretimi** | HSM veya şifreli anahtar deposu; parola ile korunan PEM dışarı aktarımı yok | PROPOSED_NOT_APPROVED |
| **Korumalı saklama** | Anahtarlar, plaintext olarak dosya sisteminde tutulmamalı; secret store veya HSM ile saklanmalı | EVIDENCE_MISSING |
| **Key-id binding** | `kid` zorunlu; anahtar ve `kid` arasındaki bağlantı doğrulanmalı; bilinmeyen `kid` → DENY | PROPOSED_NOT_APPROVED |
| **Rotasyon** | Azami 90 gün rotasyon önerisi — teknik öneri, onaylanmış karar değil | PROPOSED_NOT_APPROVED |
| **Overlap / grace period** | Rotasyonda eski+yeni anahtar birlikte geçerli penceresi (örn. 24 saat) | PROPOSED_NOT_APPROVED |
| **İptal (revocation)** | İptal edilmiş anahtarın imzasını geçersiz kılar; iptal listesi audit ile korunur | PROPOSED_NOT_APPROVED |
| **Compromise response** | Anahtar compromet olduğunda acted prosedürü: acil iptal, yeniden anahtar üretme, geçiş | EVIDENCE_MISSING |
| **Tenant / environment separation** | Her tenant için ayrı `kid` alanları; production/staging anahtarları karıştırılmaz | PROPOSED_NOT_APPROVED |
| **90 gün / 15 dakika değerleri** | Bu değerler teknik öneridir; onaylanmış üretim kararı değil | PROPOSED_NOT_APPROVED |

### B5. Offline Reconnect ve Egress

| Öğe | Gereksinim | Durum |
|---|---|---|
| **Reconnect kontrolleri** | Her queued komut için reconnect anında: imza, TTL, tenant binding, replay, güncel PDP, Danışman stop, onay geçerliliği, idempotency — tüm kontroller tekrar | KESİN |
| **Süresi dolmuş komut** | Reconnect sırasında süresi dolmuş talimat / onay, çalıştırılmadan düşürülür; audit kaydı | KESİN |
| **İptal edilmiş komut** | Reconnect sırasında iptal edilmiş talimat / onay, çalıştırılmadan düşürülür; audit kaydı | KESİN |
| **Kapsamı değişmiş komut** | Tenant veya agent kapsamı değişmiş komut, RED | KESİN |
| **Egress allowlist — alan adı** | Her egress alanı için isim, tür, maks. uzunluk, format, redaction kuralı tanımlı | DOCUMENTED_REQUIREMENT |
| **Egress allowlist — negatif test** | Her egress alanı için yasak değer, aşım, tür hatası testleri | EVIDENCE_MISSING |
| **Egress allowlist — redaction** | Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP / OAuth tokenları redact edilir | KESİN |

