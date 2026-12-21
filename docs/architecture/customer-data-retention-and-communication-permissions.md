# Müşteri Veri Saklama ve İletişim İzinleri

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION (rev. 2 — P0 zorunlu teknik düzeltme)
**Tarih:** 2026-12-20
**Görev:** BC-SaaS-P0-GAP-CLOSURE — Paket C (P0-F)
**Repo:** `abektas/mobi-ai-business-center`
**Dal:** `feature/business-center-saas-product-plan`
**Uygulama izni:** YOK

---

## 1. Amaç

P0-H denetiminde açık kalan P0-F kabul kriterlerini dokümantasyon seviyesinde somutlaştırmak. Veri sınıflandırması, saklama, silme / hold seçenekleri ve CRM ajanı iletişim izni kapsamını tanımlamak.

Bu belge uygulama kodu, SQL, migration, altyapı veya deployment değişikliği içermiyor. Tüm kararlar insan onayına tabi kalıyor.

---

## 2. Veri Sınıflandırma Tablosu (tam)

| Sınıf | Amaç | Veri sahibi / konum | Erişim rolü | Saklama başlangıç tetikleyicisi | Saklama bitiş tetikleyicisi | Silme / anonimleştirme | Yedeklerden silinme | Hukuki dayanak / onay sahibi | Audit kanıtı |
|---|---|---|---|---|---|---|---|---|---|
| `restricted` | Sözleşme, fiyat listesi, müşteri kayıtı, e-posta içeriği, şirket hafızası | Müşteri / müşteri altyapısı | Müşteri owner / admin | Kayıt oluşturma | Müşteri ilişkisi sonu + yasal saklama | Kontrollü silme | Yasal saklama ile hold | İnsan onayı / hukuk departmanı | Her erişim, değişiklik, silme |
| `internal` | İşçi rolü, iş akışı tanımı, araç izni | Müşteri / müşteri altyapısı | Müşteri owner / admin | Kayıt oluşturma | Rol değişimi veya ilişki sonu | Kontrollü silme | Yasal saklama ile hold | İnsan onayı | Her erişim, değişiklik |
| `telemetry` | Görev durumu, onay durumu, hata kodu, sağlık metrikleri | Müşteri / müşteri altyapısı | Müşteri owner / admin / approver | Olay üretimi | İlişki sonu + müşteri talep | Kontrollü silme | Yasal saklama ile hold | Gerekli / sistem | Her olay |
| `control` | Müşteri kaydı, lisans, sürüm, sağlık | Merkezi (Mobi AI) / kontrol düzlemi | Müşteri owner / admin | Müşteri kayıt oluşturma | Lisans sonu | Kontrollü silme | Yasal saklama ile hold | Gerekli / sistem | Her değişiklik |
| `audit` | Denetim olakası, erişim günlüğü, PDP kararı, onay kaydı | Merkezi (Mobi AI) / denetim düzlemi | Müşteri owner / admin / auditor | Olay üretimi | Yasal saklama süresi | Değiştirilemez (sadece ekleme) | Yasal saklama ile korunan | Gerekli / denetim | Her olay (kendisi) |

---

## 3. Saklama / Silme / Hold Seçenekleri (PENDING_HUMAN_LEGAL_APPROVAL)

Sabit iki yıllık saklama süresi onaylanmış karar olarak **kullanılmayacak**. Tüm saklama süreleri `PENDING_HUMAN_LEGAL_APPROVAL` olarak işaretlenir:

| Veri sınıfı | Saklama süresi | Silme seçeneği | Hold seçeneği | Karar durumu |
|---|---|---|---|---|
| `restricted` | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme | Yasal saklama ile hold | Bekliyor |
| `internal` | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme | Yasal saklama ile hold | Bekliyor |
| `telemetry` | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme | Yasal saklama ile hold | Bekliyor |
| `control` | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme | Yasal saklama ile hold | Bekliyor |
| `audit` | PENDING_HUMAN_LEGAL_APPROVAL | Değiştirilemez (sadece ekleme) | Yasal saklama ile korunan | Bekliyor |

- Süre uydurma veya hukuki uygunluk iddiasında bulunulmayacak.
- Hukuki / sözleşmeler onayı gereken her alan için yetkili insan kararı beklenir.
- Hizmet sona erdiğinde şirket verileri silinir; yürürlükteki hukukun zorunlu tuttuğu kayıtlar gerekli kapsam ve süreyle ayrı olarak tutulur.

---

## 4. Audit / Telemetry Ayrı Sınıfı

Audit ve telemetry kayıtları, `restricted` müşteri içeriğini taşımamalıdır:

| İlkeler | Açıklama |
|---|---|
| **Hassas içerik taşıma yok** | Prompt, output, müşteri dosyası, ham konuşma, ticari içerik audit/telemetry alanında yer almaz |
| **Allowlist ilkesi** | Yalnızca §3'te listelenen audit sınıfı alanları toplanır; dışarıdan alan eklenemez |
| **Değiştirilemezlik** | Audit kaydı yalnızca INSERT; `prev_hash` zinciri; silme veya değişiklik yok |
| **Egress sınırı** | Audit/telemetry, merkezi SaaS'a §8'de tanımlanan allowlist alanlarıyla aktarılır; diğer alanlar redact edilir |

