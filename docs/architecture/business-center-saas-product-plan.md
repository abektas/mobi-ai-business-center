# Mobi AI Business Center — SaaS Ürün Yönü ve Geliştirme Planı

**Durum:** ACCEPTED_PRODUCT_DIRECTION / ARCHITECTURE_ALIGNMENT_REQUIRED
**Tarih:** 2026-12-20
**Kapsam:** Business Center ürün tanımı, SaaS kontrol düzlemi, müşteri tarafı ajan çalışma ortamı ve sonraki geliştirme aşamaları.
**D-01 sınırı:** Bu plan D-01 / D-01.1 kararlarını, görevlerini, kabul kriterlerini veya mevcut uygulama sırasını değiştirmez. D-01.1 bağımsız kabul sürecinde kalır.

## 1. Ürün kararı

Mobi AI Business Center, genel amaçlı Hermes yönetim paneli değil; işletmelerin Mobi AI tarafından kurulmuş dijital çalışan ekiplerini yönettiği merkezi, çok kiracılı kurumsal SaaS çalışma alanıdır.

Müşteri teknik ajan kurulumunu, Hermes profilini, model yapılandırmasını, MCP/entegrasyon kurulumunu veya ajan manifestini düzenlemez. Bu teknik işleri Mobi AI ekibi müşteri bilgisayarında veya müşteriye ait sunucuda yapar.

Müşteri Business Center üzerinden:
- Dijital çalışanlarını ve durumlarını görüntüler.
- İş ve talimat oluşturur, sonuçları takip eder.
- İzin verilen görevleri duraklatır veya iptal eder.
- Yetkisi kapsamındaki işlemleri onaylar veya reddeder.
- Ajan, görev ve model bazında maliyetleri izler.
- Görsel çalışma alanında görev akışını ve ajanlar arası devirleri takip eder.
- Rapor, bildirim ve denetim geçmişini inceler.

Müşteri kendi ajanlarını kuramaz, kaldıramaz, teknik yapılandırmasını veya güvenlik politikasını değiştiremez. Yeni ajan, beceri, entegrasyon veya teknik değişiklik ihtiyacını Mobi AI'ya talep eder. Mobi AI ekibi değişikliği müşteri ortamında, kontrollü sürümleme ve denetimle uygular.

## 2. Hedef mimari

### 2.1 Merkezi SaaS — Mobi AI Business Center

Tek bir merkezi uygulama ve kontrol düzlemi, çok sayıda bağımsız şirket tenant'ına hizmet verir.

Merkezi SaaS sorumlulukları:
- Müşteri/tenant kaydı, hesap açma, oturum, MFA ve kullanıcı rolleri.
- Tenant izolasyonu ve tenant'a bağlı yetkilendirme.
- Business Center arayüzü, görev görünümü, onay kuyruğu ve bildirimler.
- Ajan envanteri ve müşteri için yayınlanmış ajan profillerinin salt okunur görünümü.
- Görev/iş akışı durumları, izinli sonuç özetleri ve operasyon olayları.
- Maliyet ve kullanım telemetrisi.
- Müşteri talimatlarının güvenli kuyruğa alınması ve tenant bağlantısı üzerinden iletilmesi.
- Mobi AI operasyon ekibi için ayrı, daha yüksek yetkili kurulum/servis yönetim alanı.

Merkezi SaaS, müşteri bilgisayarına/sunucusuna doğrudan bağlanmaz; müşteri veritabanına, Hermes dosyalarına veya MCP tokenlarına erişmez; genel amaçlı uzaktan komut/shell çalıştırmaz.

### 2.2 Müşteri tarafı — izole çalışma ortamı

Her şirketin kendi bilgisayarında, kendi sunucusunda veya kendisine tahsis edilmiş VPS ortamında ayrı bir çalışma alanı bulunur. Bu ortamda:
- Hermes Agent ve Mobi AI tarafından yapılandırılmış alt ajanlar.
- Müşteri tarafı orkestrasyon/bağlayıcı bileşenleri.
- MAI-01 PDP ve ilgili politika durumu.
- Yerel görev yürütme, araçlar, entegrasyonlar ve sır kasası.
- Müşteri özel dosyaları, hafıza ve restricted içerik.
- Yerel olay kuyruğu, audit kayıtları ve bağlantı aracısı bulunur.

