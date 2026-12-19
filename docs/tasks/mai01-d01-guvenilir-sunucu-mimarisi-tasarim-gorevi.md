# MAI-01 D-01 — Güvenilir Sunucu Katmanı ve Kalıcı Veri Mimarisi Tasarım Görevi

## 1. Amaç

Güvenlik denetimindeki GÜV-01–GÜV-04 üretim engellerinin temel nedeni olan istemci tarafı güven sınırını ortadan kaldırmak için, Mobi AI Business Center'a eklenecek güvenilir sunucu katmanının mimarisini tasarla.

Bu görev yalnızca **tasarım ve uygulama planı** üretir. Kod, altyapı, veritabanı, kimlik doğrulama, Cloudflare, MAI-01/PDP veya müşteri ortamlarında değişiklik yapılmayacaktır.

## 2. Bağlayıcı mimari ilkeler

1. Business Center merkezi kontrol ve izleme düzlemidir; müşteri ajanlarının çalıştırma ortamı değildir.
2. Her müşterinin Hermes kurulumu, MAI-01/PDP'si, veritabanı, dosyaları, belleği, MCP bağlantıları, tokenları ve yedekleri kendi VPS/yerel ortamında uçtan uca izole kalır.
3. Business Center'a yalnızca izin verilen görev durumu, sağlık, kullanım ve denetim metaverileri aktarılır. Müşteri dosyaları, e-posta içerikleri, CRM/ERP kayıtları veya özel iş verileri merkezi panele taşınmaz.
4. Tenant ve actor kimliği tarayıcıdan, formdan, URL'den veya istemci başlıklarından güvenilir kabul edilemez. Güvenilir sunucu bunları doğrulanmış oturum/kimlik bağlamından türetmelidir.
5. Tarayıcı arayüzü güvenlik sınırı değildir. Yetki, tenant erişimi, onay ve politika kontrolleri sunucu tarafında uygulanır.
6. MAI-01/PDP tek politika karar otoritesidir. Cloudflare kimlik/erişim ve ağ koruması sağlayabilir; politika kararı veremez.
7. Teknik olarak mümkün olması yetkili olduğu anlamına gelmez. Doğrulanamayan kimlik, politika, imza veya onayda hassas işlem reddedilir (fail-closed).
8. Yönetici/Danışman rol sınırları ve Danışman durdurma yetkisi korunur. Yönetici tek başına Danışman durdurmasını kaldıramaz.
9. Müşteri izolasyonu yalnızca UI filtresi veya uygulama kodundaki tenant parametresi ile sağlanmış sayılamaz; veri katmanında ve her sunucu işleminde zorunlu olmalıdır.

## 3. Tasarlanacak kapsam

### A. Güven sınırı ve bileşen mimarisi
- Tarayıcı → Business Center API → kimlik/oturum katmanı → yetkilendirme/PDP entegrasyonu → kalıcı veri katmanı akışını tanımla.
- Hangi bileşenlerin merkezi Mobi AI altyapısında, hangilerinin müşteri VPS/yerel ortamında bulunacağını açıkça ayır.
- API gateway, backend runtime ve veri katmanı seçeneklerini değerlendir; tek bir öneri seç ve gerekçelendir.
- Cloudflare Tunnel/Access/WAF'ın sınırlarını ve MAI-01 ile ilişkisini göster.
- Güven sınırlarını, tehdit aktörlerini ve kritik veri akışlarını içeren Mermaid mimari diyagramı ekle.

### B. Tenant ve kimlik bağlamı
- Tenant kimliğinin doğrulanmış oturumdan nasıl türetileceğini tanımla.
- Actor/rol bilgisinin istemciden alınmaması ve sunucuda doğrulanması yöntemini belirt.
- Tenant üyeliği, rol kapsamı, tenant değişimi ve oturum iptali senaryolarını tanımla.
- Her sorgu ve mutasyon için tenant kapsamının nasıl zorunlu kılınacağını belirt.
- IDOR, tenant parametresi manipülasyonu ve yatay/dikey yetki yükseltme risklerini ele al.

### C. Kalıcı veri ve izolasyon
En az şu kayıtların kalıcı saklama modelini tasarla:
- tenants ve tenant memberships
- users / authenticated actors
- sessions / revocation
- tasks ve task status metadata
- approval requests / votes / approval references
- Advisor stop state ve stop/release audit records
- PDP decision metadata (karar içeriği ve doğrulama kanıtı)
- events / idempotency records
- append-only audit records

Her tablo/varlık için tenant anahtarı, sahiplik, saklama süresi, erişim politikası ve hassasiyet seviyesini belirt. Tenant izolasyonu için DB row-level security veya eşdeğer zorunlu sunucu mekanizmasını değerlendir. Merkezi katmanda müşteri özel içeriğinin saklanmamasını açıkça doğrula.

### D. API ve işlem sözleşmeleri
- Güvenli API uç noktaları ve örnek request/response sözleşmeleri öner.
- Her mutasyonda actor, tenant, resource, action ve PDP karar ilişkisinin nasıl kurulacağını tanımla.
- Replay/idempotency, transaction sınırları, yarış koşulları ve optimistic/pessimistic locking gereksinimlerini belirt.
- Yetkisiz veya hatalı taleplerde güvenli hata davranışını tanımla; bilgi sızdıran hata mesajlarından kaçın.