---

## 5. CRM Ajanı İletişim İzni Yetki Kaydı

İletişim izni tek bir genel izin değildir. Şu alanlar yapılandırılmış bir yetki kaydı olarak tanımlanır:

| Alan | Açıklama |
|---|---|
| `tenant` | Müşteri tenant kimliği |
| `yetkili_kisi` | İzin veren müşteri yetkili kişisi |
| `kanal` | Business Center, e-posta, mesajlaşma vb. |
| `alici_allowlist` | Doğrulanmış alıcı / allowlist |
| `konu` | İletişim konusu |
| `amac` | İletişim amacı |
| `siclik_sikligi` | Sıklık / rate limit |
| `baslangic_bitis` | Başlangıç ve bitiş tarihi |
| `kapsam` | İletişim kapsamı |
| `grant_zamani` | İzin verme zamanı |
| `revoke_zamani` | İzin iptal zamanı |
| `audit_referans` | Audit referansı |
| `durum` | aktif / iptal_edildi / süresi_doldu |

---

## 6. İletişim İzni Grant / Revoke Durum Makinesi

| Durum | Geçiş tetikleyicisi | Geçiş sonrası davranış |
|---|---|---|
| **aktif** | İzin verildi (grant) | Yeni iletişim başlatılabilir; rate limit uygulanır |
| **aktif → iptal_edildi** | Müşteri iptal isteği veya yetkili insan iptali | Yeni gönderim engellenir; kuyruktaki mesajlar gönderim öncesi kontrolle durdurulur; gönderim anında atomik yetki kontrolü yapılır |
| **iptal_edildi → aktif** | Yeniden yetkilendirme (re-authorize) | Yeni grant süreci; tüm alanlar tekrar doğrulanır; eski alıcı allowlist otomatik kabul edilmez |
| **aktif → süresi_doldu** | `baslangic_bitis` bitiş tarihi geçti | Yeni gönderim engellenir; yeniden yetkilendirme gerekir |

### Revoke uygulanışı (mesaj akışında)

| Aşama | Revoke sonrası davranış |
|---|---|
| **Kuyruktaki mesaj** | Gönderim öncesi yetki kontrolünde iptal edilir; gönderilmez |
| **Zamanlanmış mesaj** | Zamanlayıcıdan çıkarılır; gönderilmez |
| **Gönderim öncesi** | Atomik yetki kontrolü; izin yoksa mesaj düşürülür; audit kaydı |
|| **Gönderim sırasında** | Yarış durumu: en az bir kez garantisi varsa mesaj tamamlanabilir; ancak iptal sonrası yeni mesaj başlatılmaz; durum audit'e yazılır |
|| **Provider-accepted** (sağlayıcıya kabul edildi) | Geri alınamaz; sağlayıcı kabiliyetine bağlı sınırlama. Teslim garantisi uydurulmaz. |
|| **Delivery-confirmed** (teslim onaylandı) | Geri alınamaz; teslim gerçekleşmiştir. |

- İptal sonrası yeni gönderim engellenir.
- Gönderim anında atomik yetki kontrolü yapılır; race condition'da yalnızca bir işlem başarılı olabilir (idempotency).
- İptal, audit kaydına kaydedilir (`revoke_zamani`, `yetkili_kisi`, `neden`).

### Revoke vs. send race — kazanma kuralı

İzin kontrolünün atomik/lineerleştirilebilir noktası ile revoke işlemi aynı anda gerçekleştiğinde:

| Senaryo | Kazanma kuralı |
|---|---|
| Revoke, send öncesi yetki kontrolünden önce tamamlanırsa | Gönderim RED; izin iptal edilmiş |
| Send, revoke'dan önce yetki kontrolünden geçerse | Gönderim tamamlanır (at least once); revoke sonrakı mesajları engeller |
| Aynı anda (race) | Linearizasyon noktası: revoke kazanır; send RED; audit kaydı oluşturulur |

---

## 7. Test Kriterleri (kanal, allowlist, kapsam, rate limit, yetkili insan, audit, yeniden yetkilendirme)