Hermes profilleri tek başına tenant güvenlik sınırı değildir. Ayrı müşteri ortamı; ayrı OS/container, veri deposu, token dizini ve sır alanı ile kurulmalıdır.

### 2.3 Bağlantı modeli

- Bağlantıyı müşteri ortamındaki agent/connector başlatır: tenant-initiated outbound mTLS.
- Kimlik, sertifika, tenant bağlama ve mesaj bütünlüğü doğrulanır.
- Merkezden gelen talimat yalnızca imzalı, şeması tanımlı, süreli ve tenant'a bağlı mesaj olabilir.
- Müşteri tarafı PDP, talimatı/eylemi yürütmeden önce MAI-01 kapsamında değerlendirir.
- Merkezden gelen mesaj PDP kararını atlayamaz, politika veya yetki genişletemez.
- Bağlantı kesilirse görevler yerelde güvenli şekilde kuyruğa alınır; kritik eylem belirsizlikte fail-closed davranır.

## 3. Veri sınırı ve sonuçların gösterimi

Business Center'ın sonuç gösterebilmesi, tüm müşteri içeriğinin SaaS'a kopyalanması anlamına gelmez.

| Veri türü | Varsayılan konum | Merkezi SaaS'a aktarım |
|---|---|---|
| Tenant kimliği, lisans, kurulum/sürüm/sağlık | Kontrol düzlemi | Gerekli |
| Ajan kimliği, rolü, durum ve sürüm | Müşteri + sınırlı merkez görünümü | Gerekli asgari metadata |
| Görev kimliği, durum, zaman, öncelik | Müşteri + merkez | Gerekli |
| Maliyet, token, model ve kullanım metrikleri | Müşteri + merkez | Gerekli; hassas içerik olmadan |
| Görev sonucu özeti | Önce müşteri ortamı | Veri sınıfı/tenant politikası izin verirse |
| Tam görev çıktısı, dosya, belge, e-posta, CRM/ERP verisi | Müşteri ortamı | Varsayılan olarak aktarılmaz |
| Restricted içerik, özel hafıza, prompt ve ham model çıktısı | Müşteri ortamı | Açık ve ayrı insan kararı olmadan aktarılmaz |
| Sırlar, API anahtarları, MCP/OAuth tokenları | Müşteri ortamı | Asla aktarılmaz |

Business Center'da sonuç görüntüleme için üç sunum seviyesi tasarlanır:
1. **Operasyon özeti:** tamamlandı/başarısız, ajan, süre, maliyet, durum ve güvenli kısa açıklama.
2. **İzinli sonuç:** müşteri veri sınıflandırması ve paylaşım politikası izin verdiğinde yapılandırılmış sonuç veya metin özeti.
3. **Yerel ayrıntı:** hassas çıktı ve belgeler müşteri ortamında kalır; panelde yerel görüntüleyiciye güvenli yönlendirme veya müşterinin kendi ortamında erişim sağlanır.

Her alan için kaynağı, sınıfı, aktarım izni ve saklama süresi tanımlanır. Varsayılanı belirsiz veri aktarılmaz.

## 4. Tenant, hesap ve roller

- Tek SaaS uygulaması, tenant başına güçlü mantıksal ve veri katmanı izolasyonu.
- Her API isteğinde tenant kimliği oturumdan türetilir; istemcinin gönderdiği tenant_id tek başına yetki kaynağı olamaz.
- Veritabanı erişiminde tenant kapsamı zorunlu; mümkünse RLS/ayrı şema veya tenant başına veritabanı, risk ve ölçek değerlendirmesiyle seçilir.
- Tenantlar arası nesne, dosya, cache, arama indeksi, kuyruk, log ve telemetri sızıntısı test edilir.
- Müşteri hesapları: owner, admin, approver, operator, auditor, viewer. Yetkiler MAI-01 PDP ve rol matrisiyle tutarlı olmalıdır.
- Mobi AI çalışanları için ayrı personel kimliği ve ayrı operasyon konsolu bulunur; müşteri hesabı ile Mobi AI personel rolü birleştirilmez.
- Müşteri teknik ajan yönetim yetkisine sahip değildir. Ajan kurulum/değişiklik talebi açabilir ve ilerlemesini izleyebilir.

## 5. Müşteri ve Mobi AI iş akışı

