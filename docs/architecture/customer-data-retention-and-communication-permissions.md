# Müşteri Veri Saklama ve İletişim İzinleri

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION
**Tarih:** 2026-12-20
**Görev:** BC-SaaS-P0-GAP-CLOSURE — Paket B (P0-F)
**Repo:** `abektas/mobi-ai-business-center`
**Dal:** `feature/business-center-saas-product-plan`
**Uygulama izni:** YOK

---

## 1. Amaç

P0-H denetiminde açık kalan P0-F kabul kriterlerini dokümantasyon seviyesinde somutlaştırmak. Veri sınıflandırması, saklama, silme / hold seçenekleri ve CRM ajanı iletişim izni kapsamını tanımlamak.

Bu belge uygulama kodu, SQL, migration, altyapı veya deployment değişikliği içermiyor. Tüm kararlar insan onayına tabi kalıyor.

---

## 2. Veri Sınıflandırma Tablosu

| Sınıf | Örnek | Veri sahibi | Müşteri altyapısında mı | Merkeze aktarım | Erişim sınırı | Hukuki / sözleşmeler onay |
|---|---|---|---|---|---|---|
| `restricted` | Sözleşme, fiyat listesi, müşteri kayıtı, e-posta içeriği, şirket hafızası | Müşteri | Evet | Hayır | Müşteri owner / admin | İnsan onayı |
| `internal` | İşçi rolü, iş akışı tanımı, araç izni | Müşteri | Evet | Hayır (meta veri dışında) | Müşteri owner / admin | İnsan onayı |
| `telemetry` | Görev durumu, onay durumu, hata kodu, sağlık metrikleri | Müşteri | Evet | Evet (asgari) | Müşteri owner / admin / approver | Gerekli |
| `control` | Müşteri kaydı, lisans, sürüm, sağlık | Merkezi (Mobi AI) | Hayır (merkezi) | Evet (kontrol düzlemi) | Müşteri owner / admin | Gerekli |

---

## 3. Saklama / Silme / Hold Seçenekleri (PENDING_HUMAN_LEGAL_APPROVAL)

Sabit iki yıllık saklama süresi onaylanmış karar olarak **kullanılmayacak**. Tüm saklama süreleri `PENDING_HUMAN_LEGAL_APPROVAL` olarak işaretlenir:

| Veri sınıfı | Saklama süresi | Silme seçeneği | Hold seçeneği | Karar durumu |
|---|---|---|---|---|
| `restricted` | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme | Yasal saklama ile hold | Bekliyor |
| `internal` | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme | Yasal saklama ile hold | Bekliyor |
| `telemetry` | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme | Yasal saklama ile hold | Bekliyor |
| `control` | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme | Yasal saklama ile hold | Bekliyor |

- Süre uydurma veya hukuki uygunluk iddiasında bulunulmayacak.
- Hukuki / sözleşmeler onayı gereken her alan için yetkili insan kararı beklenir.
- Hizmet sona erdiğinde şirket verileri silinir; yürürlükteki hukukun zorunlu tuttuğu kayıtlar gerekli kapsam ve süreyle ayrı olarak tutulur.

---

## 4. CRM Ajanı İletişim İzni Yetki Kaydı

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

---

## 5. İzin İptali

- İptalden sonra yeni iletişim başlatılmaz.
- İptal, audit kaydına kaydedilir.
- **AÇIK KARAR — `NOT VERIFIED — HUMAN DECISION REQUIRED`:** iptalin mevcut kuyruktaki, planlanmış ve gönderilmekte olan iletişimde nasıl uygulanacağı henüz kararlaştırılmamıştır. Öneri (PROPOSED): bekleyen/planlanmış mesajlar gönderim öncesi kontrolde iptal edilir; gönderilmekte olan tek mesaj tamamlanır. Alternatifler ve kesin semantik çapraz denetim bulgusu F-5'te listelenmiştir; P3 onay/iletişim görevi ve hukuki inceleme karar verir.

---

## 6. Yetkili İnsan Onayı Sınırları

Aşağıdaki konular yetkili insan onayına tabi kalıyor:

- Fiyat
- Sözleşme
- Ticari taahhüt
- Harcama
- Veri paylaşımı
- Erişim yetkisi
- Kritik müşteri iletişimi

---

## 7. Değişmez Güvenlik ve Ürün Sınırları

- MAI-01 müşteri tarafı PDP tek politika otoritesidir.
- Danışman stop bağımsız güvenlik kontrolüdür.
- Tenant izolasyonu zorunludur; tenantlar arası hafıza / veri erişimi yoktur.
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP / OAuth tokenları müşteri ortamında kalır.
- Merkezi SaaS'a yalnızca açıkça izin verilmiş asgari metadata ve güvenli sonuç özeti aktarılır.
- Business Center genel amaçlı terminal, shell veya uzaktan komut paneli değildir.
- Müşteri teknik ajan, model, politika, entegrasyon veya Hermes yapılandırması değiştiremez.
- P1–P5 uygulama görevleri bu dokümantasyon göreviyle başlatılamaz.

---

## 8. Kesinlikle Yapılmayacaklar

- Uygulama kodu, SQL, migration, altyapı veya deployment değişikliği.
- Canlı müşteri bağlantısı, gerçek token / secret kullanımı veya uzaktan komut.
- D-01 / D-01.1 dosyalarına, kararlarına, testlerine veya dallarına dokunmak.
- D-01.2 başlatmak.
- ADR'leri ACCEPTED yapmak veya insan kararı gerektiren ürün / güvenlik kararlarını kesinleştirmek.
- P0-H'yi self-review ile kapatmak; bağımsız inceleme yapılmış gibi göstermek.
- PR açmak, merge etmek veya main dalını değiştirmek.

---

## 9. Teslimatlar

- `docs/architecture/customer-data-retention-and-communication-permissions.md` (bu belge)

---

## 10. Doğrulama ve Raporlama

- Mevcut belgelerle çelişki taraması yapıldı; çelişki sessizce çözülmedi.
- Veri sınıflandırması, saklama süresi, iletişim izni yetki kaydı ve insan onay sınırları tanımlanmış.
- Saklama süreleri `PENDING_HUMAN_LEGAL_APPROVAL` olarak işaretlenmiş.
- Durum: `DOCUMENTATION_DELIVERED — INDEPENDENT REVIEW REQUIRED`.
