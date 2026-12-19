# MAI-01 D-01 — R7 Hedefli Sözleşme Kapatma Görevi

**Görev kimliği:** D-01-R7  
**Repo:** `abektas/mobi-ai-business-center`  
**Çalışma dalı:** `feature/mai01-d01-r7-contract-closure`  
**Başlangıç tabanı:** `b85b50520542413690f7690c34254e439b105a10` (`feature/mai01-d01-r6-final-consistency`)  
**Kapsam:** Yalnızca tasarım ve dokümantasyon düzeltmesi  
**Önceki bağımsız inceleme:** R6 — `BLOCKED — REVISION REQUIRED`

## 1. Amaç ve bağlayıcı sınırlar

R6 tesliminde bağımsız inceleme ile tespit edilen çelişkileri kapat. Bu görev yeni mimari tercih üretme veya D-01 tasarımını onaylama görevi değildir. R6'da karara bağlanmış tenant-per-DB yaklaşımını ve güvenlik sınırlarını koru; aşağıdaki sözleşmeleri tüm ilgili belgelerde tek ve tutarlı hale getir.

**Değişiklik yapılabilecek ana belgeler:**
- `docs/architecture/mai01-trusted-server-and-data-architecture.md`
- `docs/tasks/mai01-d01-implementation-breakdown.md`
- `docs/tasks/mai01-d01-design-review-checklist.md`

**Yeni teslim raporu:**
- `docs/tasks/mai01-d01-r7-contract-closure-report.md`

Görev dosyası dışında yeni mimari belge oluşturma. İlgisiz bölümleri yeniden yazma; ancak aşağıdaki sözleşmelerle doğrudan çelişen tüm kullanımları bulup düzelt.

### Kesinlikle yasak kapsam
- Kod, test kodu, SQL migration, schema uygulaması veya yapılandırma dosyası değişikliği.
- Altyapı, Docker/VPS, secret, veritabanı, canlı bağlantı veya deployment işlemi.
- D-02 veya sonraki uygulama aşamalarını başlatmak.
- PR açmak, merge etmek, main'e push etmek veya başka dalı değiştirmek.
- D-01 tasarımını onaylamak, checklist'i doldurmak veya herhangi bir kontrolü PASS olarak işaretlemek.
- `PROPOSAL` durumundaki kararları onaylanmış gibi göstermek.

Checklist'in bütün inceleme sonuçları **NOT REVIEWED** kalmalıdır.

## 2. R7-1 — PDP JWS başlık/payload sözleşmesini tekilleştir

R6'daki sayım ve örnek uyuşmazlığını düzelt. Mevcut alan listesi 19 değil, **18 öğe** içeriyor; ancak `kid` korumalı JWS header alanıdır. R7'de header ve payload ayrımını açıkça yap ve sayıları buna göre ver.

### 2.1 Korumalı JWS header
Aşağıdaki header alanları zorunludur:
- `alg = EdDSA` (Ed25519)
- `kid` (PDP karar imza anahtarı kimliği)
- `typ = JWT`

PDP karar imzasında yalnızca EdDSA/Ed25519 kabul edilir. `none`, HS256, RS256, ES256 veya beklenmeyen algoritma reddedilir. API→PDP istek imzası ayrı yön, ayrı anahtar ve ayrı sözleşmedir; bu görevdeki PDP karar JWS algoritmasıyla karıştırılmamalıdır.

### 2.2 İmzalı PDP payload — 17 zorunlu claim
Payload tam olarak şu 17 zorunlu claim'i içermelidir:
1. `iss`
2. `aud`
3. `jti`
4. `request_id`
5. `tenant_id`
6. `actor_id`
7. `actor_type`
8. `agent_id`
9. `agent_manifest_hash`
10. `action`
11. `resource`
12. `payload_hash`
13. `policy_version`
14. `decision`
15. `reason_code`
16. `decided_at`
17. `expires_at`

`kid` payload claim'i değildir; yalnızca korumalı header'da bulunur. İmzalı payload içinde ikinci kez taşınmayacaktır. Her alanın tipi, zorunluluk durumu, üreticisi ve doğrulama kuralı mimari belgede tek tabloda tanımlansın.

