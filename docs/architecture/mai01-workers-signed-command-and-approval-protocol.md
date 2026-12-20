# MAI-01 / Workers İmzalı Talimat ve Onay Protokolü

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION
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

| Alan | Açıklama |
|---|---|
| **İmza algoritması** | RS256 / ES256 / Ed25519 (seçim henüz yapılmamış — PROPOSED) |
| **Anahtar kimliği** | `kid` (key imanı) her imzalı talimatta belirtilmelidir |
| **Anahtar rotasyonu** | Anahtar rotasyon süresi ve yöntemi henüz tanımlanmamış — PROPOSED |
| **Anahtar iptali** | İptal edilen anahtarın talimat imzasını geçersiz kılar; iptal listesi audit ile korunur |
| **İmza doğrulama** | PDP (müşteri tarafında) imzayı doğrular; geçersiz imza → DENY |

---

## 3. Bağlantı ve Bağlama Alanları

| Alan | Açıklama |
|---|---|
| `tenant_id` | Müşteri izolasyon sınırı; çapraz tenant erişim DENY |
| `agent_id` | Ajan kimliği; manifest sürümü ile birlikte imzalanır |
| `task_id` | Görev kimliği; durum geçişleriyle ilişkilidir |
| `action_id` | Tek kullanımlık eylem kimliği; tekrar çalıştırma koruması |
| `payload_hash` | Kanonikleştirilmiş payload hash (RFC 8785 / JCS) |

---

## 4. Zaman ve Tekrar Koruması

| Özellik | Davranış |
|---|---|
| **TTL** | Talimatın geçerlilik süresi; süresi dolan talimat reddedilir |
| **Nonce** | Her talimat için tek seferlik nonce; replay koruması |
| **Replay store** | Kullanılmış nonce / action_id listesi; tekrar çalıştırma engellenir |
| **Idempotency** | Aynı `request_id` / `action_id` tek işlenme garantisi |
| **Expired / revoked** | Süresi dolmuş veya iptal edilmiş talimat / onay, reconnect sonrasında hiçbir koşulda otomatik çalışmaz |

---

## 5. Onay Akışı (REQUIRE_APPROVAL)

| Öğe | Açıklama |
|---|---|
| **Kapsamlı onay kaydı** | `action_id`, `scope`, `valid_until`, `max_amount`, `consumed_at` (tek kullanım) |
| **Yetkili insan kimliği** | Onay veren kişinin kimliği audit kaydına kaydedilir |
| **Politika sürümü** | Uygulanan politika sürümü kaydedilir |
| **Tek kullanım** | Onay kaydı tükendikten sonra yeniden kullanılamaz |

---

## 6. PDP Yeniden Değerlendirme ve Danışman Stop

| Akış | Davranış |
|---|---|
| **Yürütme öncesi PDP** | Müşteri tarafındaki PDP her eylem öncesi yeniden değerlendirilir |
| **Danışman stop** | Tüm yürütme yollarını keser; ajanlar/müşteri/Danışman'ın kendisi kaldıramaz; yalnızca önceden yetkilendirilmiş insan tanımlı reversal süreciyle kaldırabilir |
| **DENY** | Eylem yürütülmez; kural ve neden denetim kaydına yazılır |
| **REQUIRE_APPROVAL** | Eylem bekletilir; insan onayı beklenir |

---

## 7. Olay Sırası ve Audit Korelasyonu

| Özellik | Davranış |
|---|---|
| **Olay sıra numarası** | Olaylar kronolojik sırayla işlenir |
| **Duplicate / gap recovery** | Kayıp olay tespiti ve tekrar çalıştırma koruması |
| **Audit korelasyonu** | `event_id`, `tenant_id`, `agent_id`, `task_id`, `action_id`, `decision`, `rule_id`, `timestamp`, `actor`, `reason`, `prev_hash`, `signature` |
| **Yalnızca INSERT** | Audit kaydı yalnızca INSERT; `prev_hash` zinciri |

---

## 8. Bağlantı Kesintisi ve Offline Davranış

| Senaryo | Davranış |
|---|---|
| **Offline queue** | Bağlantı kesildiğinde görevler yerelde kuyruğa alınır |
| **Reconnect** | Bağlantı geri döndüğünde işleme devam eder |
| **Expiry** | Süresi dolan talimat / onay reconnect sonrasında otomatik çalışmaz |