1. Mobi AI müşteri ihtiyacını ve yetkili insanları belirler.
2. Mobi AI müşteri bilgisayarına/sunucusuna izole Hermes çalışma ortamını kurar.
3. Alt ajanları, araçları, yerel modeli/sağlayıcıları ve entegrasyonları yapılandırır.
4. Ajan manifestleri, izinleri, bütçeleri ve onay noktaları MAI-01 ile doğrulanır.
5. Müşteri tenant hesabı açılır; müşteri yalnızca kendi Business Center alanına erişir.
6. Müşteri görev verir, ajan sonuçlarını ve maliyetleri takip eder.
7. Yeni ajan veya teknik değişiklik ihtiyacı Mobi AI servis talebine dönüşür.
8. Mobi AI değişikliği müşteri ortamında test eder, onaylı sürümle yayınlar ve audit kaydı bırakır.

## 6. Business Center modülleri

| Modül | Müşteri işlevi |
|---|---|
| Genel Bakış | Ajan durumu, işler, bekleyen onaylar, maliyet ve uyarılar |
| Dijital Çalışanlar | Ajan profili, rol, uzmanlık, sorumlu yönetici, durum, performans; teknik ayarlar salt okunur |
| Görev ve Talimat Merkezi | İş talebi, talimat, öncelik, durum, sonuç, duraklatma/iptal talebi |
| Görsel Çalışma Alanı | Ajanlar arası iş akışı, görev düğümleri, devirler, bekleme ve onay kapıları; salt okunur operasyon görünümü |
| Onay Merkezi | Kapsamı, riski, mali etkisi ve Danışman notuyla onay/ret |
| Maliyet ve Kullanım | Ajan/model/görev bazında token, API ve yerel/bulut maliyeti, bütçe ve uyarı |
| Sonuçlar ve Raporlar | İzinli sonuçlar, günlük/haftalık raporlar, kaynak ve veri sınıfı bilgisi |
| Bildirim Merkezi | Tamamlanma, hata, bağlantı, bütçe, onay ve güvenlik bildirimleri |
| Güvenlik ve Denetim | İnsan/ajan eylemleri, onaylar, iptaller, PDP kararları, Danışman durdurmaları |
| Mobi AI Servis Talepleri | Yeni ajan, entegrasyon, teknik değişiklik ve destek talebi; müşteri teknik yapılandırma yapmaz |
| Kullanıcı ve Yetkiler | Şirket kullanıcıları, roller, MFA ve oturum yönetimi |

Görsel çalışma alanı Hermes'in ham terminali veya uzaktan masaüstü değildir. Müşteriye ajanların operasyonel akışını gösterir; keyfi komut çalıştırmaz.

## 7. İptal, durdurma ve onay semantiği

- Müşteri görev iptali isteyebilir; iptal isteği müşteri tarafı connector'a iletilir ve yürütme durumu doğrulanır.
- Görev iptali, dış sistemde geri alınamaz bir işlemi otomatik geri almış sayılmaz.
- Güvenlik nedeniyle Danışman durdurması müşteri UI'sında görünür; müşteri veya Yönetici bunu kaldıramaz.
- Kritik eylem onayı müşteri tarafı PDP'de tekrar doğrulanır; SaaS UI onayı tek başına yürütme izni değildir.
- Onaylar tek kullanımlık, kapsamlı, süreli ve yetkili insan kimliğine bağlıdır.
- Bağlantı veya onay doğrulaması yoksa kritik eylem fail-closed olur.

## 8. Maliyet modeli

- Maliyet kayıtları müşteri ortamında kaynak gerçekliğiyle üretilir.
- Model/provider, input-output token, yerel donanım tahmini, görev/ajan eşlemesi ve fiyat listesi sürümü tutulur.
- Merkezi SaaS'a yalnızca müşteri politikasının izin verdiği kullanım/maliyet metrikleri aktarılır.
- Yerel model maliyeti ile bulut API faturası ayrı gösterilir; tahmin ile gerçekleşen tutar karıştırılmaz.
- Müşteri bütçe ve uyarı limitlerini görebilir; teknik model yönlendirme ayarını Mobi AI yönetir.
- MAI-01 R16 ve müşteri bütçe politikası yürütme anında müşteri tarafında uygulanır.

## 9. Mobi AI operasyon alanı

Müşteri çalışma alanından ayrı bir personel konsolu gerekir:
- Müşteri kurulum envanteri, sürüm ve bağlantı sağlığı.
- Ajan paketleri, manifest sürümleri ve dağıtım durumu.
- Müşteri talep/kurulum/değişiklik kuyruğu.
- İmzalı paket yayınlama, aşamalı güncelleme ve rollback.
- Süreli, kapsamlı, müşteri onaylı destek erişimi.
- Servis SLA ve lisans görünümü.