### 2.3 İstek/yanıt örnekleri ve eşitlik
- PDP'ye gönderilen istek ile PDP'nin imzalı yanıtı ayrı JSON/JWS örnekleri olarak gösterilsin.
- İstek gövdesi hash'i `payload_hash` ile bağlansın. İmzalı PDP payload'ında `payload_hash` zorunlu olsun.
- `policy_version` imzalı PDP payload'ında zorunlu olsun ve istekte kullanılan sürümle eşitliği tanımlansın.
- İmzalı yanıt örneğinde **17 claim'in tamamı** yer alsın; örnek ile normatif tablo birebir eşleşsin.
- İstek/yanıt bağlam eşitliği `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource`, `payload_hash`, `policy_version` alanlarını kapsasın. Bir alan ilgili işlemde uygulanabilir değilse boş/uydurma değer kullanmak yerine açık tip/nullable kuralı yazılsın.
- `jti` her imzalı karar için benzersiz olmalı; request JTI ile decision JTI ayrımı açık olsun.
- `requested_at` gibi ek istek alanları, payload claim'i gibi sunulmasın; gerekiyorsa ayrı request-envelope alanı olarak tanımlansın.
- Canonical JSON tanımı tek ve uygulanabilir olsun. Duplicate JSON key'ler **tamamen reddedilsin**; “ilkini al, diğerlerini reddet” gibi çelişkili ifade kalmasın. UTF-8, Unicode normalization, sayı gösterimi, alan sıralaması ve hash kapsamı açıkça tanımlansın.
- Checklist §1.6, implementation breakdown D-01.5, mimari metin, örnek payload'lar ve negatif testler aynı sözleşmeyi kullansın.

## 3. R7-2 — Danışman stop kaldırma için tek yetki yolu

Mimari §5.4'teki `human_authority + MFA + PDP R09` sözleşmesini tek normatif kural yap.

- İnsan `owner` rolünün stop kaldırma yetkisi varmış gibi gösterildiği §6.5 rol matrisi ve diğer tüm tablolar düzeltilsin.
- `owner`, admin, Yönetici ajanı, Danışman ajanı, servis hesabı veya platform operatörü rol etiketi tek başına stop kaldıramaz.
- Tek izinli yol: tenant içinde önceden kayıtlı ve geçerli `human_authority`; belirli insan kimliği, tenant, `advisor_stop.release` scope'u, izinli eylem, geçerlilik aralığı, iptal durumu, MFA/yeniden doğrulama ve tek kullanımlık/onay kapsamı doğrulanır; ardından PDP R09 imzalı ALLOW kararı verir.
- Stop release işlemi başarısız/kararsız/ulaşılamaz durumda stop aktif kalır.
- Break-glass varsa yalnızca önceden tanımlanmış ve önceden yetkilendirilmiş dar kapsamlı istisna olarak açıklanır; owner rolüne örtülü bypass oluşturamaz.
- Mimari, breakdown D-01.7, checklist stop bölümü ve tüm rol/yetki tabloları eşleşsin. Eski çelişkili ifade kalmasın.

## 4. R7-3 — Tenant-per-DB veri modeli ve RLS referanslarının tutarlılığı

R6'nın tenant başına ayrı DB/instance kararını koru. RLS, GUC veya `SET LOCAL app.current_tenant` tenant güvenlik sınırı olarak kullanılmayacaktır.

Aşağıdaki kalıntıları ve bunların eşdeğerlerini tüm üç belgede tara:
- RLS'nin aktif güvenlik kapısı, zorunlu kontrol veya tenant filtreleme mekanizması gibi sunulması.
- `RLS_BYPASS_ATTEMPT` veya `RLS bypass` olay kodları.
- Tenant-per-DB ile çelişen merkezi tenant DB bağlantısı, merkezi credential/Vault erişimi veya merkezi SQL çalıştırma varsayımları.
- Tenant DB içinde bulunmayan merkezi `tenants` tablosuna FK verilmesi gibi şema örnekleri.
- `tenant_id` zorunluluğu/opsiyonelliği ve tenant-local tablo anahtarları arasında çelişki.

Özellikle:
- Tenant-local tabloların tenant kimliğini hangi amaçla sakladığı açıkça tanımlansın. Tenant başına DB'de tek tenant bulunduğu için `tenant_id` her tabloda güvenlik filtresi olarak zorunlu gösterilmesin.
- Tenant-local `audit_log` ve `audit_head` tasarımları aynı tenant kapsamı ve anahtar modeliyle tutarlı olsun. Tenant-local DB'de bulunmayan merkezi `tenants(id)` FK'si kullanılmasın.
- Merkezi Business Center'ın tenant DB credential edinmediği, DB'ye doğrudan bağlanmadığı ve yalnızca tenant'ın başlattığı doğrulanmış outbound kanal üzerinden sınırlı metadata/komut durumu aldığı kuralı korunmalı.
- Tenant-local background job, pool, backup/restore ve destek erişimi bu sınırla uyumlu tanımlansın.
- Checklist'te tenant izolasyonu için RLS kontrolü değil; ayrı DB/instance, ayrı credential, ayrı pool, tenant-local job/backup ve merkezi doğrudan erişim yasağı kontrol edilsin.
- Güvenlik kontrol listelerinin hiçbirinde RLS, tenant-per-DB kararına rağmen zorunlu kapı gibi kalmasın.