### E. Güvenlik ve işletim
- Secret yönetimi, anahtar rotasyonu, şifreleme, yedekleme ve kurtarma yaklaşımını tanımla.
- Audit log bütünlüğü ve değiştirilemezlik yaklaşımını öner.
- Rate limiting, abuse protection, CORS/CSRF, cookie/session güvenliği, güvenlik başlıkları ve gözlemlenebilirlik gereksinimlerini kapsa.
- Merkezi sistemin ele geçirilmesi halinde müşteri VPS'lerine yatay geçişi önleyen sınırları açıkla.
- Yönetici ve Danışman rollerinin hiçbir teknik kolaylık gerekçesiyle birleştirilmediğini doğrula.

## 4. Mevcut bulgularla izlenebilirlik

Tasarımda aşağıdaki bulguların hangi mimari kontrollerle kapatılacağını göster:

- GÜV-01: İmzalanmamış/sahte PDP ALLOW kararının kabul edilmesi.
- GÜV-02: Gerçek kimlik doğrulama ve güvenilir oturum/tenant/actor bağlamının bulunmaması.
- GÜV-03: Sahte actor kimlikleriyle onay atlatma ve tek oyla onay.
- GÜV-04: Danışman durdurmasının istemci durumunda olması ve tek rol tarafından kaldırılabilmesi.
- GÜV-05–GÜV-07: Event bütünlüğü, replay/idempotency ve audit trail eksiklikleri.
- GÜV-08: Gerçek Cloudflare/MAI-01 bağlantılarının henüz bulunmaması.

Bu görevde GÜV-01–GÜV-08'in kapatıldığı iddia edilmeyecek; yalnızca tasarımın bunları nasıl ele alacağı gösterilecek.

## 5. Teslim dosyaları

1. docs/architecture/mai01-trusted-server-and-data-architecture.md
   - Mimari karar, alternatifler, Mermaid diyagramı, veri modeli, API sözleşmeleri, güvenlik kontrolleri, operasyon modeli.
2. docs/tasks/mai01-d01-implementation-breakdown.md
   - Uygulamayı küçük, sıralı ve bağımsız görevlere böl.
   - Her görev için kapsam, ön koşul, kabul kriteri, negatif testler, risk ve geri dönüş planı ver.
   - D-02 (gerçek kimlik/oturum), D-03 (PDP karar bütünlüğü), D-04 (onaylar), D-05 (Danışman stop), D-06 (event/replay), D-07 (audit) bağımlılıklarını göster.
3. docs/tasks/mai01-d01-design-review-checklist.md
   - Güvenlik, tenant izolasyonu, MAI-01 yetki sınırları, veri minimizasyonu ve üretim hazırlığı için kontrol listesi.

## 6. Kabul kriterleri

- Mimari, mevcut SPA demo varsayımlarını üretim güvenliği olarak kabul etmiyor.
- Tenant/actor kimliği istemci beyanından türetilmiyor.
- Her veri erişiminde tenant izolasyonu hem API hem veri katmanında zorunlu.
- Müşteri özel verisinin merkezi Business Center'a taşınmadığı açıkça gösteriliyor.
- PDP kararının doğruluğu ve bütünlüğü tarayıcıya bırakılmıyor.
- Yönetici/Danışman ayrımı ve Danışman stop yetkisi korunuyor.
- Kalıcı veri, replay/idempotency ve audit tasarımı birlikte ele alınıyor.
- GÜV bulguları ile tasarım kontrolleri arasında izlenebilirlik matrisi var.
- Tasarım kararları gerekçeli; varsayımlar ve açık sorular ayrı listelenmiş.
- Uygulama adımları test edilebilir ve geri alınabilir şekilde bölünmüş.

## 7. Kesin yasaklar

- Uygulama kodu, migration, deployment veya altyapı değişikliği yapma.
- Gerçek müşteri verisi, hesap, kimlik bilgisi, token veya üretim servisine bağlanma.
- Cloudflare, VPS, veritabanı veya MAI-01 üzerinde değişiklik yapma.
- main branch'ine push, PR açma/merge etme veya mevcut PR'ları değiştirme.
- Güvenlik testlerini gevşetme veya PASS göstermek için test mantığını değiştirme.
- Müşteri verisini merkezi Business Center'a taşıyan bir tasarım önerme.
- GÜV bulgularını yalnızca UI kontrolüyle kapatılmış sayma.

## 8. Çalışma ve raporlama

- Önce mevcut mimari belgeleri ve güvenlik denetim raporunu oku; çelişki varsa belirt.
- Bu görev için yalnızca bu branch üzerinde dokümantasyon üret.
- Her teslim dosyasını ve karar gerekçesini raporla.
- Tasarımın çözemediği konuları açıkça işaretle; varsayım uydurma.
- Sonuçta DESIGN_READY_FOR_REVIEW veya BLOCKED durumunu ver.
- Bu görev tamamlandığında uygulama başlatma. D-01 tasarımı insan incelemesine sunulmalıdır.