Bu konsol müşteri ortamında keyfi komut yürütme yetkisi vermez. Destek erişimi ayrı, süreli ve denetlenebilir onaya bağlıdır.

## 10. Aşamalı ürün yol haritası

### P0 — Ürün sözleşmesi ve mimari hizalama
- Bu ürün yönünü mevcut ADR, veri modeli, güvenlik modeli ve roadmap ile tutarlı hâle getir.
- Kontrol düzlemi / müşteri veri düzlemi sorumluluklarını kesinleştir.
- Tenant identity, tenant isolation, data egress ve connector sözleşmelerini tanımla.
- D-01/D-01.1 kapsamını değiştirmeden bağımlılıkları haritala.

### P1 — Merkezi SaaS temel
- SaaS giriş, MFA, tenant üyeliği, roller ve tenant-scoped API.
- Tenant izolasyon testleri (API, DB, cache, object storage, search, queue, logs).
- Tenant onboarding, lisans ve hesap yönetimi.
- Demo/staging/production veri ayrımı.

### P2 — Müşteri bağlantısı ve ajan görünürlüğü
- Müşteri tarafı connector enrollment, tenant-bound mTLS, sertifika yenileme/iptal.
- Ajan envanteri, heartbeat, health ve sürüm telemetrisi.
- Görev durum olayları ve güvenli sonuç özetleri.
- Bağlantı kopması, tekrar oynatma ve sıra/kimlik doğrulama davranışları.

### P3 — Müşteri operasyon çalışma alanı
- Talimat/görev oluşturma ve güvenli kuyruk.
- Görev durumları, iptal talebi ve doğrulanmış iptal sonucu.
- Görsel workflow/agent activity görünümü.
- Onay/ret, Danışman stop görünümü ve audit.
- Maliyet, bütçe ve bildirimler.

### P4 — Mobi AI servis/kurulum operasyonu
- Ajan katalog/paketleri ve sürümlü manifestler.
- Müşteri için ajan kurulum/değişiklik talebi.
- Güvenli provisioning, rollout, rollback ve destek erişim akışı.
- Kurulum ve servis operasyon raporları.

### P5 — Üretim sertleştirme ve ölçek
- Bağımsız güvenlik incelemesi ve tenant izolasyon saldırı testleri.
- Yük, yedekleme, felaket kurtarma, gözlemlenebilirlik.
- Veri saklama, dışa aktarma, offboarding ve silme kanıtı.
- Erişilebilirlik, mobil kullanım ve müşteri kabul testleri.

## 11. Kabul kriterleri

- İki ayrı tenant ile çapraz veri/işlem erişimi tüm katmanlarda reddedilir.
- Her müşteri yalnızca kendi ajan, görev, onay, maliyet, rapor ve servis taleplerini görür.
- Müşteri tarafı connector yalnızca kendi tenant kimliğiyle merkezle haberleşir.
- Merkezden keyfi shell, terminal, dosya sistemi veya DB erişimi yoktur.
- Her talimat/komut imzalı, şemalı, süreli ve müşteri tarafı PDP kontrolünden geçer.
- PDP DENY/REQUIRE_APPROVAL sonucunda Hermes eylemi başlatılmaz.
- Müşteri iptal isteği ile fiili durdurma sonucu ayrı kaydedilir.
- Restricted içerik varsayılan olarak müşteri ortamından çıkmaz.
- Görev sonucu aktarımı veri sınıfı ve paylaşım politikasıyla sınırlandırılır.
- Maliyet rakamları kaynağı, para birimi, fiyat sürümü ve tahmin/gerçek ayrımıyla gösterilir.
- Ajan kurulum/değişiklik yalnızca Mobi AI kontrollü servis akışıyla yapılır.
- D-01/D-01.1 dosyaları ve kabul kapıları bu plan nedeniyle değiştirilmez.

## 12. Mevcut mimari belgeleriyle hizalama notları

