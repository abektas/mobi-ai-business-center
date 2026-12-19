# MAI-01 D-01-R2 — Hedefli Tasarım Düzeltme Görevi

## Görev bilgileri
- Görev: D-01-R2
- Önceki revizyon: `feature/mai01-d01-design-revision` / `891e565`
- Çalışma dalı: `feature/mai01-d01-r2-targeted-revision`
- Durum: REVISION_REQUIRED
- Amaç: Bağımsız incelemede kalan bloklayıcı ve belge tutarsızlıklarını kapatmak.
- Kapsam: Yalnızca mimari/tasarım belgeleri ve inceleme kanıtı.

## 1. Kesin sınırlar
Yalnızca şu belgeleri güncelle:
1. `docs/architecture/mai01-trusted-server-and-data-architecture.md`
2. `docs/tasks/mai01-d01-implementation-breakdown.md`
3. `docs/tasks/mai01-d01-design-review-checklist.md`
4. `docs/tasks/mai01-d01-design-revision-report.md`

Gerekirse yalnızca bu belgelerdeki çelişkileri açıklamak için aynı kapsamda kısa bir karar/çelişki kaydı ekle.

KESİNLİKLE:
- Uygulama kodu, SQL, migration, test kodu, servis veya altyapı oluşturma/değiştirme.
- Veritabanı, VPS, Cloudflare, Vault veya canlı müşteri ortamına bağlanma.
- Gerçek müşteri verisi, sır veya kimlik bilgisi kullanma.
- `main` dalına push, PR, merge, release veya deployment yapma.
- Bu görevi D-02 veya başka bir uygulama işine başlama izni sayma.

## 2. Zorunlu düzeltmeler

### R2-1 — PostgreSQL tenant izolasyonu: tenant bağlamı güven sınırı
Önceki incelemede `SET LOCAL app.current_tenant` değerinin uygulama DB rolünce değiştirilebilir olması bloklayıcı bulundu. `FORCE ROW LEVEL SECURITY` ve `BYPASSRLS` olmaması bu sorunu tek başına çözmez.

- Tenant başına ayrı VPS/Docker/DB izolasyonu mevcut MAI-01 yönelimiyle uyumlu biçimde esas seçenek olarak değerlendirilsin. Ayrı müşteri veritabanı/DB rolü kullanılıyorsa bağlantı kimliği ve yetki sınırı tenant kimliğini nasıl kriptografik/operasyonel olarak bağlar açıkça yazılsın.
- Ortak PostgreSQL veritabanı/RLS seçeneği korunacaksa, uygulama rolünün tenant GUC değerini değiştirerek başka tenant verisine erişemeyeceğini kanıtlayan mekanizma tanımlanmalı. Yalnızca custom GUC + `SET LOCAL` yeterli kabul edilmemeli.
- İki seçenek arasında karar verilmediyse bunu açık karar olarak kaydet; zayıf seçeneği güvenliymiş gibi işaretleme.
- Her durumda: runtime rolü tablo sahibi olmayacak, `BYPASSRLS` olmayacak, `FORCE ROW LEVEL SECURITY` uygulanacak, migration/owner rolü ayrı tutulacak, runtime DDL/policy/ownership yetkisi taşımayacak.
- Connection pool, transaction sınırı, background job, support/admin erişimi, tenant bağlamı yok/bozuk olması ve hata sonrası bağlantı yeniden kullanımı ele alınmalı.
- Negatif testler: Tenant A'dan B'ye sorgu; GUC değiştirme denemesi; pool bağlantısının tenantlar arasında tekrar kullanılması; background job'da tenant karışması; owner/BYPASSRLS erişimi. Beklenen sonuç fail-closed.
- Tasarım, ayrı müşteri DB yaklaşımının ortak DB RLS risklerini otomatik çözdüğünü iddia etmemeli; tenant API kimlik doğrulaması ve DB credential eşlemesi ayrıca açıklanmalı.

### R2-2 — PDP JWS sözleşmesi tek ve eksiksiz olmalı
Önceki dokümanlarda EdDSA ve HS256 referansları, eksik alanlar ve `payload_hash` tutarsızlığı bulundu.

- MAI-01 PDP karar imzası için tek algoritma standardı seç: EdDSA/Ed25519. HS256/HMAC referanslarını PDP karar imzası bağlamından kaldır; farklı bir kullanım varsa ayrı ve açık şekilde sınırlandır.
- Korumalı JWS header sözleşmesi: `alg`, `kid`, `typ`. Algoritma allowlist'i sabit; `none`, beklenmeyen algoritma ve key confusion reddedilir.
- İmzalı payload en az: `iss`, `aud`, `jti`, `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource`, `payload_hash`, `policy_version`, `decision`, `issued_at`, `expires_at`.
- İstek ve karar için alanların hangisinin istemci/ajan tarafından üretildiği, hangisinin güvenilir API/PDP tarafından atandığı açıkça gösterilsin.
- `payload_hash` kanonik JSON veya eşdeğer deterministik serileştirme standardına bağlansın; Unicode, sayı, null, alan sırası ve duplicate key davranışı tanımlansın.
- PDP imzası gelen gerçek işlemle tenant/actor/agent/action/resource/body hash/policy/request ID/audience bakımından birebir eşleşmeli. Tek bir uyuşmazlıkta deny + fail-closed.
- Key rotation, eski key kabul penceresi, revoke, issuer/audience, clock skew, expiry, JTI replay ve idempotency ilişkisi netleştirilsin.
- Tam örnek JWS header/payload (temsili, sır içermeyen) ve negatif test tablosu ekle.
- Mimari, implementation breakdown ve checklist aynı alan isimlerini ve aynı algoritmayı kullanmalı.

