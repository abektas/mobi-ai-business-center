# MAI-01 D-01-R4 — Nihai Temel Mimari Sözleşmeleri ve Belge Tutarlılığı Görevi

**Depo:** `abektas/mobi-ai-business-center`  
**Başlangıç dalı:** `feature/mai01-d01-r3-consistency-baseline`  
**Çalışma dalı:** `feature/mai01-d01-r4-final-contracts`  
**Görev türü:** Yalnızca mimari tasarım ve dokümantasyon düzeltmesi  
**Öncelik:** P0 — D-01 bağımsız tasarım onayının ön koşulu  
**Durum:** READY_FOR_EXECUTION — NOT APPROVED  
**Yetki sınırı:** Bu görev D-01 tasarım onayı veya D-02 uygulama izni değildir.

---

## 1. Amaç

D-01-R3 tesliminin bağımsız incelemesinde kalan çelişkileri gidermek ve MAI-01 güvenilir sunucu mimarisinin altı temel güvenlik sözleşmesini bütün ilgili belgelerde tek, açık ve test edilebilir bir tanıma bağlamak.

Bu görev yalnızca önceki rapordaki cümleleri düzeltmek değildir. Mimari karar, veri akışı, yetki sınırı, uygulama planı, rollback ve test beklentileri birbiriyle uyumlu olmalıdır. Bir belgeyi düzeltirken başka belgede aynı eski veya çelişkili talimat bırakılmamalıdır.

**Önemli:** `REVISION_COMPLETE` etiketi bağımsız inceleme onayı anlamına gelmez. Görev sonunda mimari durum `READY_FOR_INDEPENDENT_REVIEW` olabilir; checklist `NOT REVIEWED` kalmalıdır.

## 2. Kesin çalışma sınırları

### İzin verilenler
- İlgili mimari ve görev belgelerini okumak, karşılaştırmak ve düzenlemek.
- Güvenlik sözleşmelerini açık metin, tablo, akış ve örneklerle netleştirmek.
- Belge içindeki örnek SQL/pseudocode'u yalnızca tasarım açıklaması amacıyla düzeltmek.
- Tutarlılık taraması, arama kanıtı, doküman diff'i ve negatif tasarım senaryoları hazırlamak.
- Bağımsız inceleme checklist'ini güncellemek; tüm maddeleri `NOT REVIEWED` bırakmak.

### Kesinlikle yasak
- Uygulama kodu, test kodu, SQL migration dosyası, schema veya çalışan sistem değişikliği.
- VPS, Docker, Cloudflare, Vault, PostgreSQL veya herhangi bir altyapı/ortam değişikliği.
- Canlı müşteri verisi, kimlik bilgisi, token, secret veya gerçek anahtar kullanımı.
- Gerçek bağlantı, deployment, release, üretim testi veya veri taşıma.
- `main` push, PR açma, merge, branch silme veya başka dala taşıma.
- D-02 veya sonraki uygulama görevlerini başlatma.
- Açık kararları varsayımla kapatma veya onaylanmamış PROPOSAL belgelerini bağlayıcı kabul etme.

Yalnızca `feature/mai01-d01-r4-final-contracts` dalında çalış. Başka dalda değişiklik yapma.

## 3. Bağlayıcı tasarım sözleşmeleri

Aşağıdaki sözleşmeler bu görev için hedef tasarım tanımlarıdır. Bunlar mevcut sistemde uygulanmış oldukları anlamına gelmez.

### R4-1 — Tenant izolasyonu ve iletişim sınırı

Tek müşteri için tek, ayrı PostgreSQL instance/veritabanı ve tenant'a özel DB kimlik bilgisi temel izolasyon modelidir.

