# MAI-01 D-01 Tasarım Revizyon Görevi

## Görev kimliği
- Görev: D-01-R1 — Güvenilir Sunucu ve Veri Mimarisi Tasarım Revizyonu
- Kaynak dal: `feature/mai01-d01-trusted-server-design`
- Çalışma dalı: `feature/mai01-d01-design-revision`
- Önceki tasarım commit'i: `fa081f7`
- Durum: REVISION_REQUIRED
- Amaç: D-01 tasarımını bağımsız yeniden incelemeye hazır hale getirmek.
- Bu görev yalnızca dokümantasyon/tasarım revizyonudur.

## 1. Kesin kapsam sınırları

YALNIZCA aşağıdaki tasarım dosyalarını ve bunların tutarlılık için zorunlu referanslarını güncelle:
1. `docs/architecture/mai01-trusted-server-and-data-architecture.md`
2. `docs/tasks/mai01-d01-implementation-breakdown.md`
3. `docs/tasks/mai01-d01-design-review-checklist.md`

Gerekirse yalnızca bu tasarımın çeliştiği mevcut mimari referanslarda açıklayıcı, tasarım düzeyinde düzeltme önerisi ekle; onaylanmamış `PROPOSAL` belgelerini onaylanmış karar gibi gösterme.

KESİNLİKLE YAPMA:
- Uygulama kodu, migration, SQL çalıştırma, servis, API veya altyapı oluşturma/değiştirme.
- VPS, Cloudflare, Vault, veritabanı veya canlı müşteri sistemlerine bağlanma.
- Gerçek kimlik bilgisi, müşteri verisi veya sır kullanma.
- Testleri canlı sistemde çalıştırma.
- `main` dalına push, PR açma/birleştirme, merge veya release.
- Tasarım revizyonunu uygulama izni olarak yorumlama.

## 2. Zorunlu düzeltmeler — bloklayıcılar

### R1 — PostgreSQL tenant izolasyonu / RLS
Mevcut `current_setting('app.current_tenant')` yaklaşımının uygulama DB rolü tarafından değiştirilebilir olmasının tenant kaçışı riski doğurduğunu açıkça ele al.
Tasarım şu kontrolleri net ve test edilebilir biçimde tanımlamalı:
- Runtime DB rolü tablo sahibi olmayacak ve `BYPASSRLS` yetkisi bulunmayacak.
- İlgili tüm tenant tablolarında RLS etkin ve `FORCE ROW LEVEL SECURITY` uygulanmış olacak.
- Migration/owner rolü ile runtime rolü ayrılacak; runtime rolü DDL, policy değiştirme veya sahiplik devralma yapamayacak.
- Tenant bağlamının güvenilir biçimde kurulması ve sorgu boyunca değiştirilememesi için somut mekanizma seçilecek. Uygulama tarafından değiştirilebilen custom GUC tek başına güven sınırı kabul edilmeyecek.
- Connection pool, transaction scope, background job, admin/support erişimi ve hata durumlarında tenant bağlamı sızıntısı ele alınacak.
- Tenant A oturumundan Tenant B verisine erişim, tenant bağlamını değiştirme, connection reuse ve privileged role bypass negatif testleri tanımlanacak.
- Fail-closed: tenant bağlamı yok/bozuksa sorgu reddedilecek.

Bir mekanizma henüz seçilemiyorsa seçenekleri, tehdit modelini ve açık kararı belirt; güvensiz yaklaşımı kesin çözüm gibi sunma.

### R2 — PDP imzasının tam işlem bağlamına bağlanması
PDP kararı yalnızca request_id/agent_id/policy_version gibi kısmi alanlara bağlanamaz.
İmzalı karar sözleşmesi en az şu alanları kapsamalı:
- issuer, audience, key id ve izin verilen algoritma
- request_id, tenant_id
- actor_id ve actor_type
- agent_id ve agent manifest/kimlik sürümü
- action ve resource (kanonikleştirilmiş)
- kararın değerlendirdiği payload/body hash veya eşdeğer değişmez işlem özeti
- policy_version
- decision
- issued/decided_at, expires_at
- jti/nonce veya eşdeğer tekillik/replay koruması

İmza doğrulama; algoritma sabitleme, anahtar rotasyonu, issuer/audience kontrolü, alan eşitliği, süre toleransı, iptal/rotasyon ve replay/idempotency davranışını kapsamalı. İmzalı karardaki işlem bağlamı gelen gerçek istekle birebir eşleşmiyorsa RED/deny ve fail-closed uygulanmalı. Örnek JSON/JWS ve negatif test matrisi ekle.

