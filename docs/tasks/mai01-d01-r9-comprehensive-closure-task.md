# MAI-01 D-01 — R9 Kapsamlı Sözleşme Tutarlılığı ve Bağımsız İnceleme Hazırlığı Görevi

**Görev kimliği:** MAI-01-D01-R9  
**Başlangıç commit'i:** `8f109a7e3fe204f11eb797b2be2dfe3bd8841e63`  
**Çalışma dalı:** `feature/mai01-d01-r9-comprehensive-closure`  
**Kapsam:** Yalnızca dokümantasyon düzeltmesi ve kanıt üretimi.  
**Durum:** `NOT REVIEWED` — bu görev bir tasarım onayı veya uygulama izni değildir.

## 1. Amaç

R8 bağımsız incelemesinde doğrulanan kusurları kapat. Bununla birlikte yalnızca bulunan satırları yamamakla yetinme: D-01 mimari belgesi, uygulama parçalama planı ve bağımsız inceleme kontrol listesi arasında uçtan uca, kapsamlı bir sözleşme tutarlılığı denetimi yap. Her iddia gerçek dosya içeriğiyle doğrulansın.

R8 raporundaki 11/11 PASS ve arama kanıtları, gerçek dosyalarla uyuşmadığından R9'da otomatik olarak devralınamaz. Eski raporun hatalı iddialarını tekrarlama. R9 raporunda her bulgu için dosya/bölüm/satır aralığı, önceki durum, yapılan değişiklik ve doğrulama sonucu göster.

**Başarı etiketi yalnızca:** `READY_FOR_INDEPENDENT_REVIEW` veya `REVISION_REQUIRED`.  
`APPROVED`, `D-01 APPROVED`, `PRODUCTION READY` veya `D-02 AUTHORIZED` ifadeleri kullanılamaz.

## 2. Düzenlenmesine izin verilen dosyalar

Yalnızca aşağıdaki dört dosyayı güncelle/oluştur:

1. `docs/architecture/mai01-trusted-server-and-data-architecture.md`
2. `docs/tasks/mai01-d01-implementation-breakdown.md`
3. `docs/tasks/mai01-d01-design-review-checklist.md`
4. `docs/tasks/mai01-d01-r9-comprehensive-closure-report.md` (yeni rapor)

Bu görev dosyasını değiştirme. Başka dosya ekleme veya değiştirme. R8 raporunu tarihsel kayıt olarak koru; hatalı R8 sonuçlarının geçerli olmadığını R9 raporunda açıkça belirt.

## 3. R9-1 — PDP JWS sözleşmesini eksiksiz ve tek anlamlı hale getir

### 3.1 PDP karar yanıtı
PDP tarafından API'ye dönen imzalı karar JWS'si için:

- Protected header tam olarak üç zorunlu alan içersin: `alg=EdDSA`, `kid`, `typ=JWT`.
- Payload tam olarak şu 17 claim'i içersin; `kid` payload claim'i değildir:
  `iss, aud, jti, request_id, tenant_id, actor_id, actor_type, agent_id, agent_manifest_hash, action, resource, payload_hash, policy_version, decision, reason_code, decided_at, expires_at`.
- Mimari §5.2'deki gerçek PDP yanıt JSON örneği bu 17 claim'in tamamını içersin. Yalnızca alan listesinde bulunması yeterli değildir.
- Header, payload, imza girdisi ve örnek JWS yapısı birbirleriyle tutarlı olsun. Header'da `typ` eksik hiçbir örnek kalmasın.
- `issued_at` kullanılmasın; karar zamanı `decided_at` olsun.
- `payload_hash`, talep edilen işlem gövdesinin tanımlanmış kanonik JSON byte dizisinin SHA-256 hash'idir. Hash'in hangi gövdeye ve hangi aşamada bağlandığı açıkça tanımlansın.
- `policy_version` imzalı kararda zorunlu ve denetim kaydıyla ilişkilendirilmiş olsun.

### 3.2 İstek ve yanıt ayrımı
API→PDP isteği ile PDP→API karar yanıtını tek bir claim şemasıymış gibi sunma. Her iki mesajın:
- imzalama yönü, issuer/audience, anahtar sahibi ve anahtar amacı;
- header ve payload alanları;
- request/response bağlama kuralları;
- ayrı JTI/nonce ve replay/idempotency kontrolleri
açıkça tanımlansın.