Zorunlu hükümler:
1. Tenant veritabanında başka müşterinin verisi bulunmaz. Tenant başına ayrı bağlantı havuzu, credential, TLS kimliği ve secret referansı kullanılır.
2. Tenant DB'si kendi müşteri ortamında kalır. Merkezi Business Center kontrol düzlemi tenant PostgreSQL'e **doğrudan bağlanmaz**, SQL çalıştırmaz ve tenant DB credential'ı edinmez.
3. Merkezi kontrol düzlemi yalnızca açıkça izin verilen sınırlı metadata/telemetriyi ve komut durumlarını kullanır. Müşteri dosyaları, e-posta içeriği, CRM/ERP kayıtları, görev içeriği, prompt/çıktılar ve ticari sırlar merkezî sisteme taşınmaz.
4. Merkezî kontrol ile tenant-local servis arasındaki komut/yanıt kanalı tenant ortamından dışarı başlatılan, kimliği doğrulanmış, tenant'a bağlanmış, kapsamı sınırlı ve denetlenebilir bir kanal olarak tasarlanır. Örn. outbound mTLS/WebSocket veya eşdeğer güvenli kanal; ürün kararı gerektiren ayrıntılar açık karar olarak işaretlenir.
5. Kontrol düzlemi tenant DB'sine bağlanacakmış gibi yazılmış eski tüm akışlar, tablo alanları, acceptance criteria ve testler düzeltilir. `db_connection_string_ref`, merkezi Vault'ta tenant DB credential tutma veya merkezi DB'den tenant DB'ye doğrudan erişim tasarımı kaldırılır. Gerekli tenant-local secret referansı tenant ortamında tanımlanır.
6. `RLS`, `SET LOCAL app.current_tenant` veya `current_setting('app.current_tenant')` bu izolasyonun kimlik/güven sınırı olarak kullanılmaz. Dokümanda yalnızca “kullanılmıyor; tenant-per-DB modelinde gerekmiyor” açıklaması kalabilir.
7. Tenant-local background job, backup/restore, destek erişimi ve bağlantı havuzu kuralları bu sınırla uyumlu olmalıdır. Destek erişimi müşteri onayı, MFA, süre/kapsam sınırı ve audit gerektirir.
8. Kontrol düzlemi operatör kimlikleri ile tenant içi kullanıcı/üyelik/oturum kimlikleri ayrıştırılır. Merkezi sistemde tenant kullanıcı parolaları, oturumları veya tam üyelik dizini tutulmaz.

**Zorunlu negatif tasarım senaryoları:** merkezi servisten tenant DB'ye doğrudan bağlantı denemesi reddedilir; tenant A kanal kimliğiyle tenant B komutu reddedilir; tenant DB credential'ı merkezî kontrol düzleminde bulunmaz; tenant-local servis bağlantı/kimlik doğrulama kaybında fail-closed davranır.

### R4-2 — PDP istek ve karar imzası sözleşmesi

PDP karar imzası EdDSA/Ed25519 ile doğrulanır. PDP karar doğrulama algoritması sabitlenir; `none`, HS256, RS256, ES256 veya başka algoritma kabul edilmez.

İstek imzası ve PDP karar imzası iki ayrı yön/anahtar/sözleşme olarak açıkça ayrılmalıdır. İstek imzalama algoritması için henüz karara bağlanmamış bir seçim varsa açık karar olarak göster; PDP karar imzasıyla karıştırma. Dokümanların hiçbirinde aynı anahtar veya algoritma iki ayrı amaç için belirsiz biçimde tanımlanmasın.