### R3 — Danışman durdurmasının kaldırılması
`owner` rolü tek başına önceden yetkilendirilmiş insan anlamına gelmez.
- Danışman stop kaldırma işlemi yalnızca açıkça tanımlanmış, önceden yetkilendirilmiş insan otorite kaydına dayanmalı.
- Bu kayıt; insanın doğrulanmış kimliği, yetki kapsamı, tenant, izin verilen işlem, geçerlilik, iptal durumu ve gerekli MFA/yeniden doğrulama koşullarını bağlamalı.
- Yönetici/ajan/servis hesabı, owner etiketi veya tek başına uygulama yöneticisi stop kaldıramaz.
- İnsan onayı belirli stop olayı ve gerekçeye bağlanmalı; kapsamı genişletilemez, tekrar kullanılamaz ve süresi sınırlı olmalı.
- Danışman'ın bağımsız stop yetkisi korunmalı; Yönetici tek başına override edememeli.
- Kararsızlık, kimlik/yetki kaydı bulunmaması veya doğrulama hatasında stop devam etmeli.
- Önceden tanımlı acil kayıp önleme istisnası varsa yalnızca daha önce onaylanmış dar kapsamı ve denetim izi tarif edilmeli; yeni istisna icat edilmemeli.

### R4 — Merkezi kontrol düzlemi ve müşteri veri sınırı
Önceki MAI-01 mimari kararıyla tutarlılığı sağla:
- Business Center merkezi kontrol/izleme düzlemidir; müşteri ajanlarını çalıştırmaz.
- Merkezi tarafa yalnızca açıkça izin verilen asgari metadata/telemetri ve kontrol durumu aktarılır.
- Müşteri kullanıcı kimlikleri, üyelikler, oturumlar, parolalar, müşteri dosyaları, e-posta/CRM/ERP içerikleri, şirket hafızası ve özel prompt/çıktılar müşteri altyapısında kalır.
- Tenant API ile merkezi kontrol API'sinin sorumluluklarını, güven sınırlarını ve veri sözleşmelerini ayrı ayrı göster.
- Merkezi `users` veya `tenant_memberships` tabloları müşteri kullanıcılarını/üyeliklerini temsil ediyorsa kaldır veya yalnızca müşteri verisi taşımayan, açıkça sınırlandırılmış platform operatörü kimlikleriyle yeniden tanımla.
- Merkezi telemetri alanlarını allowlist olarak tanımla; serbest metin, dosya içeriği, kişisel veri ve ticari sırların varsayılan aktarımı yasak olsun.
- Bulut modeline veri aktarımı, müşteri açık politikası/izni olmadan kapalı kalsın.
- Mimari şema ve veri akışları bu ayrımı görünür kılmalı.

### R5 — Güvenli rollback / fail-closed
Mevcut plandaki güvenlik middleware'ini atlama, Danışman stop'u devre dışı bırakma, mock PDP'ye dönme, testleri atlama, geliştirme Vault'u kullanma, volume silme veya `DROP SCHEMA CASCADE` gibi adımları kaldır.
- Rollback veri koruyucu ve geri alınabilir olmalı.
- Güvenlik kapıları, PDP doğrulaması, RLS ve Danışman stop hiçbir koşulda bypass edilmemeli.
- Güvenli sürüme dönülemiyorsa sistem kapalı/işlem reddeden güvenli moda geçmeli.
- Şema değişiklikleri için expand/contract, yedek doğrulama, restore provası, geriye uyumluluk ve migration geri alma sınırları tarif edilmeli.
- Üretim verisi veya volume silme hiçbir otomatik rollback adımında yer almamalı.
- Mock yalnızca izole test ortamında kullanılabilir; üretim yapılandırmasına geçişi imkânsız kılan guard tanımlanmalı.

## 3. Ek zorunlu teknik düzeltmeler

### E1 — Ajan olay kimliği ve anahtar kaydı
Tarayıcı JWT'si bulunmayan ajan kaynaklı olaylarda tenant/agent kimliğinin nereden geldiğini tanımla:
- tenant-agent-key registry veya eşdeğer kayıt modeli
- anahtarın tenant, agent, izinli event türleri ve geçerlilik süresine bağlanması
- anahtar rotasyonu/iptali ve en az ayrıcalık
- imzalı olayın tenant/agent eşleşmesi ve replay koruması
- bilinmeyen/iptal edilmiş anahtarda fail-closed

### E2 — Idempotency
- Anahtar tenant kapsamında benzersiz olmalı.
- Idempotency kaydı request/body hash ile bağlanmalı.
- Aynı anahtar + aynı hash güvenli tekrar sonucu vermeli; aynı anahtar + farklı hash reddedilmeli.
- Eşzamanlı isteklerde atomik unique constraint/transaction davranışı açıklanmalı.
- Kayıtlar kalıcı olmalı; süreç belleği tek güvence olamaz.
- Saklama süresi ve temizleme politikası güvenlik açısından tanımlanmalı.

### E3 — Onay akışı
- İki oy iki farklı, doğrulanmış insan kimliğinden gelmeli; servis/ajan/aynı insanın ikinci hesabı kabul edilmemeli.
- Oy verenlerin aynı işlemi ve aynı değişmez işlem özetini onayladığı kanıtlanmalı.
- İki oy tamamlandığında uygulama doğrudan approved durumuna geçmemeli; PDP nihai kararı vermeli.
- Oy toplama, PDP kararı ve durum geçişi yarış koşullarına dayanıklı/atomik olmalı.
- Üyelik/yetki değişiminde bekleyen oylar ve token/session geçersizleştirme davranışı tanımlanmalı.