API→PDP isteğinde imza varsa onun protected header'ı da `alg`, `kid`, `typ` gerekliliklerine uysun. İstek payload'ı ile karar payload'ının farklı amaçları netleştirilsin. Karar yanıtında istekten taşınan bağlam alanları birebir karşılaştırılsın; karar yanıtı isteğin `request_id`, tenant, actor, agent, action, resource ve payload hash değerlerini değiştiremesin.

### 3.3 Kanonikleştirme ve doğrulama
Tek bir kanonik JSON algoritması seç ve deterministik biçimde tarif et. Alan sıralaması, Unicode normalizasyonu, sayı/null/string işleme, UTF-8 byte dizisi ve duplicate-key reddi açık olsun. Uygulanabilir standart/algoritma adı ve sürümü belirlenebiliyorsa belirt; kendi tarifin standartla çelişmesin.

İmza, body hash, mTLS, expiry/clock skew, key revocation, issuer/audience, key-id, replay ve idempotency kontrollerini birbirinden ayrı güvenlik kontrolleri olarak tanımla. Bir kontrolün diğerinin yerine geçtiği izlenimi verme. Bütün belgelerde ve checklist'te aynı sözleşme yer alsın.

## 4. R9-2 — Tenant-per-DB veri modeli ve kimlik kaynağını kapat

Tenant-per-DB/tenant başına ayrı PostgreSQL instance veya veritabanı mimarisi korunacak. Merkezi kontrol düzlemi müşteri DB credential'ına sahip olmayacak ve tenant DB'lerine doğrudan SQL/DB bağlantısı yapmayacak.

R8'de merkezi `tenants(id)` FK'lerinin kaldırılması tek başına yeterli değil. Zorunlu `tenant_id` kolonlarının tenant-local kaynağı tanımlanmalı. Tek ve tutarlı model seç:

**Tercih edilen sözleşme:** Her tenant DB'sinde tek satırlı, tenant-local `tenant_identity` tablosu; `id` tek tenant UUID'sidir. Tenant tablolarındaki zorunlu `tenant_id` kolonları gerekiyorsa yalnızca bu yerel tabloya FK verebilir. Tablo tek satırla sınırlandırılır, oluşturma/provisioning, immutable olma, doğrulama ve backup/restore davranışı açıklanır. Bu FK yalnızca tenant DB içi veri bütünlüğüdür; tenant izolasyonunun güvenlik sınırı olarak sunulamaz.

Alternatif olarak tüm tenant tablolarından `tenant_id` kolonlarını kaldırmayı seçersen, bunu tüm şema ve mesaj sözleşmelerinde tutarlı uygula ve tenant kimliğinin audit/export/telemetride nasıl güvenilir biçimde taşındığını açıkla. İki modeli karıştırma.

Aşağıdaki bütün tablo/alanlar gerçek şema tanımları üzerinden denetlensin: `agent_keys`, `idempotency_keys`, `audit_log`, `audit_head`, `human_authorities`, oturum/üyelik tabloları ve mimaride listelenen diğer tenant tabloları.

- Merkezi `REFERENCES tenants(id)` sıfır olmalı.
- `tenant_id` için opsiyonel/zorunlu çelişkileri giderilmeli.
- RLS, GUC, `SET LOCAL app.current_tenant` tenant izolasyonunun güvenlik kontrolü olarak kullanılmamalı; aktif mimari, SQL, kontrol listesi ve rollback bölümlerinden çıkarılmalı.
- DB bağlantı havuzu, credential, migration, background job, backup/restore ve destek erişimi tenant-local olmalı.
- Tenant bağlamı yalnızca doğrulanmış oturum/kimlik ve sunucu tarafındaki tenant bağlantı eşlemesinden türetilmeli; istemci header/body/query değerleri yetki kaynağı olmamalı.
- Tenant DB credential'ının kontrol düzleminden nasıl gizli tutulduğu ve operasyonel provisioning kanalının sınırı açık olmalı.

## 5. R9-3 — D-01.1…D-01.13 rollback planını güvenli hale getir

Implementation Breakdown'daki 13 görevin tamamı için ayrı rollback satırı ve güvenlik etkisi denetimi yap.

