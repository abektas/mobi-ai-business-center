# MAI-01 Güvenlik ve Yetkilendirme Denetimi

**Durum:** Tamamlandı (rapor: mai01-guvenlik-yetkilendirme-denetim-raporu.md)  
**Öncelik:** P0 — üretim öncesi zorunlu  
**Depo:** `abektas/mobi-ai-business-center`  
**Kapsam:** Mevcut Business Center kodu ve MAI-01/PDP entegrasyon sınırları

## 1. Amaç

Business Center'ın gerçek müşteri ortamına alınmadan önce güvenlik ve yetkilendirme açısından mevcut durumunu kanıtlarla değerlendirmek. Önceki fonksiyonel, E2E, erişilebilirlik ve responsive testlerinin başarılı olması bu denetimin yerine geçmez.

Denetim; gerçek kimlik doğrulama ve oturum güvenliği, tenant izolasyonu, sunucu tarafı yetkilendirme, PDP kararlarının zorunlu uygulanması ve kritik işlem onaylarının güvenliğini kapsar.

## 2. Değiştirilemez sınırlar

- Bu görev öncelikle **denetim ve kanıt toplama** görevidir. Denetim sırasında bulguları gizlemek veya testleri geçirebilmek için güvenlik kontrollerini gevşetmek yasaktır.
- İlk aşamada uygulama kodunda düzeltme yapma. Önce bulguları, önem derecelerini, yeniden üretim adımlarını ve kanıtlarını raporla. Düzeltme gerekiyorsa ayrı, sınırları belirli görevler öner.
- `main` dalına merge, üretim dağıtımı, canlı müşteri ortamı, gerçek Cloudflare/MAI-01 bağlantısı veya müşteri verisi üzerinde işlem yapma.
- Gerçek servis/kimlik bilgileri, tokenlar veya müşteri verileri kullanma. Testler kontrollü ve sentetik verilerle yürütülsün.
- Teknik olarak yapılabiliyor olması yetki verildiği anlamına gelmez. Belirsizlikte sistem kapalı kalmalı (fail-closed).
- Tenant kimliği istemci girdisinden güvenilir kabul edilmemeli; sunucu tarafında doğrulanmalı ve her veri/işlem erişiminde kapsam zorlanmalı.
- Yönetici, Danışman'ın güvenlik durdurmasını tek başına kaldıramaz. Danışman politika oluşturamaz veya yetki genişletemez. İnsan onayı gereken işlemlerde doğrulanabilir ve kapsamı belirli onay aranır.

## 3. Denetim alanları

### A. Kimlik doğrulama ve oturum
- Demo/localStorage tabanlı kimlik doğrulamanın gerçek kimlik doğrulamadan ayrımını doğrula.
- Üretim modunda demo kimliği veya istemci tarafında değiştirilebilir oturum verisiyle yetki kazanılamadığını kontrol et.
- Oturum oluşturma, doğrulama, sona erdirme, süre aşımı, yenileme, cookie/token saklama, CSRF ve XSS etkilerini incele.
- Kimlik doğrulama yokken korumalı API ve sayfalara doğrudan erişimi dene.

### B. Tenant izolasyonu
- Tenant kimliğinin kaynağını ve güven sınırını belirle.
- Her API, sorgu, görev, olay, sağlık kaydı ve rapor erişiminde tenant kapsamının sunucu tarafında zorlandığını doğrula.
- Tenant A kullanıcısının Tenant B verisini ID değiştirerek, istek gövdesini değiştirerek, URL/query parametresiyle veya doğrudan API çağrısıyla okuyamadığını/değiştiremediğini test et.
- Cache, log, export, dosya, websocket/event, background job ve hata yanıtlarında tenantlar arası sızıntı ihtimalini incele.
- Tenant kimliği eksik, geçersiz veya çelişkili olduğunda erişimin reddedildiğini doğrula.