Mevcut platform mimarisi, ADR, veri modeli ve roadmap içindeki bazı tasarımlar bu ürün yönüyle çelişebilir:
- Müşteri başına ayrı panel/kimlik doğrulama yerine merkezi SaaS kimliği ve ortak Business Center.
- Merkezi SaaS'ın yalnızca anonim sağlık metrikleri değil, izinli görev/ajan/onay/maliyet metadata'sını göstermesi.
- Müşteri içeriğinin yine müşteri tarafında kalması ve sonuçların sınıflı/izinli aktarımı.
- Müşteri UI'sının ajan/workflow teknik düzenleyicisi değil operasyonel gözlem ve talimat arayüzü olması.

Bu dosya ürün yönünü tanımlar; ilgili ADR ve veri modeli değişiklikleri P0 mimari incelemesinde gerekçeli şekilde önerilmeli, mevcut kararlar sessizce değiştirilmemelidir. Herhangi bir yeni güvenlik sınırı veya veri aktarım kararı uygulanmadan önce MAI-01 ile tutarlılık denetlenir.


---

## 13. Mobi AI iç operasyonu ve Hermes organizasyonu

Mobi AI, Business Center SaaS'ını ve müşteri hizmetlerini bir veya birden fazla kendi Hermes ajanıyla yönetebilir. Bu iç operasyon yapısı müşteri ajanlarından ve müşteri tenant'larından ayrı tutulur.

### 13.1 İç Hermes rolleri

- **Yönetici Hermes:** Kurucu/yetkili insanın talimatlarını alır; işleri uzman ajanlara dağıtır; müşteri portföyü, hizmet operasyonu ve SaaS durumuna ilişkin özet üretir. Tek başına güvenlik/politika otoritesi değildir.
- **Ürün ve Yazılım Hermes:** GitHub görevlerini, mimari dokümantasyonu, geliştirme/test kanıtlarını ve sürüm hazırlığını yürütür. Korunan dallar ve görev kapsamları dışında işlem yapamaz.
- **Operasyon Hermes:** Müşteri onboarding, kurulum envanteri, sürüm/sağlık, destek ve servis taleplerini takip eder.
- **Araştırma ve İş Geliştirme Hermes:** Pazar, sektör, potansiyel müşteri ve ürün fırsatları araştırır; bulguları kaynaklarıyla raporlar.
- **Danışman Hermes:** MAI-01 ilkeleri ve güvenlik sınırları açısından bağımsız kontrol yapar; durdurma yetkisi kendi tanımlı sınırları içinde kalır. Yönetici Hermes veya diğer ajanlar bu durdurmayı kaldıramaz.
- Başlangıçta bu roller ayrı fiziksel sunucular olmak zorunda değildir; ancak kimlik, profil, araç izinleri, hafıza, sırlar, görev kapsamı ve audit bakımından ayrıştırılmalıdır. Gerekli olduğunda ayrı Hermes örneklerine ayrılır.

İç ajanlar yalnızca kendilerine tanımlanmış görevleri ve veri kapsamlarını kullanır. Müşteri ortamlarına sınırsız erişim, tenantlar arası veri erişimi veya kendi yetkisini artırma imkânı verilmez. Kritik değişiklik, yayınlama, harcama ve müşteri verisine erişim MAI-01 ve yetkili insan onaylarına tabidir.

### 13.2 Mobi AI Yönetim Konsolu

Business Center SaaS içinde müşteri alanından ayrı bir Mobi AI personel/operasyon konsolu bulunur. Bu konsol yalnızca Mobi AI'nın yetkili personeli ve iç ajanları içindir:
- SaaS servis sağlığı, tenant onboarding ve lisans durumu.
- Müşteri başına Hermes kurulum envanteri, sürüm, bağlantı ve sağlık.
- İç Hermes ajanlarının görevleri, durumları, maliyetleri ve performans özetleri.
- GitHub görevleri, CI kanıtları, release hazırlığı ve onay kuyruğu.
- Müşteri talepleri, destek/SLA, kurulum ve değişiklik iş listeleri.
- Maliyet, kaynak, abonelik ve hizmet operasyonu raporları.
- Güvenlik olayları, audit ve insan onayları.

Mobi AI Yönetim Konsolu müşteri Business Center arayüzünden ayrı rol/izin ve veri erişim sınırlarına sahip olmalıdır. Konsolun varlığı keyfi müşteri sunucusu komutu, terminal veya doğrudan DB erişimi sağlamaz.

## 14. Her müşteriye atanmış Müşteri İlişkileri Hermes Ajanı