Aşağıdaki yöntemler aktif, uygulanabilir geri dönüş talimatı olarak bulunamaz:
- PDP mock'a geçmek veya PDP doğrulamasını atlamak;
- auth, authorization, tenant-context, PDP, Danışman stop veya güvenlik middleware/route'larını devre dışı bırakmak;
- audit trigger, append-only DB izinleri, audit lock/head/chain kontrollerini kaldırmak;
- Vault dev mode veya environment-variable secret fallback'e dönmek;
- testleri/CI güvenlik kapılarını atlamak;
- tenant DB/volume/data'yı silmek veya kanıtlanmamış/destructive migration DOWN çalıştırmak;
- fail-open davranışa geçmek.

Bu yöntemler yalnızca ayrı, açık uyarı kutusunda `YASAK — UYGULANAMAZ` olarak listelenebilir; normal rollback tablosunda seçenek gibi gösterilemez.

Her D-01.1…D-01.13 için aşağıdaki güvenli sonuçlardan biri belirtilsin:
1. Güvenlik kontrollerini koruyan, imzalı/versiyonlu önceki artifact ve konfigürasyona dönüş;
2. Veri uyumluluğu, tersine çevrilebilirlik, bağımlılık ve kayıp analizi kanıtlanmış uyumlu migration/restore;
3. `NO ROLLBACK — FAIL-CLOSED`: güvenli dönüş kanıtlanamıyorsa işlem durur, sistem kısıtlı/DEGRADED_MODE durumuna geçer ve insan müdahalesi bekler.

`pg_dump + migration DOWN`, `git checkout main`, route kapatma, CSP report-only veya container kapatma otomatik olarak güvenli rollback sayılmasın. Her satırda veri bütünlüğü, güvenlik kontrolü, audit sürekliliği ve operatör yetkisi değerlendirilsin. Rollback, Danışman stop veya insan onay sınırlarını aşamasın.

## 6. R9-4 — Audit, hash-chain, WORM ve anahtar sözleşmesini tamamla

Aşağıdaki kavramları ayrı ayrı tanımla:
1. DB seviyesinde append-only yazma/izin modeli;
2. hash-chain ve atomik head/sequence güncellemesi;
3. gerçek WORM/harici değiştirilemez saklama veya bağımsız checkpoint mekanizması.

Hash-chain, DB REVOKE veya trigger tek başına WORM değildir. Gerçek WORM altyapısı, sağlayıcısı, retention/lock özelliği ve doğrulama kanıtı tasarımda yoksa `WORM` etiketini tüm aktif şema, tablo ve metinlerden kaldır; yalnızca hedef/gelecek önerisi olarak ayrıca işaretle.

Audit sözleşmesinde:
- `audit_head` için tenant-local şema, PK/unique, sequence, head hash, updated_at ve tenant kimliği modeli tanımlansın;
- append işlemi tek transaction içinde head lock, sequence üretimi, prev_hash, event_hash, audit insert ve head update sırasını kapsasın;
- eşzamanlı append, retry/idempotency, transaction rollback, duplicate event, sequence gap, hash mismatch ve key rotation davranışı açıklansın;
- hash-chain'in WORM olmadığı açıkça yazılsın;
- tenant audit export imza anahtarının özel anahtarı tenant-local güvenli kasada, public key'i doğrulama/registry tarafında tutulacak şekilde sahiplik ve yaşam döngüsü tanımlansın;
- standart isim `tenant_audit_signing_key` olsun; eski `audit_signing_key` aktif isim olarak kalmasın;
- export formatı, manifest, sıra aralığı, hash doğrulaması, imza doğrulaması, key id/rotation ve bağımsız doğrulayıcı tanımlansın;
- kontrol düzlemi anahtarının müşteri audit export'ını imzaladığı izlenimi kaldırılmalı;
- eski `RLS_BYPASS_ATTEMPT` gibi RLS'e bağlı olay isimleri, tenant-per-DB modeline uygun `TENANT_ISOLATION_BYPASS_ATTEMPT` veya doğru olay adıyla değiştirilip tüm referanslar eşleştirilmeli.

## 7. R9-5 — MAI-01 yetki ve insan onayı sözleşmelerinin çapraz denetimi

Bu alanlar R8'de yeniden açılmamış olsa da kapsamlı R9 denetiminin zorunlu parçasıdır:

- Yönetici koordinasyon rolüdür; Danışman bağımsız güvenlik/kural denetçisidir ve durdurma yetkisi vardır.
- Yönetici tek başına Danışman stop'unu kaldıramaz; Danışman politika oluşturamaz veya yetki genişletemez.
- Stop kaldırma yalnızca önceden kaydedilmiş gerçek insan `human_authority` kaydı, tenant/scope/action/validity/revocation kontrolleri, MFA/fresh authentication, tek kullanımlık ve süreli onay ve PDP R09 imzalı ALLOW ile mümkün olmalıdır.
- Owner/admin/operator/agent/service hesabı rolü tek başına stop kaldırma yetkisi vermez.
- Teknik olarak mümkün olması yetki anlamına gelmez; kimlik, politika, onay veya imza doğrulanamazsa fail-closed.
- İnsan onayı kapsamı, hedefi, payload/hash, tenant, actor, işlem, süre, nonce/JTI ve tekrar kullanıma karşı koruma ile bağlanmalı.
- Önceden tanımlı acil kayıp önleme istisnası varsa kapsamı ve sınırları açık olmalı; sonradan genel yetki genişletme yolu olamaz.
- Satın alma/harcama, dış iletişim, veri dışa aktarma, silme ve geri döndürülemez eylemlerde onay/izin ayrımları tutarlı olmalı.

Mimari, breakdown ve checklist arasında çelişki kalmasın. Rol tablosu, stop release, PDP policy ve test kabul kriterleri aynı kuralları göstermeli.

## 8. R9-6 — Merkezi kontrol düzlemi, tenant veri sınırı ve ağ güvenliği

Belgeler arası tutarlılık denetiminde aşağıdakileri yeniden doğrula:

- Business Center yalnızca izinli metadata/telemetri, lisans, sürüm, sağlık ve faturalama metadata'sı alır; müşteri içeriği, dosya, e-posta, CRM/ERP kayıtları, prompt/çıktı ve şirket belleği merkezi düzleme taşınmaz.
- Tenant DB, Hermes, dosya/bellek, MCP token/secret, audit ve runtime müşteri ortamında kalır.
- Cloudflare/Access ağ/erişim katmanıdır; PDP veya politika otoritesi değildir.
- Outbound tunnel/tenant-local API mimarisi ile merkezi DB erişim yasağı uyumlu olmalı.
- Destek/operatör erişimi açık, sınırlı, süreli, MFA'lı, tenant-scoped ve audit edilmiş olmalı; müşteri DB'sine merkezi doğrudan erişim yaratmamalı.
- Tenantlar arası veri, bağlantı havuzu, cache, job, log, yedek ve secret sızıntısı önleme sözleşmesi açık olmalı.

## 9. R9-7 — Tüm belgelerde çapraz tutarlılık ve biçim doğrulaması

Üç ana belgeyi baştan sona karşılaştır. Sadece hedef kelime araması yapma. Aşağıdaki tutarlılık matrisi rapora eklensin:

| Konu | Mimari | Breakdown | Checklist | Sonuç |
|---|---|---|---|---|
| Tenant-per-DB ve tenant identity | bölüm/satır | görev/satır | kontrol/satır | PASS/FAIL |
| JWS header/payload | bölüm/satır | görev/satır | kontrol/satır | PASS/FAIL |
| request/response binding | bölüm/satır | görev/satır | kontrol/satır | PASS/FAIL |
| human_authority/stop release | bölüm/satır | görev/satır | kontrol/satır | PASS/FAIL |
| rollback 13 görev | bölüm/satır | görev/satır | kontrol/satır | PASS/FAIL |
| audit/hash/WORM/key | bölüm/satır | görev/satır | kontrol/satır | PASS/FAIL |
| merkezi veri sınırı | bölüm/satır | görev/satır | kontrol/satır | PASS/FAIL |
| fail-closed/degraded mode | bölüm/satır | görev/satır | kontrol/satır | PASS/FAIL |
| onay/kimlik/idempotency | bölüm/satır | görev/satır | kontrol/satır | PASS/FAIL |