### C. Sunucu tarafı yetkilendirme ve PDP
- PDP kararının yalnızca UI'da değil, işlemi gerçekleştiren güvenilir sunucu katmanında zorunlu olduğunu doğrula.
- İstemcinin `allow`, rol, izin, tenant, karar sonucu veya onay alanlarını taklit ederek kontrolü aşamadığını test et.
- PDP erişilemiyor, zaman aşımına uğruyor, bozuk/eksik yanıt dönüyor veya imza doğrulanamıyorsa hassas işlemin reddedildiğini kanıtla.
- PDP kararlarının tenant, aktör, eylem, kaynak, kapsam ve zaman bakımından doğru bağlandığını kontrol et.
- R01–R16 politika kataloğu ile gerçek enforcement noktaları arasında boşluk/çelişki olup olmadığını çıkar. Özellikle R04 tenant izolasyonu, R08/R09 Danışman durdurması ve R16 toplam bütçe sınırını incele.
- UI'daki gizleme/disable davranışını yetkilendirme kanıtı sayma.

### D. Kritik işlemler ve insan onayı
- Görev başlatma, iptal, dış sistemde değişiklik, satın alma/harcama, veri dışa aktarma ve yönetim işlemlerinin yetki gereksinimlerini çıkar.
- Onayların aktör, tenant, işlem, kaynak, tutar/kapsam ve geçerlilik süresiyle bağlandığını doğrula.
- Onayın tekrar kullanımı, başka tenant/işlem için kullanımı, süresi geçmiş onay, replay ve yarış durumu testlerini yap.
- Danışman durdurmasının Yönetici veya uzman ajan tarafından aşılamadığını doğrula.
- Karar 53 kapsamındaki yetkisiz harcama/satın alma akışında insan onayı olmadan iptal/iade dahil yetki sınırlarının ihlal edilmediğini kontrol et.

### E. API, olay ve imza güvenliği
- `task-api`, `event-api`, `health-api` ve PDP connector uygulamalarını gerçek enforcement noktaları açısından incele.
- Tenant ve aktör doğrulaması, şema/allowlist, idempotency, replay, imza bütünlüğü, zaman damgası ve retry davranışlarını test et.
- İmza kontrolünün yalnızca imza alanının varlığına bakmadığını; payload, anahtar, algoritma ve bağlamı doğruladığını kanıtla.
- Hata mesajlarının gizli bilgi veya tenant verisi sızdırmadığını kontrol et.

### F. Cloudflare ve bağlantı sınırı
- Mevcut entegrasyonun simülasyon mu gerçek bağlantı mı olduğunu açıkça tespit et.
- Cloudflare Access/Tunnel'ın taşıma/erişim katmanı olduğu; MAI-01'in politika karar otoritesi olarak kaldığı sınırın korunmasını doğrula.
- Güvenilmeyen ağ, sahte header, doğrudan origin erişimi ve kimlik başlığı taklidi senaryolarını incele.
- Gerçek bağlantı yoksa bunu başarılı entegrasyon gibi raporlama.

### G. Gizli bilgiler, girdi ve tedarik zinciri
- Secret/token/credential taramasını yalnızca kaynak kodla sınırlama; örnek env dosyaları, build çıktıları, loglar, test fixture'ları ve Git geçmişi risklerini de değerlendir.
- XSS, injection, prompt injection, SSRF, path traversal, açık yönlendirme, bağımlılık zafiyetleri ve tehlikeli dosya işlemlerini ilgili yüzeylerde incele.
- Dış kaynaklardan gelen talimatların sistem/politika/yetki sınırlarını değiştiremediğini doğrula.

### H. Denetim izi ve gözlemlenebilirlik
- Kritik karar ve işlemlerin kim, tenant, eylem, kaynak, sonuç, PDP karar referansı ve zaman bilgisiyle kaydedildiğini doğrula.
- Logların sonradan değiştirilebilirliği, hassas veri içermesi ve tenantlar arası erişimi açısından riskleri raporla.
- Başarısız/engellenen yetkisiz denemelerin izlenebilirliğini kontrol et.