Her firma/tenant için ayrı kimlik ve tenant'a özel hafıza alanına sahip bir **Müşteri İlişkileri Hermes Ajanı (Customer Success & Relationship Agent)** atanır. Bu ajan Mobi AI hizmet ekibinin müşteri temsilcisi ve ihtiyaç takip koordinatörüdür; müşterinin teknik sistem yöneticisi değildir.

### 14.1 Sorumluluklar
- Firmanın faaliyet alanını, iş modelini, organizasyonunu ve çalışma biçimini öğrenmek.
- Yetkili müşteri kişilerini, iletişim tercihlerini ve hizmet kapsamını kayıt altında tutmak.
- Müşterinin istek, ihtiyaç, şikâyet, beklenti ve geliştirme taleplerini toplamak.
- Talepleri kategori, öncelik, etki, aciliyet ve hedef tarih ile sınıflandırmak.
- Açık, bekleyen, engellenmiş ve tamamlanmış talepleri takip etmek; durum güncellemeleri hazırlamak.
- Müşterinin dijital çalışanları, iş akışları, kullanım ve izinli performans metriklerini izleyerek iyileştirme fırsatları belirlemek.
- Periyodik müşteri durum, memnuniyet, kullanım, değer/ROI ve risk raporu hazırlamak.
- Destek, yeni ajan, entegrasyon ve özel geliştirme taleplerini Mobi AI iç operasyon kuyruğuna aktarmak.
- Müşteriye verilecek yanıtları taslaklamak; yalnızca kendisine açıkça verilmiş iletişim yetkisi kapsamında göndermek.
- Müşteri ile Mobi AI Yönetici Hermes/Operasyon Hermes arasında koordinasyon sağlamak.

### 14.2 İzolasyon ve sınırlar
- Her müşteri ilişkileri ajanı yalnızca kendi tenant'ına ait müşteri profili, görüşme özeti, talepler, hizmet geçmişi ve izinli operasyon metadata'sına erişir.
- Müşteri hafızası tenant bazında ayrıdır; başka müşterinin verisi, konuşması veya ticari sırrı hiçbir koşulda bağlam olarak kullanılmaz.
- Müşteri ajanı kendi başına teknik ajan kuramaz/kaldıramaz, Hermes yapılandırması veya entegrasyon değiştiremez, politika/rol/bütçe yükseltemez.
- Müşteri talebini doğrudan yürütme komutuna dönüştüremez; önce servis talebi veya iç görev oluşturur. Teknik uygulama ilgili Mobi AI uzmanı, müşteri tarafı çalışma ortamı ve MAI-01 kontrollerinden geçer.
- Fiyat/taahhüt/sözleşme değişikliği, harcama, veri aktarım izni, erişim yetkisi veya kritik müşteri iletişimi için yetkili insan onayı gerekir.
- Müşteri ajanının müşteriyle iletişim yetkisi kanal, alıcı, konu, sıklık ve içerik kapsamı bakımından ayrıca tanımlanır ve denetlenir.
- Ajanın müşteriyle ilişkisi sona erdiğinde tenant hafızası, açık talepler ve devir paketi kontrollü offboarding sürecine tabi olur.

### 14.3 Müşteri talep yaşam döngüsü
1. Talep müşteri paneli, yetkili iletişim kanalı veya Mobi AI personeli üzerinden alınır.
2. Müşteri İlişkileri Hermes talebi kaydeder; kategori, öncelik, etki ve kapsamı belirler.
3. Eksik bilgi varsa müşteriden açıklama ister; karar/taahhüt uydurmaz.
4. Talep destek, operasyon, ürün/yazılım veya araştırma kuyruğuna yönlendirilir.
5. Yetki ve güvenlik kontrolü yapılır; gerekiyorsa insan onayı beklenir.
6. İlerleme ve engeller müşteri kaydına işlenir; izinli durum bilgisi müşteriye bildirilir.
7. Tamamlanma müşteri tarafından doğrulanır veya doğrulanabilir kanıtla kapatılır.
8. Tekrarlayan talepler ürün iyileştirme ve müşteri başarı raporuna girdi olur.

## 15. Birleşik işletim modeli ve mimari akış

