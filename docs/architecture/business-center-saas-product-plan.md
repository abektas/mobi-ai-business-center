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