## 5. R7-4 — Fail-closed rollback sözleşmesini bütün planlara uygula

R6'da bazı geri dönüş satırları “YASAK ÖRNEK” yapılmış, bazıları ise hâlâ uygulanabilir talimat olarak bırakılmıştır. Tüm geri dönüş bölümlerini denetle; güvenlik kontrolünü devre dışı bırakan hiçbir adım izinli seçenek olarak kalmasın.

Aşağıdaki işlemler her ortamda üretim rollback yöntemi olarak **yasaktır**:
- Mock PDP/simülasyon moduna geçmek veya PDP doğrulamasını atlamak.
- Auth, tenant-context, idempotency, revocation, imza doğrulama veya Danışman stop middleware'ini kapatmak/bypass etmek.
- Route/endpoint kapatarak güvenlik kontrolünün çevresinden dolaşmak veya güvenlik politikasını gevşetmek.
- Audit trigger, append-only izinleri, `REVOKE UPDATE, DELETE`, transaction lock veya audit zinciri korumasını kaldırmak.
- Vault dev mode'a geçmek, secret güvenlik sınırını düşürmek veya secret'ı güvensiz env fallback'e taşımak.
- Testleri/coverage/security gate'lerini atlamak veya başarısız testleri görmezden gelmek.
- Üretim verisini/volume'u silmek, `DROP SCHEMA CASCADE`, `TRUNCATE` veya eşdeğer yıkıcı komutlar.

Güvenli rollback yalnızca:
1. Önceden doğrulanmış, imzalı ve uyumlu eski artifact/config sürümüne dönmek;
2. Veri koruyan expand/contract migration ve doğrulanmış backup/restore;
3. Eski sürüm güvenlik sözleşmesini karşılamıyorsa sistemin DEGRADED_MODE/read-only/deny durumuna geçmesi, mutasyonları reddetmesi;
4. Güvenlik kapılarının ve audit'in rollback boyunca aktif kalması.

Her D-01.1…D-01.13 görevindeki rollback satırını bu kurallara göre düzelt. Güvenli geri dönüş mümkün değilse “rollback yok; fail-closed durdur ve insan incelemesi bekle” yaz. Yasak örnekler varsa açıkça **YASAK — UYGULANAMAZ** olarak etiketle; izinli rollback tablosunda alternatif gibi göstermeyin. Breakdown içindeki bozuk Markdown satırlarını da düzelt.

Mimari §9, breakdown görev detayları, genel rollback tablosu ve checklist aynı kuralları taşısın. RLS, rollback güvenlik kapısı listesinde yer almasın.

## 6. R7-5 — Audit zinciri, append-only ve WORM ayrımını düzelt

Audit sözleşmesinde üç kavramı birbirine karıştırma:
- **Append-only uygulama/DB yetkisi:** runtime rolü yalnız INSERT yapabilir; UPDATE/DELETE yetkisi yoktur.
- **Hash chain ve atomik head:** event sırası, `prev_hash`, `event_hash` ve `audit_head` güncellemesi aynı transaction içinde, tenant başına eşzamanlı yazıcıları seri hale getirerek yapılır.
- **WORM/harici dayanıklılık:** Hash chain veya DB REVOKE tek başına WORM değildir. DBA/root tehdidi ve harici imzalı checkpoint/export ayrıca açıklanmalıdır. Gerçek WORM depolama yoksa tabloyu “WORM” olarak etiketleme.

Zorunlu düzeltmeler:
- §4.1 tablo açıklamasında `audit_log` için yanıltıcı “WORM” saklama etiketi kaldırılıp doğru güvence düzeyi yazılsın.
- §6.2 içindeki `RLS bypass` ve `RLS_BYPASS_ATTEMPT` ifadeleri tenant-per-DB ile uyumlu olay adı/kodu ile değiştirilsin (ör. `TENANT_ISOLATION_BYPASS_ATTEMPT`).
- §6.2, §10 E4, audit SQL örneği, negatif testler ve checklist §8 aynı key ownership ve event code sözleşmesini kullansın.
- Audit export imzası tenant'a ait, tenant-local saklanan ve kontrol düzlemi anahtarlarından bağımsız `tenant_audit_signing_key` ile üretilecek. Public key doğrulama için dağıtılabilir; private key merkezi sisteme taşınamaz.
- `audit_head` ve `audit_log` aynı tenant-local veri modelini kullanmalı; gereksiz merkezi tenant FK'si veya belirsiz `tenant_id` zorunluluğu kalmamalı.
- “Harici checkpoint/export” gerçekten harici ve tenant kontrolünde değilse WORM iddiası yapılmasın; yalnızca tasarım hedefi olarak açıkça işaretlensin.
- Eşzamanlı append, transaction rollback, retry, duplicate event ve rejected security event test beklentileri net olsun.