- **Kurucu / yetkili insan:** Nihai ticari ve kritik operasyon kararları.
- **Mobi AI Yönetici Hermes:** İç operasyon koordinasyonu; yetki devri veya politika oluşturma yapamaz.
- **Mobi AI uzman Hermes ajanları:** Ürün/yazılım, operasyon, araştırma ve müşteri hizmetleri görevleri.
- **Danışman / MAI-01:** Bağımsız politika ve güvenlik kontrolü; stop kararını yetkisiz taraflar kaldıramaz.
- **Mobi AI Business Center:** İki ayrı alanı olan merkezi SaaS: (A) yalnızca Mobi AI personeli için Yönetim Konsolu, (B) her tenant için izole müşteri çalışma alanı.
- **Müşteri İlişkileri Hermes Ajanı:** Her müşteri için ayrı tenant-bound temsilci; müşteri ihtiyaç ve taleplerini izler, iç ekibe yönlendirir.
- **Müşteri Hermes çalışma ortamı:** Her firmaya özel izole ajanlar, veri, araçlar, sırlar ve MAI-01 PDP.

Temel akış: Yetkili insan → Mobi AI Yönetici Hermes → ilgili uzman/iç müşteri ajanı → görev ve onay iş akışı → müşteri tenant'ındaki Hermes ortamı → MAI-01 PDP kontrolü → izinli sonuç/metadata → Business Center. Müşteri talebi Müşteri İlişkileri Hermes Ajanı üzerinden iç operasyon kuyruğuna girer; teknik değişiklikler doğrudan müşteri temsilcisi ajan tarafından uygulanmaz.

## 16. Güncellenmiş aşamalı yol haritası

Mevcut P0-P5 aşamalarına aşağıdaki iş paketleri eklenir; D-01/D-01.1 kapıları ve sırası değişmez:

- **P0-A — İç Hermes organizasyonu ve yetki matrisi:** Yönetici, Ürün/Yazılım, Operasyon, Araştırma/İş Geliştirme ve Danışman rollerinin görev, araç, hafıza, bütçe ve insan onay sınırlarını tanımla.
- **P0-B — Tenant başına Müşteri İlişkileri Ajanı:** Kimlik, tenant'a özel hafıza, müşteri profili, talep yaşam döngüsü, iletişim yetkileri, devir ve offboarding gereksinimlerini tanımla.
- **P0-C — İki alanlı SaaS yönetim modeli:** Mobi AI Yönetim Konsolu ile müşteri çalışma alanının rol, veri ve erişim sınırlarını tanımla.
- **P0-D — MAI-01 / Workers entegrasyon sözleşmesi:** Business Center ana ürün, Workers/MAI-01 müşteri tarafı güvenlik bileşeni olacak şekilde API, PDP, olay, veri sınırı ve sürüm uyumluluğunu tanımla; kaynak kodu/commit kanıtını doğrula.
- **P0-E — İç Hermes işletim modeli:** İç Hermes rollerini araç, veri, hafıza, bütçe, onay, audit ve Mobi AI Yönetim Konsolu iş akışlarıyla ayrıntılandır.
- **P0-F — Müşteri İlişkileri Ajanı sözleşmesi:** Tenant hafızası, talep yaşam döngüsü, iletişim yetkisi, insan onayı ve offboarding kurallarını operasyonel sözleşmeye dönüştür.
- **P0-G — İki alanlı kimlik ve ADR çözümlemesi:** Müşteri alanı/personel alanı kimlik, oturum, rol ve API sınırlarını; ADR-11…ADR-14 önerilerini insan kararına sun.
- **P0-H — Birleşik hazırlık ve bağımsız inceleme:** P0-A…P0-G ile P1…P5 görev envanterini, bağımlılıkları, kabul kanıtlarını ve dosya sayılarını doğrula; bağımsız inceleme paketi hazırla.
- **P1/P2 — Envanter ve telemetri:** Müşteri ilişkileri ajanı, müşteri Hermes ortamı ve dijital çalışanların durumunu minimum gerekli metadata ile ilişkilendir.
- **P3/P4 — Talep ve servis operasyonu:** Müşteri talebi → sınıflandırma → iç uzman kuyruğu → insan/MAI-01 kontrolü → müşteri bilgilendirme akışını kur.
- **P5 — Pilot ve güvence:** Birden fazla tenant üzerinde hafıza izolasyonu, müşteri iletişim yetkisi, talep takibi, rol ayrımı ve audit testleri yap.

## 17. İlave kabul kriterleri