Ayrıca:
- Bozuk Markdown tabloları, özellikle satır başında `||` ve hatalı kolon sayısı, düzelt.
- Checklist bölüm/madde numaralarını tekil ve ardışık hale getir; duplicate ID/numara kalmasın.
- Yazım hatalarını ve eski R5/R6/R7/R8 görev referanslarını düzelt. Tarihsel revizyon notları açıkça tarihsel diye işaretlenebilir; aktif kaynak/görev/branch yönergeleri R9'u göstermeli.
- Branch adı ve revizyon etiketi aktif belgelerde doğru olmalı.
- Eski RLS/WORM/rollback/key isimleri gibi artık geçersiz ifadelerin aktif bağlamda kalmadığını doğrula.
- Tüm checklist sonuçları bağımsız incelemeci için `NOT REVIEWED` kalmalı. R9 ekibi kendi kendine PASS/APPROVED veremez.

## 10. R9-8 — R9 kanıt raporu

Yeni `docs/tasks/mai01-d01-r9-comprehensive-closure-report.md` raporunda şunlar zorunludur:

1. Başlangıç commit'i, teslim commit'i, branch, çalışma ağacı durumu ve değiştirilen dosyalar.
2. R8 bağımsız incelemesindeki her bulgu: tam bulgu → dosya/bölüm → düzeltme → doğrulama → açık risk.
3. R9-1…R9-7 sözleşme matrisi: PASS/FAIL ve kanıt.
4. PDP request ve response için eksiksiz örnekler; header/payload alanlarının ayrı sayımı.
5. Tenant schema inventory: tenant tabloları, tenant_id nullable/NOT NULL durumu, her FK'nin hedefi; merkezi `tenants(id)` FK olmadığının kanıtı; tenant_identity modelinin kanıtı.
6. D-01.1…D-01.13 rollback matrisi; yasak yöntemlerin normal rollback tablosunda bulunmadığının kanıtı.
7. Audit append/atomic head/hash-chain/WORM ayrımı ve key ownership/rotation/export doğrulama kanıtı.
8. Human authority, stop release ve PDP R09 kontrol zinciri kanıtı.
9. Cross-document consistency matrisi ve satır aralıkları.
10. Markdown tablo/duplicate numara/stale reference taramasının gerçek çıktıları.
11. Tüm checklist alanlarının NOT REVIEWED kaldığına dair kanıt.
12. Açık kalan konular, varsayımlar ve bağımsız incelemeciye yöneltilen karar noktaları.

Arama kanıtları yalnızca yardımcıdır. Her arama sonucu ilgili bağlamda elle incelensin. Negatif aramalar doğru pattern ve tüm dosyalar üzerinde yapıldığını göstermeli. Bir arama çıktısı, semantik tutarlılık kanıtı yerine kullanılamaz. Kanıtlanmayan ölçüt PASS değil FAIL/OPEN olmalıdır.

## 11. Kapsam dışı ve kesin yasaklar

Bu görev yalnızca dokümantasyondur. Açıkça yasak olanlar:

- Herhangi bir uygulama kodu, test kodu, SQL, schema/migration, config veya workflow değişikliği;
- Docker/VPS/Cloudflare/Vault/DB veya canlı müşteri ortamında işlem;
- Deployment, credential üretimi/değiştirme, gerçek anahtar/secret erişimi;
- Müşteri verisine erişim veya taşıma;
- PR açma, merge, main'e push, mevcut başka branch'leri değiştirme;
- D-02 uygulamasına veya D-03…D-08 işlerine başlama;
- D-01 tasarımını onaylanmış/üretime hazır ilan etme.

Yalnızca belirtilen R9 branch'inde ve dört izinli dokümanda çalış. Mevcut R8 commit'ini başlangıç noktası olarak koru.

## 12. Teslim ve durdurma koşulları

- Her değişiklik commit edilmiş olsun; commit SHA ve temiz çalışma ağacı raporlansın.
- Rapor, kendi yaptığı doğrulamayı abartmasın. Gerçekten kapanmayan madde varsa `REVISION_REQUIRED` de ve açıkça listele.
- Bir sözleşme için mimari karar belirsizse kendin yetki/ürün kararı icat etme; seçenekleri, etkileri ve karar ihtiyacını raporla.
- Herhangi bir yasak kapsam talebi ortaya çıkarsa dur ve raporla.
- Teslim sonunda yalnızca commit, branch, değişen dosyalar, kanıt özeti, açık bulgular ve `READY_FOR_INDEPENDENT_REVIEW` / `REVISION_REQUIRED` etiketini bildir.

**Önemli:** Bu görev R8 hatalarını düzeltir ve D-01 tasarımını kapsamlı biçimde denetime hazırlar; D-01 onayı veya D-02 uygulama izni vermez.