|| Test ID | Senaryo | Beklenen sonuç | Durum |
||---|---|---|---|
|| CI-01 | Kanal doğrulama: desteklenmeyen kanal (örn. SMS) ile gönderim denemesi | Mesaj RED; kanal desteklenmiyor hatası | TEST_SPECIFIED |
|| CI-02 | Alıcı allowlist doğrulama: allowlist'te olmayan alıcıya gönderim | Mesaj RED; alıcı onaylı değil hatası | TEST_SPECIFIED |
|| CI-03 | Konu / amaç kapsamı: izin verilen konu dışında mesaj | Mesaj RED; kapsam dışı hatası | TEST_SPECIFIED |
|| CI-04 | Rate limit: izin verilen sıklık aşılır | Mesaj RED; rate limit hatası; bekletilmez | TEST_SPECIFIED |
|| CI-05 | İzin süresi: `baslangic_bitis` bitiş tarihi geçmiş | Mesaj RED; süresi dolmuş izin hatası | TEST_SPECIFIED |
|| CI-06 | Yetkili insan: onay vermiş kişi dışında grant denemesi | RED; yetkisiz işlem hatası | TEST_SPECIFIED |
|| CI-07 | Audit: her grant/revoke/gönderim audit kaydı oluşturulur | `audit_referans` ile eşleşen kayıt mevcut | TEST_SPECIFIED |
|| CI-08 | Yeniden yetkilendirme: iptal edilmiş izin tekrar etkinleştirme | Yeni grant süreci; eski allowlist otomatik kabul edilmez | TEST_SPECIFIED |
|| CI-09 | Revoke sonrası yeni gönderim: iptal edilen izinle mesaj denemesi | Mesaj RED; izin iptal edilmiş hatası | TEST_SPECIFIED |
|| CI-10 | Gönderim anında atomik yetki kontrolü: eşzamanlı iki gönderim denemesi | Yalnızca bir işlem başarılı; diğer RED | TEST_SPECIFIED |
|| CI-11 | Revoke-before-send: iptal sonrası kuyruktaki mesaj | Gönderilmez; audit kaydı | TEST_SPECIFIED |
|| CI-12 | Revoke-vs-send race: aynı anda iptal ve gönderim | Revoke kazanır; send RED | TEST_SPECIFIED |
|| CI-13 | Duplicate worker: iki worker aynı mesajı işler | Yalnızca bir işlem başarılı; idempotency | TEST_SPECIFIED |
|| CI-14 | Retry: geçici hata sonrası yeniden deneme | Aynı mesaj iki kez gitmez; idempotency koruması | TEST_SPECIFIED |
|| CI-15 | Provider timeout / unknown result | Mesaj durumu bilinmiyor; tekrar deneme veya manuel inceleme | TEST_SPECIFIED |
|| CI-16 | Queued / scheduled cancellation | Zamanlanmış mesaj iptal edilir; gönderilmez | TEST_SPECIFIED |
|| CI-17 | Provider-accepted-after-revoke | Sağlayıcıya iletilen mesaj geri alınamaz; sağlayıcı sınırı | TEST_SPECIFIED |

Tüm testler yalnızca dokümante edilmiştir; gerçekten çalıştırılmış otomatik test kanıtı yok. Durum: `TEST_SPECIFIED`, `TEST_EXECUTED` değil.

---

## 8. İnsan Kararı Gereken Seçenekler (karar verilmedi)

| Madde | Seçenek A | Seçenek B | Seçenek C | Etki | Öneri | Karar durumu |
|---|---|---|---|---|---|---|
| **Saklama süresi** | İlişki süresince | 1 yıl | 5 yıl | Depolama maliyeti, hukuki uygunluk | Hukuk departmanı belirse | PENDING_HUMAN_LEGAL_APPROVAL |
| **SLA (destek yanıt süresi)** | 4 saat iş günü | 24 saat | 48 saat | Müşteri memnuniyeti, işletim maliyeti | Müşteri segmentine göre | PENDING_HUMAN_LEGAL_APPROVAL |
| **Hukuki dayanak** | Gizlilik sözleşmesi | Hükümet mevzuatı | Şirket içi politika | Uygunluk, taşınabilirlik | Hukuk incelemesi gerekir | PENDING_HUMAN_LEGAL_APPROVAL |
| **Kanal kapsamı** | Yalnızca Business Center | BC + e-posta | BC + e-posta + mesajlaşma | Erişilebilirlik, güvenlik yüzeyi | En kısalı olanı başlangıçta | PENDING_HUMAN_LEGAL_APPROVAL |

Karar verilmediği sürece bu değerler varsayılan olarak kullanılmaz.

---

## 9. Yetkili İnsan Onayı Sınırları

Aşağıdaki konular yetkili insan onayına tabi kalıyor:

- Fiyat
- Sözleşme
- Ticari taahhüt
- Harcama
- Veri paylaşımı
- Erişim yetkisi
- Kritik müşteri iletişimi

---

## 10. Değişmez Güvenlik ve Ürün Sınırları

- MAI-01 müşteri tarafı PDP tek politika otoritesidir.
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

- `docs/architecture/customer-data-retention-and-communication-permissions.md` (bu belge)

---

## 13. Doğrulama ve Raporlama

- Mevcut belgelerle çelişki taraması yapıldı; çelişki sessizce çözülmedi.
- Veri sınıflandırması, saklama süresi, iletişim izni yetki kaydı ve insan onay sınırları tanımlanmış.
- Saklama süreleri `PENDING_HUMAN_LEGAL_APPROVAL` olarak işaretlenmiş.
- Audit/telemetry ayrı sınıf olarak tanımlanmış; hassas içerik taşıma yok.
- Grant/revoke durum makinesi ve test kriterleri eklendi.
- Durum: `DOCUMENTATION_DELIVERED — INDEPENDENT REVIEW REQUIRED`.