---

## 9. Güvenli Telemetry / Summary Allowlist

Merkezi SaaS'a yalnızca aşağıdaki asgari metadata aktarılır:

| İzinli alan | Açıklama |
|---|---|
| `agent_id` | Ajan kimliği |
| `agent_role` | Ajan rolü |
| `task_id` | Görev kimliği |
| `task_status` | Görev durumu |
| `task_started_at` | Görev başlangıç zamanı |
| `task_finished_at` | Görev bitiş zamanı |
| `decision` | PDP kararı |
| `error_code` | Hata kodu |
| `security_event_category` | Güvenlik olayı kategorisi |
| `permission_metrics` | İzin metrikleri |
| `usage_cost_summary` | Kullanım ve maliyet özeti |

### Boyut / format sınırları
- Her telemetry alanı için maksimum boyut sınırı tanımlanmalı (henüz belirlenmemiş — PROPOSED)
- Format: JSON, şema doğrulaması zorunlu

### Redaction
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP / OAuth tokenları redact edilir veya aktarılmaz

### Egress test gereksinimleri
- Her egress alanı için test gereklidir
- Yasak alanların merkeze aktarılmadığı test edilmelidir

---

## 10. Kaynak Kod Durumu (Doğrulanamadı)

| Öğe | Durum | Gerekçe |
|---|---|---|
| Repo | `abektas/mobi-ai-workers` | `git ls-remote` ile doğrulandı |
| HEAD commit | `e8a1222c` (main) | `git ls-remote` ile doğrulandı |
| Kaynak kodu | DOĞRULANAMADI | Clone engellendi; GitHub API ve web 404 |
| Testler | DOĞRULANAMADI | Clone engellendi; GitHub API ve web 404 |
| CI / build | DOĞRULANAMADI | Clone engellendi; GitHub API ve web 404 |

Kaynak kodun varlığını, main/release durumunu veya CI başarısını yeniden doğrulamadan iddia edilmez. Mevcut kaynak provenance belgesindeki doğrulanmış ve doğrulanmamış alanlar korundu.

---

## 11. Değişmez Güvenlik ve Ürün Sınırları

- MAI-01 müşteri tarafı PDP tek politika otoritesidir; Cloudflare yalnızca bağlantı / erişim katmanıdır.
- Danışman stop bağımsız güvenlik kontrolüdür.
- Tenant izolasyonu zorunludur; tenantlar arası hafıza / veri erişimi yoktur.
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP / OAuth tokenları müşteri ortamında kalır.
- Merkezi SaaS'a yalnızca açıkça izin verilmiş asgari metadata ve güvenli sonuç özeti aktarılır.
- Business Center genel amaçlı terminal, shell veya uzaktan komut paneli değildir.
- Müşteri teknik ajan, model, politika, entegrasyon veya Hermes yapılandırması değiştiremez.
- P1–P5 uygulama görevleri bu dokümantasyon göreviyle başlatılamaz.

---

## 12. Kesinlikle Yapılmayacaklar

- Uygulama kodu, SQL, migration, altyapı veya deployment değişikliği.
- Canlı müşteri bağlantısı, gerçek token / secret kullanımı veya uzaktan komut.
- D-01 / D-01.1 dosyalarına, kararlarına, testlerine veya dallarına dokunmak.
- D-01.2 başlatmak.
- ADR'leri ACCEPTED yapmak veya insan kararı gerektiren ürün / güvenlik kararlarını kesinleştirmek.
- P0-H'yi self-review ile kapatmak; bağımsız inceleme yapılmış gibi göstermek.
- PR açmak, merge etmek veya main dalını değiştirmek.

---

## 13. Teslimatlar

- `docs/architecture/mai01-workers-signed-command-and-approval-protocol.md` (bu belge)

---

## 14. Doğrulama ve Raporlama

- Mevcut belgelerle çelişki taraması yapıldı; çelişki sessizce çözülmedi.
- İmzalı talimat, PDP onayı, insan onayı, audit ve egress sınırları tanımlanmış.
- Kaynak kod durumu DOĞRULANAMADI olarak işaretlenmiş.
- Durum: `DOCUMENTATION_DELIVERED — INDEPENDENT REVIEW REQUIRED`.
