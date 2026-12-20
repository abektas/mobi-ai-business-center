# MAI-01 D-01 — Nihai Karar Tutarlılığı ve İnsan Onay Paketi Görevi

**Dal:** `feature/mai01-d01-final-approval-package`
**Başlangıç:** `fbf73a0f044bb07702f5f10b070ec499a2453d7c`
**Durum:** HERMES UYGULAYACAK — DOKÜMANTASYON / TASARIM SON KONTROLÜ
**Yetki:** Kullanıcı aşağıdaki varsayılanları MAI-01 kararları olarak onaylamıştır. Bu görev D-01'in insan tarafından nihai onaylandığı anlamına GELMEZ.

## 1. Amaç

R12 bağımsız incelemesiyle kapatılan D-01 tasarımını yeniden açmadan, aşağıdaki onaylanmış kararları mimari ve görev belgelerine tutarlı biçimde işlemek; yalnızca gerçek çelişki/eksikleri düzeltmek ve D-01 için kısa, denetlenebilir nihai insan onay paketi hazırlamak.

## 2. Onaylanmış kararlar

1. **Restricted veri / bulut model:** `restricted` sınıfındaki sözleşme, fiyat, müşteri kaydı, e-posta, şirket hafızası, prompt ve çıktılar müşteri ortamından çıkmaz. Yalnızca müşteri ortamında çalışan yerel model kullanılabilir. Bulut modele aktarım varsayılan olarak yasaktır; istisna ancak ayrı, açık insan kararı ve veri sınıflandırma/politika revizyonuyla mümkündür.
2. **Break-glass:** Yalnızca önceden yetkilendirilmiş insan tarafından; MFA, açık gerekçe, dar kapsam, kısa süre, tek kullanımlık/tekrar kullanılamaz yetki ve değiştirilemez audit kaydıyla. Yönetici veya ajan tek başına yetki veremez. Danışman stop'unu insan yetkisi ve PDP doğrulaması olmadan kaldıramaz.
3. **PDP sürüm stratejisi:** Tenant başına sürüm sabitlenir ve imzalı sürüm/politika manifesti doğrulanır. Onaysız otomatik sürüm yükseltmesi yoktur. Uyumsuzluk, imza/manifest doğrulama hatası veya desteklenmeyen sürümde fail-closed; yükseltme kontrollü ve denetlenebilir olur.
4. **human_authorities / MFA:** Yetki kayıtları tenant-local, kapsam/eylem/başlangıç-bitiş/iptal/veren insan/MFA doğrulamasını içerecek şekilde tutulur. Kritik yetki verme, değiştirme ve Danışman stop kaldırma işlemlerinde MFA zorunludur. Servis hesabı, ajan veya Yönetici kendi kendine insan yetkisi üretemez.
5. **agent_keys:** Tenant-local public-key kayıtları; her anahtar için kimlik, izinli event türleri, geçerlilik aralığı, iptal ve rotasyon durumu tutulur. Süresi dolmuş/iptal edilmiş/uyuşmayan anahtar reddedilir. Rotasyon kontrollü, örtüşme süresi açıkça sınırlandırılmış ve audit kayıtlıdır. Bu görevde kanıtsız sabit saat/gün değeri uydurulmayacak; gerekiyorsa parametre kararı açık bırakılacaktır.
6. **request_hash:** RFC 8785 JSON Canonicalization Scheme (JCS) kullanılır. Girdi JSON değeri ile kanonik UTF-8 byte dizisi ayrıştırılır; hash yalnızca kanonik byte dizisi üzerinden hesaplanır. RFC 8785'te olmayan Unicode NFC normalizasyonu veya özel sayı dönüşümü eklenmez.
7. **Merkezî-tenant iletişimi:** Tenant ortamından başlatılan outbound mTLS tabanlı, tenant kimliğine bağlı, dar kapsamlı ve denetlenebilir komut/yanıt kanalı. Merkezî kontrol düzlemi tenant DB'ye doğrudan bağlanmaz, tenant DB credential'ı edinmez ve keyfî uzaktan komut çalıştıramaz.