### R2-3 — Danışman stop kaldırma: tek yetki kaynağı
Önceki revizyonda `human_authority` eklenmesine rağmen owner rolü stop kaldırma yetkisi varmış gibi kalan satırlar bulunmuştu.

- Mimari rol matrisi, GÜV-04 izlenebilirlik matrisi, checklist ve implementation breakdown'daki bütün stop-release tanımları taransın.
- `owner`, `Yönetici`, agent, servis hesabı veya platform operatörü rolü tek başına stop kaldıramaz.
- Tek izinli yol: stop olayı/tenant/işlem/gerekçe ile kapsamı bağlanmış, önceden yetkilendirilmiş ve doğrulanmış insan authority kaydı + gerekli MFA/yeniden doğrulama + PDP'nin release kararı.
- Onay tek kullanımlı, süreli, iptal edilebilir ve belirli stop olayına bağlı olmalı.
- Yönetici tek başına Danışman stop'unu kaldıramaz; Danışman'ın bağımsız stop yetkisi korunur.
- Yetki kaydı yok, süresi dolmuş, iptal edilmiş, kimlik belirsiz veya PDP erişilemiyorsa stop devam eder.
- Break-glass varsa yalnızca daha önce onaylanmış dar kapsamı, yetkili insanı, süreyi ve audit koşulunu tarif et; yeni bir istisna yaratma.
- Negatif testler: owner-only, manager-only, agent, service account, stale/revoked authority, wrong tenant, wrong stop ID, replayed approval. Hepsi reddedilmeli.

### R2-4 — Rollback ve implementation breakdown güvenli olmalı
Önceki incelemede middleware bypass, mock PDP, destructive DOWN migration ve audit lock kaldırma gibi adımlar bulundu.

- Üçüncü taraf/uygulama planındaki bütün rollback, migration, fallback ve degraded-mode talimatları tara.
- Middleware, PDP doğrulaması, RLS, Danışman stop, audit veya approval kontrollerini devre dışı bırakan hiçbir fallback bulunmamalı.
- Mock PDP yalnızca izole test ortamında; üretim startup'ında mock/simulation/dev Vault konfigürasyonu kesin reddedilmeli.
- `DROP SCHEMA`, volume silme, veri silme, güvenlik middleware'ini atlama, testleri atlama ve audit lock kaldırma otomatik rollback'te yasak.
- Geri dönüş mümkün değilse fail-closed/degraded mode: yeni hassas işlem yok, güvenlik kapıları aktif, audit devam eder, insanlara olay bildirimi.
- Expand/contract migration, backup doğrulama, restore provası, geriye uyumluluk ve veri kaybetmeyen rollback sınırları yazılsın.
- Rollback adımları için “ön koşul / izinli işlem / yasak işlem / veri etkisi / doğrulama / başarısızlıkta davranış” tablosu ekle.

### R2-5 — Ajan özel anahtarının konumu
- `agent_keys` kayıt modeli yalnızca public key ve anahtar metadata'sını tutmalı.
- Ajan private key hiçbir merkezi/tenant DB tablosunda plaintext veya şifreli uygulama kolonu olarak saklanmamalı.
- Private key ilgili ajanın izole runtime'ındaki secret manager/HSM/OS keystore benzeri güvenli anahtar deposunda tutulmalı; seçilen hedef ortam ve erişim sınırı açıkça tanımlanmalı.
- Merkezi kayıt: tenant_id, agent_id, public_key, key_id, allowed_event_types, validity, revoked, rotation metadata.
- Anahtarın tenant ve agent eşleşmesi, rotasyon, iptal, minimum yetki ve sızıntı halinde olay müdahalesi açıklanmalı.
- 24 saat rotasyon yalnızca gerekçelendirilmişse öneri olarak tutulmalı; operasyonel maliyet ve güvenlik kazanımı belirtilmeli. Otomatik uygulanmış karar gibi sunma.
- `private_key` sütunu/tablo alanı veya DB saklama talimatı belgelerin hiçbir yerinde kalmamalı.