## 7. R7-6 — Dokümanlar arası tam tutarlılık ve biçim denetimi

Üç ana belgeyi baştan sona tarayıp R7-1…R7-5 ile çelişen tüm eski hükümleri düzelt:
- PDP claim count ve header/payload ayrımı.
- Owner/stop release yetkisi.
- RLS/GUC ve tenant-per-DB.
- Rollback yasakları ve fail-closed davranışı.
- Audit anahtar sahipliği, olay kodları, append-only/WORM.
- R6/R7 referansları ve sürüm açıklamaları.

Markdown tablo bozulmalarını (`||` gibi boş sütun ayraçları), yazım hatalarını ve yanlış/eskimiş bölüm referanslarını düzelt. İçerik anlamını değiştiren sessiz sadeleştirme yapma.

## 8. Teslim raporu zorunlulukları

`docs/tasks/mai01-d01-r7-contract-closure-report.md` dosyasını oluştur. Rapor en az şunları içermeli:
1. Repo, base SHA, R7 branch ve teslim commit SHA.
2. Değiştirilen tüm dosyalar ve her birindeki bölüm aralıkları.
3. R7-1…R7-6 için **eski ifade → yeni ifade → dosya/bölüm → kanıt** matrisi.
4. PDP header ve payload alanlarının ayrı ayrı sayımı; 17 payload claim'inin tek tek listesi; örnek yanıtla birebir karşılaştırma sonucu.
5. Stop release için owner dahil bütün rollerin negatif yetki kontrolü.
6. Tenant-per-DB arama kanıtı: RLS/GUC kalıntıları, merkezi DB credential/erişim ve tenant FK tutarlılığı.
7. Rollback arama kanıtı: yasak işlemlerin hiçbirinin izinli rollback adımı olarak kalmadığına dair dosya/bölüm bazlı sonuç.
8. Audit/WORM/append-only/tenant signing key tutarlılık matrisi.
9. Markdown tablo/biçim kontrolü.
10. Açık kalan konular ve neden kapatılamadıkları.
11. Checklist değişiklik özeti; bütün sonuç hücreleri **NOT REVIEWED** olarak kaldığının doğrulanması.
12. Kod/SQL/migration/infra/deployment/canlı sistem/PR/merge/main işlemi yapılmadığına dair açık beyan.

Arama kanıtı yalnızca terim sayımı olmasın: her eşleşmenin bağlamını kontrol et. “Sadece reddedildi/yasaklandı” biçimindeki tarihsel veya açıklayıcı kullanımlar ile aktif normatif talimatları ayır.

## 9. Tamamlanma ölçütü

R7 yalnızca şu iki sonuçtan biriyle raporlanabilir:
- `READY_FOR_INDEPENDENT_REVIEW`: R7-1…R7-6 tüm belgelerde tutarlı; açık güvenlik çelişkisi kalmamış; checklist NOT REVIEWED.
- `REVISION_REQUIRED`: Herhangi bir sözleşme eksik, çelişkili veya kanıtlanmamış.

**READY_FOR_INDEPENDENT_REVIEW, D-01 tasarım onayı değildir.** Bağımsız incelemeci checklist'i doldurana kadar D-01 onaylanmış sayılmaz. D-02 için ayrıca açık insan kararı gerekir.

## 10. Hermes çalışma talimatı

1. Önce R6 görev dosyasını ve bu R7 görev dosyasını tamamen oku.
2. R6 base commit'teki üç ana belgeyi ve tüm ilgili bölümleri incele.
3. Önce R7-1…R7-6 bulgularını dosya/bölüm/kanıt şeklinde envanterle.
4. Sonra yalnızca bu görev kapsamındaki belge düzeltmelerini yap.
5. Her normatif hükmü mimari, breakdown ve checklist arasında çapraz kontrol et.
6. Checklist'te hiçbir PASS/FAIL/N/A sonucu doldurma; NOT REVIEWED bırak.
7. Değişiklikleri yalnızca `feature/mai01-d01-r7-contract-closure` dalına commit et.
8. Son raporda commit SHA ve kanıt matrisini sun.
9. Belirsiz veya mevcut belgelerle çözülemeyen bir karar çıkarsa yeni politika icat etme; açık konu olarak raporla ve `REVISION_REQUIRED` ver.
10. D-02 veya uygulama aşamasına geçme.

**Bu görev yalnızca dokümantasyon düzeltmesidir. R7 teslimi D-01 tasarım onayı, D-02 uygulama izni veya üretim hazırlığı onayı değildir.**