PDP karar JWS sözleşmesi en az şu alanları imzalı payload içinde zorunlu taşımalıdır:
- `iss`, `aud`, `kid`, `jti`
- `request_id`, `tenant_id`
- `actor_id`, `actor_type`
- `agent_id`, `agent_manifest_hash`
- `action`, `resource`
- `payload_hash` (isteğin kanonik gövdesinin hash'i)
- `policy_version`
- `decision`, `reason_code`
- `decided_at`, `expires_at`

Kurallar:
1. Header'da sabit `alg: EdDSA`, zorunlu `kid` ve tanımlı `typ` bulunur.
2. Kanonik JSON yöntemi açıkça tanımlanır (alan sıralaması, Unicode, sayı/string gösterimi, null/eksik alan, UTF-8 ve hash algoritması). “canonical JSON” ifadesi tek başına yeterli değildir.
3. İstek ve yanıt arasında yukarıdaki bağlam alanlarının birebir eşitliği doğrulanır.
4. `payload_hash` zorunludur; opsiyonel doğrulama, boş değer veya atlanan karşılaştırma kabul edilmez.
5. `policy_version` zorunludur ve denetim kaydıyla ilişkilendirilir.
6. `iss`, `aud`, `kid`, imza, zaman penceresi, expiry, key revocation ve replay kontrolleri fail-closed çalışır.
7. JWS imza doğrulaması, request-body hash doğrulaması ve idempotency/replay kontrolü birbirinin yerine geçmez; ayrı ayrı tanımlanır.
8. Request-signature, PDP decision-signature ve agent event-signature anahtarları/amaçları/kimlikleri ayrıştırılır.
9. API key tablosu, örnek payload, key registry, test matrisi ve acceptance criteria aynı algoritma ve alan sözleşmesini kullanır.

### R4-3 — Danışman stop ve insan yetkisi

Danışman stop'u bağımsız güvenlik durdurma mekanizmasıdır. Yönetici, owner, platform operatörü, ajan veya servis hesabı tek başına stop kaldıramaz.

Stop kaldırma yalnızca:
1. Önceden kaydedilmiş, açık kapsamlı ve geçerlilik süresi bulunan `human_authority` kaydına sahip gerçek insan,
2. MFA/fresh authentication,
3. İşleme özel, tek kullanımlık, süresi sınırlı onay,
4. PDP'nin ilgili stop-release kuralından (R09) verdiği imzalı ALLOW,
5. Değiştirilemez denetim izi

birlikte sağlandığında mümkün olabilir.

Yetki kaydı belirsiz, süresi geçmiş, iptal edilmiş veya kapsam dışıysa stop devam eder. Break-glass yalnızca ayrı, önceden onaylanmış ve kapsamı/süresi sınırlı politika varsa kullanılabilir; açık kararlar çözülmeden varsayılan yetki oluşturulamaz.

Mimari, implementation breakdown, rol matrisi, checklist, rollback ve test örneklerindeki tüm owner-only veya tek taraflı override ifadelerini düzelt. Eski ifade yalnızca “yasak örnek” olarak geçiyorsa bu niteliği açıkça belirtilsin.

### R4-4 — Fail-closed ve veri koruyucu rollback

Rollback hiçbir koşulda güvenlik denetimini gevşetemez. Tüm belgelerde aşağıdakiler yasak olmalıdır:
- `DROP SCHEMA`, `DROP TABLE`, `TRUNCATE`, volume silme veya veri kaybına yol açan otomatik işlem,
- `docker-compose down -v`,
- auth/tenant sınırı/PDP doğrulaması/Danışman stop/onay/nonce/audit/append-lock mekanizmasını devre dışı bırakma,
- production'da mock PDP, simülasyon, dev Vault veya test kimliğiyle çalışma,
- test/coverage/security gate atlama,
- performans gerekçesiyle audit kilidini veya kayıt bütünlüğünü kaldırma,
- güvenli olmayan eski sürüme otomatik dönüş.

Rollback yalnızca doğrulanmış yedek, checksum/restore testi, geriye uyumlu expand/contract şema yaklaşımı ve onaylı sürüme güvenli dönüş ile yapılabilir. Güvenli sürüm/bağlantı/anahtar/karar doğrulanamıyorsa sistem DEGRADED_MODE'a geçer: mutasyonlar reddedilir, readiness 503 olur, audit/olay kaydı mümkün olan güvenli kanaldan korunur.

Dokümanda “yasak işlem” örnekleri kalabilir; ancak bunlar hiçbir zaman çalıştırılabilir rollback adımı, alternatif veya tavsiye gibi sunulmamalıdır. Migration DOWN davranışının veri silmeyeceği kanıtlanamıyorsa DOWN işlemi önerilmez; restore/ileri düzeltme prosedürü tasarlanır.

### R4-5 — Anahtar sahipliği ve saklama

1. Agent private key yalnızca ilgili tenant'ın izole agent runtime'ında güvenli secret store/HSM/Vault benzeri tenant-local saklama alanında bulunur.
2. Private key hiçbir veritabanı tablosunda, merkezi kontrol düzleminde, logda, audit export'ta, repo'da veya başka tenant'ın ortamında tutulmaz.
3. `agent_keys` registry yalnızca public key ve gerekli metadata'yı tutar. Şema, örnek, migration taslağı ve açıklamalarda `private_key` kolonu/alanı bulunmaz.
4. PDP karar imza anahtarı, API istek imza anahtarı, agent event anahtarı ve tenant audit export anahtarı ayrı amaç ve sahipliklerle tanımlanır.
5. Tenant audit export imza anahtarı tenant kontrolündedir ve merkezî kontrol düzlemi anahtarından bağımsız doğrulanabilir. Merkezî sistemin ele geçirilmesi tenant audit export imzası üretmeye veya tenant anahtarını okumaya yetmemelidir.
6. Anahtar rotasyonu, iptal, eski anahtar geçiş penceresi, kayıp/kompromize anahtar ve doğrulama davranışı tanımlanır. Kanıtlanmamış sabit rotasyon süreleri kesin karar gibi yazılmaz; açık karar olarak işaretlenir.

### R4-6 — Sıralı audit zinciri ve bağımsız doğrulama

Audit append algoritması aşağıdaki doğru sırayı açıkça kullanmalıdır:

1. Tenant'a ait `audit_head` satırı transaction içinde `SELECT ... FOR UPDATE` veya eşdeğer atomik kilitle alınır.
2. Yeni kayıt için `seq = previous_seq + 1` atanır.
3. Yeni kaydın `prev_hash = previous_head_hash` değeri belirlenir.
4. Sabit ve belgelenmiş kanonik event serialization üzerinden `event_hash = HASH(previous_hash || canonical_event_without_hash)` hesaplanır.
5. Audit event kaydı `seq`, `prev_hash`, `event_hash` ile eklenir.
6. Aynı transaction içinde `audit_head.seq = new_seq` ve **`audit_head.head_hash = event_hash`** güncellenir.
7. Transaction commit olur. Hata/rollback durumunda hem event hem head güncellemesi geri alınır.
8. Aynı tenant için eşzamanlı append işlemleri sıralı hale getirilir; farklı tenant'lar birbirini gereksiz yere kilitlemez.
9. Retry/idempotency, duplicate event ve commit sırası davranışı açıklanır. BIGSERIAL tahsis sırası tek başına commit sırası veya hash-chain sırası olarak kabul edilmez.
10. Hash chain'in DBA/superuser müdahalesine karşı tek başına WORM olmadığı açıkça yazılır.
11. Tenant kontrollü bağımsız Ed25519 anahtarıyla imzalı checkpoint/export üretilir; public key ile bağımsız doğrulama ve key rotation/revocation süreci tanımlanır.
12. Reddedilen yetkisiz işlemler ve güvenlik hataları da hassas içerik sızdırmadan audit edilir.

Eski `head_hash = NEW.prev_hash` veya eşdeğer hatalı algoritma hiçbir belgede geçmemelidir. `pg_advisory_xact_lock` kullanılacaksa anahtar çakışması, tenant bazlı kapsam ve head row lock alternatifi açıkça anlatılmalıdır. Tek başına sequence veya advisory lock yeterli kabul edilmez.

## 4. Güncellenecek belgeler

En az aşağıdaki dosyaları incele ve gerekiyorsa düzelt:

1. `docs/architecture/mai01-trusted-server-and-data-architecture.md`
2. `docs/tasks/mai01-d01-implementation-breakdown.md`
3. `docs/tasks/mai01-d01-design-review-checklist.md`
4. `docs/tasks/mai01-d01-r3-consistency-baseline-report.md`

Ayrıca depoda MAI-01 D-01 sözleşmelerini tanımlayan diğer ilgili dokümanları ara. Özellikle:
- `mai01-business-center-integration-architecture.md`
- tenant isolation / data boundary / threat model / platform architecture / ADR belgeleri
- eski R1/R2/R3 raporları ve görev dosyaları

Bu belgeler onaylanmamış `PROPOSAL` ise bağlayıcı mimari karara dönüştürme. Çelişkili eski içerik varsa ya güncel sözleşmeyle uyumlu hale getir ya da açıkça superseded/deprecated olarak işaretle; sessizce silerek kanıtı yok etme. Bu görev kapsamı dışındaki belgeyi değiştirmek gerekiyorsa gerekçesini raporla ve gereksiz kapsam genişletme yapma.

## 5. Zorunlu checklist düzeltmeleri

`docs/tasks/mai01-d01-design-review-checklist.md` commit diff'inde mutlaka değişmiş olmalıdır.

Checklist en az şu kontrolleri içermelidir:
- Tenant DB ile merkezi kontrol düzlemi arasında doğrudan DB bağlantısı bulunmaması.
- Tenant-local outbound güvenli kanalının tenant kimliği ve komut kapsamı doğrulaması.
- Tenant DB credential/secret'larının merkezî kontrol düzleminde bulunmaması.
- RLS/GUC/SET LOCAL'ın güven sınırı olarak kullanılmaması.
- PDP EdDSA karar JWS alanlarının tamamının zorunlu olması.
- Canonical JSON ve payload_hash hesaplamasının tek anlamlı tanımı.
- Request signature / PDP decision signature / agent event signature ayrımı.
- human_authority + MFA + PDP R09 olmadan stop release yapılamaması.
- Yasak rollback komutlarının ve güvenlik bypass adımlarının hiçbir aktif prosedürde bulunmaması.
- Agent private key'in tenant-local secure store dışında bulunmaması.
- Audit head'in event_hash ile güncellenmesi ve append sıralamasının atomik olması.
- Tenant audit export imzasının merkezî anahtardan bağımsız olması.
- Açık kararların, PROPOSAL statülerinin ve varsayımların onay beklediğinin görünür olması.

Bütün checklist maddeleri `NOT REVIEWED` olarak kalmalıdır. Kendin bağımsız onay verme.

## 6. Zorunlu tutarlılık taraması ve kanıt

İlgili dokümanların tamamında aşağıdaki terimleri ve eşdeğer ifadeleri tara. Yalnızca grep sonucu vermek yeterli değildir; her bulgunun bağlamını ve neden güvenli/tutarlı olduğunu raporla.

| Tarama grubu | Aranacak ifadeler | Beklenen sonuç |
|---|---|---|
| Tenant erişimi | `direct DB`, `tenant DB`, `db_connection_string_ref`, `RLS`, `SET LOCAL`, `current_setting`, `tenant-local`, `outbound` | Merkezi doğrudan DB bağlantısı yok; RLS/GUC güven sınırı değil; tek iletişim modeli |
| PDP | `HS256`, `HMAC`, `EdDSA`, `Ed25519`, `payload_hash`, `policy_version`, `canonical JSON`, `response_payload_hash` | PDP karar imzasında EdDSA tek; zorunlu alanlar ve hash tek anlamlı; algoritma çelişkisi yok |
| Stop | `owner`, `human_authority`, `MFA`, `R09`, `stop release`, `override` | Yalnızca ön yetkili insan + MFA + PDP; owner-only/tek taraflı override yok |
| Rollback | `DROP`, `TRUNCATE`, `down -v`, `mock PDP`, `SIMULATION_MODE`, `middleware`, `bypass`, `advisory lock`, `DEGRADED_MODE` | Yıkıcı/bypass adımları yalnızca açıkça yasak örnek; aktif rollback prosedürü güvenli |
| Anahtar | `private_key`, `public_key`, `Vault`, `tenant audit key`, `control-plane key` | Agent private key yalnızca tenant-local secure store; public registry; anahtar amaçları ayrık |
| Audit | `audit_head`, `head_hash`, `prev_hash`, `event_hash`, `BIGSERIAL`, `seq`, `pg_advisory_xact_lock`, `checkpoint` | head_hash = yeni event_hash; atomik sıralama; bağımsız tenant imzası |
| Statü | `PROPOSAL`, `APPROVED`, `REVISION_COMPLETE`, `NOT REVIEWED`, `READY_FOR_INDEPENDENT_REVIEW` | Tasarım onayı ve uygulama izni verilmiş gibi gösterilmez |

Rapor, arama komutlarını/kalıplarını, taranan dosyaları, bulunan satır/bağlamları, düzeltmeleri ve gerekçeleri içermelidir. Sıfır sonuç tek başına kanıt değildir; ilgili dosya ve diff üzerinden doğrulama yap.

## 7. Teslim dosyası

Yeni rapor oluştur:

`docs/tasks/mai01-d01-r4-final-contracts-report.md`

Rapor şunları içermelidir:
1. Başlangıç dalı, çalışma dalı ve commit SHA.
2. Değiştirilen/eklenen dosyaların tam listesi.
3. R4-1…R4-6 için önceki çelişki, yapılan düzeltme, belge referansı ve kanıt.
4. Tenant DB iletişim mimarisinin tek ve tutarlı açıklaması.
5. PDP request/decision JWS sözleşmesinin tam alan tablosu ve algoritma ayrımı.
6. Danışman stop kaldırma yetki zinciri.
7. Rollback'te yasaklanan ve izin verilen işlemler.
8. Private/public key saklama ve sahiplik matrisi.
9. Audit append algoritması ve transaction sırası.
10. Arama/tutarlılık taraması sonuçları; yanlış pozitifler ve yasak örneklerin bağlamı.
11. Checklist'in değiştiğine ve `NOT REVIEWED` kaldığına dair diff kanıtı.
12. Açık kararlar ve PROPOSAL bağımlılıkları.
13. Kod/SQL/migration/altyapı/canlı sistem değişikliği yapılmadığı beyanı.
14. Her kabul kriteri için PASS/FAIL ve kanıt.

Raporun sonucu yalnızca şu iki durumdan biri olabilir:
- `READY_FOR_INDEPENDENT_REVIEW`: tüm kabul kriterleri karşılandı.
- `REVISION_REQUIRED`: en az bir kriter karşılanmadı.

`APPROVED`, `D-01_APPROVED` veya `D-02_AUTHORIZED` yazılamaz.

## 8. Kabul kriterleri

| # | Kriter | PASS koşulu |
|---|---|---|
| 1 | Tek tenant iletişim modeli | Tenant DB müşteri ortamında; merkezi doğrudan DB erişimi yok; outbound kanal net |
| 2 | Tenant secret sınırı | Tenant DB credential merkezî kontrol düzleminde yok |
| 3 | PDP sözleşmesi | EdDSA karar JWS tam alan seti, canonical JSON ve zorunlu payload_hash tutarlı |
| 4 | Stop release | Tüm belgelerde human_authority + MFA + PDP R09; tek taraflı override yok |
| 5 | Rollback | Aktif prosedürlerde destructive/bypass/mock fallback yok |
| 6 | Anahtar saklama | Agent private key tenant-local secure store dışında hiçbir yerde yok |
| 7 | Audit zinciri | seq/head atomik; head_hash yeni event_hash; tenant bağımsız imza |
| 8 | Belge tutarlılığı | Mimari, breakdown, checklist ve rapor birbiriyle çelişmiyor |
| 9 | Eski belgeler | İlgili eski/PROPOSAL belgeler taranmış; durumları açıkça ayrıştırılmış |
| 10 | Checklist | Checklist diff'te değişmiş ve tüm maddeler NOT REVIEWED |
| 11 | Kanıt | Arama sonuçları, dosya diff'i ve kabul matrisi raporda |
| 12 | Yetki sınırı | Yalnız dokümantasyon; main/PR/merge/deploy/uygulama yok |

Bir kriter bile FAIL ise sonuç `REVISION_REQUIRED` olmalıdır. Eksik kanıtı varsayımla PASS sayma.

## 9. Teslim ve durdurma

- Yalnızca `feature/mai01-d01-r4-final-contracts` dalına commit et.
- Çalışma ağacını temiz bırak.
- PR açma, merge etme, main'e push etme.
- Raporu ve commit SHA'yı teslim et.
- Son mesajında tamamlananları, kalan açık kararları, kabul matrisi sonucunu ve değiştirilen dosyaları bildir.
- Bu görevin tamamlanması D-01 bağımsız incelemesini başlatabilir; D-01 onayı veya D-02 uygulama izni vermez.