### R2-6 — Audit append sıralaması ve bağımsız anahtar
- Tenant başına audit zinciri için monotonik sıra/head güncellemesi transaction içinde atomik olarak korunmalı.
- Yalnızca `BIGSERIAL` tahsis sırası veya tek başına advisory lock yeterli varsayılmamalı. Eşzamanlı yazıcılar için tenant head satırı/sequence kilidi ve zincir hash hesaplamasının transaction/commit sırası tarif edilsin.
- Başarısız transaction, retry, duplicate event ve concurrent append davranışı tanımlansın.
- Runtime rolü geçmiş audit satırlarını UPDATE/DELETE edememeli.
- Hash chain'in tek başına WORM olmadığı açıkça belirtilsin.
- Harici checkpoint/export imzası tenant'a ait bağımsız anahtarla doğrulanmalı; kontrol düzlemi anahtarı ile tenant audit imza anahtarı ayrılmalı.
- Tenant anahtarının üretimi, saklanması, rotasyonu, iptali, kurtarma ve tenant export doğrulaması tanımlansın.
- Merkezi sistem ele geçirilmesi senaryosunda saldırganın geçmiş kayıtları sessizce yeniden yazamaması için bağımsız checkpoint/harici saklama doğrulaması açıklansın.
- Negatif test: concurrent append, sıra/hash kopması, geçmiş kayıt değiştirme, export imza anahtarı karışıklığı, duplicate/replay.

## 3. Checklist ve belge tutarlılığı zorunluluğu
Önceki commit'te `mai01-d01-design-review-checklist.md` değişmemişti. Bu kez dosya mutlaka güncellenmeli ve commit farkında görünmelidir.

Checklist:
- R2-1…R2-6 kontrollerinin her biri için kontrol ID, doğrulanacak belge/bölüm, kanıt türü ve PASS/FAIL ölçütü içersin.
- Eski `owner + PDP` stop-release kontrolünü kaldır.
- Eski/çelişkili HS256, private_key DB alanı, GUC-only tenant trust, destructive rollback, lock kaldırma talimatlarını arayıp kapat.
- Checklist'i incelemeci adına doldurma; tasarımın kendi kendine PASS vermesine izin verme. Sonuç alanları bağımsız incelemeci için boş veya NOT REVIEWED kalsın.
- GÜV-01…GÜV-08 izlenebilirlik matrisi ile R2 kontrolleri eşleşsin.

Dört belge arasında alan adları, algoritma, roller, tenant sınırı, stop-release yetkisi, rollback ve audit sözleşmesi aynı olmalı. Belge içi ve belgeler arası arama/çelişki denetimi yap; sonuçları raporla.

## 4. Teslim raporu
`docs/tasks/mai01-d01-r2-revision-report.md` oluştur:
- Her R2-1…R2-6 bulgusu: değişiklik, bölüm, negatif test, kanıt ve kalan risk.
- Checklist dosyasının gerçekten değiştiğine dair diff doğrulaması.
- Dört belgenin tutarlılık taraması ve arama terimleri/sonuçları.
- Açık kararlar; kim tarafından ve hangi aşamada onaylanmaları gerektiği.
- Kod/SQL/migration/altyapı/deployment/live connection yapılmadığı teyidi.
- Commit SHA ve değişen dosyalar.

## 5. Kabul kriterleri
Görev ancak tümü sağlanırsa `REVISION_READY_FOR_INDEPENDENT_REVIEW` olarak teslim edilebilir:
1. R2-1…R2-6 tüm belgelerde tutarlı ve kanıtlanabilir şekilde ele alındı.
2. PostgreSQL tenant güven sınırı GUC-only varsayımına dayanmıyor; çözülmemiş mimari seçim açık karar olarak işaretli.
3. PDP için tek algoritma ve tam, kanonik, işlem-bağlı JWS sözleşmesi mevcut.
4. Stop kaldırma hiçbir belgede owner/manager/agent/service-only ile mümkün görünmüyor.
5. Private key DB saklama yaklaşımı tamamen kaldırıldı.
6. Rollback ve migration planında bypass/destructive/lock-disabling talimat kalmadı.
7. Audit sıralama ve tenant bağımsız imza anahtarı sözleşmesi tutarlı.
8. Checklist dosyası commit diff'inde güncellenmiş ve bağımsız inceleme için boş bırakılmış.
9. Dört belge arasında çelişki taraması raporlandı.
10. Hiçbir uygulama veya canlı sistem işlemi yapılmadı.

Bir kriter karşılanmıyorsa durum `REVISION_REQUIRED` kalmalı; hazır olarak etiketleme.

## 6. Git ve teslim
- Yalnızca `feature/mai01-d01-r2-targeted-revision` dalında çalış.
- Revizyonu mantıklı commit(ler) ile kaydet; çalışma ağacını temiz bırak.
- `main`, PR, merge, release ve canlı ortam işlemi yok.
- Son raporda commit SHA, değişen dosyalar, diff özeti, kontrol sonuçları ve açık kararları bildir.

## 7. Son ilke
Bu revizyonun amacı metni daha ikna edici göstermek değil; her güvenlik iddiasını açık aktör, yetki, doğrulama kanıtı ve fail-closed davranışıyla teknik olarak tutarlı hale getirmektir. Tasarım önerisi, bağımsız inceleme ve uygulama onayı birbirinden ayrı statülerdir.