## 3. Aşama sınırları — bu görevde karar verilmeyecek

- **D-02:** Müşteri IdP yoksa MFA'nın ayrıntılı zorunluluk modeli, kimlik/oturum uygulama aşamasında karara bağlanacaktır.
- **D-04:** KOBİ iki kişi kuralı ile 24 saat itiraz mekanizması, onay akışı aşamasında karara bağlanacaktır.
- **Operasyonel parametreler:** RPO/RTO ve hizmet seviyesi sayıları, kontrol düzlemi barındırma ayrıntıları ve tenant VPS/DB fiyatlandırması uygulama/ürün operasyon planında netleştirilecektir. Bu görevde rakam uydurulmayacaktır.
- Bu başlıklar D-01'deki güvenlik sınırlarını zayıflatacak biçimde kullanılamaz.

## 4. Yapılacak işler

1. Repo içindeki mevcut D-01 mimari belgesini, implementation breakdown'ı, R12 raporunu ve ilgili karar/ilke belgelerini incele.
2. Yukarıdaki 7 kararı doğru belge konumlarına işle; belgeler arasında terim, normatif güç (MUST/MUST NOT), güven sınırı ve aşama bağımlılığı tutarlılığı sağla.
3. R12'de kapatılan JCS, tenant DB/FK, migration DOWN yasağı, audit kilidi ve fail-closed hükümlerini geriye dönük değiştirme veya zayıflatma.
4. Yinelenen/çelişkili ifadeleri yalnızca bu kararların uygulanması için zorunluysa düzelt. Kapsam dışı biçim/kozmetik düzenleme yapma.
5. Her karar için belge/bölüm referansı ve doğrulanabilir arama/inceleme kanıtı içeren kısa bir sonuç raporu oluştur.
6. D-01 nihai insan onay paketi hazırla: kapsam, mimari karar özeti, kapatılmış kritik bulgular, kalan D-02/D-04/operasyon bağımlılıkları ve açık riskler.
7. Gerçek bir çelişki çözülemiyorsa tahmin yürütme; `BLOCKED` olarak raporla ve yalnızca o kararı belirt.

## 5. Kesin yasaklar

- Kod, SQL, migration, schema, test kodu, altyapı, Docker, CI/CD, deployment veya canlı bağlantı değişikliği YOK.
- D-02…D-08 uygulaması YOK.
- PR açma, merge, main'e gönderme veya branch birleştirme YOK.
- D-01'i Hermes kendi başına `APPROVED` ilan edemez. Yalnızca `READY_FOR_HUMAN_APPROVAL` veya somut engel varsa `BLOCKED` sonucu verebilir.
- R12'yi tekrar açma; yeni ve kanıtlanmış bir çelişki olmadıkça R1–R12 revizyon döngüsüne dönme.
- Yeni karar üretme, onaylanmamış kapsam genişletme veya kullanıcı adına istisna tanımlama YOK.

## 6. Teslim ve kabul ölçütleri

Teslimler `docs/tasks/` altında:
- Güncellenmiş ilgili tasarım/karar belgeleri (yalnızca gerekiyorsa)
- `mai01-d01-final-approval-package.md`
- `mai01-d01-final-consistency-review-report.md`

Kabul:
- 7 onaylı karar belgelerde tutarlı ve izlenebilir.
- D-02, D-04 ve operasyonel parametreler doğru aşamalara bırakılmış.
- R12'nin kapatılmış hükümleri korunmuş.
- Kod/SQL/migration/altyapı/deployment/live değişikliği yok.
- Tüm iddialar dosya/bölüm ve somut kanıtla desteklenmiş.
- Son durum yalnızca `READY_FOR_HUMAN_APPROVAL` veya `BLOCKED`.

**Sonraki adım:** İnsan D-01 onayı. Bu görev tamamlandığında D-02 uygulamasına otomatik geçiş yapılmayacaktır.