### E4 — Audit bütünlüğü
- Tenant başına sıralı append/head güncellemesinde eşzamanlı yazma kilidi veya eşdeğer seri hale getirme tanımla.
- Hash chain'in tek başına WORM/immutability olmadığını belirt.
- Uygulama runtime rolünün geçmiş kayıtları değiştirme/silme yetkisi olmamalı.
- Harici imzalı checkpoint/export veya eşdeğer bağımsız bütünlük kanıtı tanımla.
- Anahtar sahipliği, rotasyon, tenant ayrımı ve merkezi sistem ele geçirilmesi senaryosunu ele al.
- Reddedilen işlemler ve güvenlik hataları da audit kapsamına alınmalı.

### E5 — Oturum ve yetki iptali
Rol/üyelik/insan yetkisi değiştiğinde aktif oturum ve tokenların nasıl geçersizleştirileceğini; kısa ömür, refresh rotation, revocation/version check ve MFA koşullarını tanımla. Gecikmeli iptalin doğuracağı riskleri belirt.

### E6 — Tasarım statüsü ve açık kararlar
- `PROPOSAL` statüsündeki belgeleri onaylanmış mimari kararı gibi kullanma.
- Her varsayımı, açık kararı, sahibi/karar vereni ve uygulama öncesi gerekli onayı ayrı göster.
- MFA, destek erişimi, bulut modeline veri aktarımı, merkezi platform operatör erişimi ve anahtar sahipliği gibi açık kararları karar verilmiş gibi kapatma.
- Açık kararlar nedeniyle tasarımın hangi bölümlerinin koşullu kaldığını belirt.

## 4. Dosyalar arası tutarlılık

Üç D-01 belgesinin tümü aynı mimari sözleşmeyi kullanmalı:
- Mimari doküman: nihai tasarım önerisi, güven sınırları, veri akışı, tehdit modeli, sözleşmeler, hata/rollback davranışı.
- Implementation breakdown: yalnızca gelecekteki, ayrıca onaylanacak uygulama iş paketleri; her iş paketi bağımlılık, kabul ölçütü, negatif test ve rollback içermeli.
- Review checklist: her R1–R5 ve E1–E6 için doğrulanabilir kontrol, kanıt türü ve PASS/FAIL kriteri.
- Her bloklayıcı bulguya benzersiz ID ve üç dosyada izlenebilir referans ver.
- Çelişki veya belirsizlik varsa sessizce varsayma; açık karar olarak işaretle.

## 5. Kabul ölçütleri

Görev ancak aşağıdakilerin tamamı sağlanırsa tamamlanmış sayılır:
1. R1–R5 maddelerinin her biri mimari, iş paketi ve checklist içinde ele alınmış.
2. E1–E6 maddelerinin her biri aynı üç belgede tutarlı biçimde ele alınmış.
3. RLS, PDP, stop kaldırma, tenant veri sınırı ve rollback için en az birer negatif senaryo ve beklenen fail-closed sonuç yazılmış.
4. Idempotency, approval concurrency ve audit append concurrency için yarış koşulları açıklanmış.
5. Merkezi ve müşteri tarafı veri envanteri/akış diyagramı güncellenmiş.
6. Tüm açık kararlar listelenmiş; onaylanmamış konuların varsayımla kapatılmadığı gösterilmiş.
7. Eski tehlikeli rollback talimatlarının hiçbir kopyası aktif planda kalmamış.
8. Üç belge arasında terim, rol, alan adı ve güven sınırı tutarlılığı kontrol edilmiş.
9. Dokümanlar için link/path ve değişiklik özeti içeren revizyon raporu hazırlanmış.
10. Kod/SQL/migration/altyapı değişikliği yapılmadığı açıkça doğrulanmış.

## 6. Teslim ve Git kuralları

- Yalnızca `feature/mai01-d01-design-revision` dalında çalış.
- Önceki tasarım dosyalarını bu dalda revize et; gerekirse revizyon raporu ekle: `docs/tasks/mai01-d01-design-revision-report.md`.
- Değişiklikleri tek veya mantıklı sayıda commit ile bu dalda kaydet.
- Çalışma ağacını temiz bırak.
- `main`, başka dallar, PR, merge, release veya canlı ortam işlemi yapma.
- Commit sonunda değişen dosyaları, commit SHA'yı, test/inceleme kanıtlarını, açık kararları ve kapsam dışı bırakılan uygulama işlemlerini raporla.
- Durum etiketi: `REVISION_READY_FOR_INDEPENDENT_REVIEW`; bu etiket uygulama onayı değildir.

## 7. Son talimat
Bu görevde hedef tasarımı güzelleştirmek değil, güven sınırlarını teknik olarak kanıtlanabilir ve yanlış yapılandırmada güvenli biçimde kapanır hale getirmektir. Her kontrol için yalnızca “güvenlidir” demek yeterli değildir; hangi aktörün, hangi yetkiyle, hangi kanıtı ürettiği ve ihlalde sistemin ne yaptığı açıkça yazılmalıdır.