## 4. Uygulama yöntemi

1. Önce mimari akışı ve güven sınırlarını kod üzerinden çıkar; varsayım ile kanıtı ayır.
2. İlgili endpoint, middleware, servis, veri erişim katmanı, UI ve test dosyalarını incele.
3. Her kontrol için dosya yolu, ilgili satır/fonksiyon, test komutu ve gözlenen sonucu kaydet.
4. Güvenli test ortamında pozitif ve negatif testler çalıştır. Tenantlar arası erişim ve istemci manipülasyonu için sentetik iki tenant kullan.
5. Otomatik testleri çalıştır; ancak testlerin güvenlik iddiasını gerçekten kanıtlayıp kanıtlamadığını değerlendir.
6. Dış servis veya üretim yapılandırması yoksa ilgili kontrolü **doğrulanamadı** olarak işaretle; başarılı varsayma.
7. Denetim sonunda kod değiştirmeden raporu tamamla.

## 5. Bulguların sınıflandırılması

Her bulgu için:
- ID ve başlık
- Seviye: **Kritik / Yüksek / Orta / Düşük / Bilgi**
- Etkilenen bileşen ve dosya/satır
- Güvenlik etkisi ve olası kötüye kullanım
- Yeniden üretim adımları ve kanıt
- Mevcut kontrolün neden yetersiz olduğu
- Önerilen düzeltme (bu görevde uygulama yok)
- Üretime çıkışa etkisi: **Bloklayıcı / Bloklayıcı değil**

Ayrıca her denetim alanına şu durumlardan birini ver: **Doğrulandı / Başarısız / Doğrulanamadı / Kapsam dışı**. Kanıt yoksa “Doğrulandı” deme.

## 6. Teslimatlar

Aşağıdaki dosyaları oluştur:
- `docs/tasks/mai01-guvenlik-yetkilendirme-denetim-raporu.md` — yönetici özeti, mimari/güven sınırları, denetim matrisi, bulgular, test kanıtları ve üretime çıkış kararı.
- `docs/tasks/mai01-guvenlik-yetkilendirme-duzeltme-plani.md` — bulguları önem ve bağımlılık sırasına göre gruplandıran, her biri ayrı uygulanabilir görev olacak düzeltme planı.

Raporun sonunda şu sorulara açık cevap ver:
1. Gerçek kimlik doğrulama ve oturum güvenliği doğrulandı mı?
2. Tenant izolasyonu sunucu tarafında kanıtlandı mı?
3. PDP tüm hassas işlemlerde zorunlu mu?
4. Danışman durdurması ve insan onayı aşılamaz mı?
5. API/imza/olay güvenliği kanıtlandı mı?
6. Canlı MAI-01 ve Cloudflare bağlantısı gerçekten mevcut ve doğrulanmış mı?
7. Sistem hangi koşullarda üretime çıkabilir; hangi bulgular çıkışı bloke ediyor?

## 7. Kabul kriterleri

- Her iddia somut kod/test/konfigürasyon kanıtına dayanır.
- Tenantlar arası erişim ve istemci tarafı yetki manipülasyonu negatif testlerle ele alınır.
- PDP fail-closed davranışı ve kritik işlem onayları gerçek enforcement katmanında incelenir.
- Simülasyon ile canlı entegrasyon birbirinden açıkça ayrılır.
- Bilinmeyen veya erişilemeyen kontroller “doğrulanamadı” olarak kalır.
- Rapor ve düzeltme planı aynı branch üzerinde commit edilip push edilir.
- Bu görev kapsamında uygulama kodu, `main`, PR merge veya üretim ortamı değiştirilmez.

**Öncelik ilkesi:** Önce gerçek kimlik doğrulama, tenant izolasyonu, sunucu tarafı PDP enforcement ve insan onayı. Görsel düzenleme, kozmetik iyileştirme ve tali refactor bu görevin kapsamı dışındadır.