- Her müşteri için ayrı Müşteri İlişkileri Hermes kimliği ve tenant'a bağlı hafıza bulunur.
- Tenant A müşteri ajanı Tenant B'ye ait hiçbir profil, talep, konuşma, dosya veya telemetriyi okuyamaz.
- Müşteri talepleri kayıtlı, durumlu, öncelikli, sorumlusu ve audit izi olan iş öğelerine dönüşür.
- Müşteri ajanı teknik yapılandırma, ajan provisioning, güvenlik politikası veya yetki değişikliği yapamaz.
- Müşteri iletişimi tanımlı kanal/alıcı/kapsam yetkisine bağlıdır; ticari taahhüt ve kritik mesajlar insan onayına tabidir.
- Mobi AI iç ajanları ile müşteri tenant ajanları kimlik, hafıza, sır ve araç yetkileri bakımından ayrıdır.
- Yönetici Hermes Danışman stop kararını kaldıramaz; MAI-01 tek politika otoritesi olarak kalır.
- Mobi AI Yönetim Konsolu müşteri çalışma alanından ayrı yetki ve veri sınırlarıyla korunur.
- Hiçbir yeni rol veya ajan D-01/D-01.1 kararlarını, kabul kapılarını veya insan yetkilerini genişletmez.


## 18. Business Center ve MAI-01 / Workers ürün sınırı

Mobi AI Business Center birleşik ürünün ana SaaS uygulaması, merkezi kontrol düzlemi ve müşteri arayüzüdür. MAI-01 / Workers ise müşteri tarafında Hermes yürütmesini denetleyen güvenlik/politika bileşenidir. İki bileşen aynı ürün mimarisinin parçalarıdır; ancak mevcut aşamada depoları fiziksel olarak birleştirilmez.

- Business Center deposu ürün arayüzü, tenant yönetimi, merkezi operasyon metadata'sı, müşteri ve personel çalışma alanları ile SaaS iş akışlarının sahibidir.
- Workers deposu MAI-01 PDP, ajan kimliği/yetkisi, görev/eylem sınırları, insan onayı, bütçe denetimi, Danışman stop ve güvenlik audit işlevlerinin sahibidir.
- Hermes, müşteri başına izole müşteri bilgisayarı/VPS/sunucu ortamında çalışır. Workers/MAI-01 bu müşteri tarafı güvenlik sınırında eylem öncesi karar verir.
- Business Center, Workers/MAI-01 kararını taklit edemez, geçersiz kılamaz veya kendi merkezi servisiyle ikame edemez. PDP tek politika otoritesi olarak müşteri tarafında kalır.
- İki depo arasında sürümlenmiş ve doğrulanabilir API/olay sözleşmesi kurulur. Sözleşme; tenant/agent/task/action/approval kimlikleri, imzalı ve süreli talimatlar, idempotency/replay koruması, timeout/retry ve audit metadata'sını kapsar.
- Müşteri ortamından merkeze bağlantı tenant-bound outbound mTLS ile başlatılır. Merkez müşteri DB'sine, dosya sistemine, Hermes state'ine veya MCP/OAuth tokenlarına doğrudan erişmez; keyfi shell/terminal/uzaktan komut kanalı bulunmaz.
- Merkezi SaaS'a yalnızca izinli asgari operasyon metadata'sı ve veri sınıfı/politikası aktarımına izin verdiği güvenli sonuç özeti gönderilebilir. Restricted müşteri içeriği, hafıza, prompt/ham çıktı ve sırlar müşteri tarafında kalır.
- Workers kaynak kodu, testleri, branch/commit geçmişi ve gerçek build/CI kanıtı doğrulanmadan geçmişte raporlanmış kural/test sayıları veya uygulama kabiliyetleri mevcut kabul edilmez. Kaynak yoksa entegrasyon görevi BLOCKED olarak raporlanır; kod uydurulmaz veya başka depodan varsayımla kopyalanmaz.
- MAI-01 DENY veya REQUIRE_APPROVAL kararı yürütmeyi başlatmaz; Danışman stop'u Yönetici Hermes, müşteri kullanıcısı veya başka ajan tarafından kaldırılamaz. Yetkili insan onayı mevcut kararlarla sınırlı kalır.
- Bu entegrasyon kararı D-01/D-01.1 kapsamını, dosyalarını, kabul kriterlerini veya uygulama sırasını değiştirmez.

Bu bölüm P0-D ve P0-H görevleriyle doğrulanır. Mimari sözleşme ve kaynak doğrulaması tamamlanmadan entegrasyon kodu geliştirilmez.
