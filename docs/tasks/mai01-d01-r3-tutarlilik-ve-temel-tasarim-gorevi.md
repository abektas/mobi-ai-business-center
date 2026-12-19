# MAI-01 D-01-R3 — Mimari Tutarlılık ve Temel Tasarım Görevi

## Görev kimliği
- Görev: D-01-R3
- Önceki teslim: `feature/mai01-d01-r2-targeted-revision` / `ef02e70`
- Çalışma dalı: `feature/mai01-d01-r3-consistency-baseline`
- Durum: REVISION_REQUIRED
- Amaç: D-01 tasarımını tek, tutarlı ve bağımsız denetlenebilir bir temel mimariye dönüştürmek.
- Çalışma türü: Yalnızca dokümantasyon, mimari kararların tutarlılaştırılması ve tasarım kanıtı.

## 1. Temel görev ve beklenen sonuç

Bu görevde yalnızca bulunan çelişkileri yamalama. Önce MAI-01 D-01'in güven sınırlarını ve temel sözleşmelerini tek bir kaynakta açıkça tanımla; sonra tüm ilgili belgeleri bu temel sözleşmeye göre hizala.

Temel görev şudur:

**Bir müşteri ortamının güvenliği, yetkisi, verisi ve ajanları kendi müşteri sınırında kalacak; Mobi AI Business Center yalnızca izin verilen kontrol/telemetri düzlemi olacak; her hassas işlem doğrulanabilir PDP kararı ve yetkili insan onayı olmadan yürütülemeyecek.**

Bu ilkeyi mimarinin aşağıdaki altı temel sözleşmesine dönüştür:
1. Tenant ve müşteri ortamı izolasyonu.
2. PDP istek/karar imza sözleşmesi.
3. Danışman stop ve yalnızca yetkili insanla kaldırma.
4. Fail-closed, veri koruyan geri dönüş.
5. Ajan özel anahtarlarının güvenli saklanması.
6. Sıralı, değiştirilemezliği denetlenebilir audit ve bağımsız doğrulama.

Her sözleşmede güven sınırı, yetkili aktör, doğrulama, hata davranışı, negatif senaryo ve kanıt türü bulunmalı. Aynı kavram farklı belgelerde farklı anlamda kullanılmamalı.

## 2. Kesin çalışma sınırları

Yalnızca aşağıdaki belgeleri güncelle:
1. `docs/architecture/mai01-trusted-server-and-data-architecture.md`
2. `docs/tasks/mai01-d01-implementation-breakdown.md`
3. `docs/tasks/mai01-d01-design-review-checklist.md`
4. `docs/tasks/mai01-d01-r2-revision-report.md`

Yeni teslim raporu:
- `docs/tasks/mai01-d01-r3-consistency-report.md`

Gerekirse mevcut mimari karar kayıtlarında yalnızca bu belgelerle doğrudan çelişen ifadeleri tespit et; kapsamı genişletme. Başka bir dokümanı değiştirmek zorunlu görünürse önce R3 raporunda gerekçesini ve etkilenecek dosyayı belirt, görev kapsamı dışına çıkma.

KESİNLİKLE YAPMA:
- Uygulama kodu, SQL, migration, test kodu, servis veya altyapı oluşturma/değiştirme.
- VPS, Cloudflare, Vault, PostgreSQL veya canlı müşteri ortamına bağlanma.
- Gerçek müşteri verisi, sır veya kimlik bilgisi kullanma.
- `main` dalına push, PR, merge, release veya deployment yapma.
- D-02 veya başka bir uygulama işine başlama.
- Açık kararları kendiliğinden onaylanmış karara dönüştürme.

## 3. Zorunlu tutarlılık düzeltmeleri

### R3-1 — Tek tenant izolasyon modeli

R2 tesliminde tenant başına ayrı PostgreSQL instance seçilmiş; fakat belgelerde RLS, `current_setting('app.current_tenant')` ve doğrudan tenant DB erişimi ifadeleri kalmış.

Tek bir model seç ve bütün belgelerde aynı şekilde uygula:
- Mevcut MAI-01 müşteri başına izole VPS/Docker/servis/DB yönelimiyle uyumlu temel model: müşteri başına ayrı PostgreSQL instance ve ayrı DB kimliği/credential.
- Bu model seçiliyorsa RLS ve custom GUC, tenant kimliğinin güven kaynağı olarak anlatılmayacak. RLS kullanılmayacaksa zorunlu güvenlik kontrolü gibi gösteren bütün ifadeleri kaldır veya açıkça “kullanılmıyor / uygulanabilir değil” olarak düzelt.
- Ayrı DB instance tek başına kimlik doğrulama değildir. Tenant API kimliği, tenant-instance eşlemesi, credential dağıtımı, rotasyon/iptal, servis kimliği ve yanlış instance'a bağlanma kontrolünü tanımla.
- Merkezi Business Center tenant DB'lerine doğrudan bağlanmayacak. Merkezi kontrol/telemetri akışı ile müşteri ortamındaki yerel API/agent akışını tek bir veri akış diyagramı ve sorumluluk matrisiyle anlat.
- Merkezden müşteri ortamına erişim gerektiren yönetim eylemleri yalnızca müşteri ortamının doğruladığı, kapsamı sınırlı ve denetlenebilir outbound bağlantı/komut kanalı üzerinden tasarlansın. Bu kanal henüz onaylı değilse açık karar olarak işaretle; doğrudan DB erişimiyle çözme.
- Background job, tenant'a ait servis kimliği, yanlış tenant credential, bağlantı havuzu, yedekleme ve support erişimi senaryolarını açıkla.
- Negatif testler: tenant credential ile başka instance'a bağlanma, iptal edilmiş credential, yanlış tenant-instance eşlemesi, merkezden doğrudan DB bağlantısı, tenant bağlamı olmayan background job. Beklenen sonuç fail-closed.

### R3-2 — PDP imza sözleşmesini uçtan uca tekleştir

- PDP karar JWS algoritması EdDSA/Ed25519 olarak sabit kalsın. PDP karar imzası bağlamındaki HS256/HMAC çelişkilerini kaldır. Başka bir protokolde HMAC gerçekten gerekiyorsa ayrı amaç, anahtar ve doğrulama sınırıyla tanımla; PDP JWS ile karıştırma.
- İmzalı JWS protected header: `alg=EdDSA`, `kid`, `typ`. Algoritma allowlist sabit; `none`, algoritma düşürme ve key-confusion reddedilir.
- İmzalı karar payload en az şu alanları içersin: `iss`, `aud`, `jti`, `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource`, `payload_hash`, `policy_version`, `decision`, `issued_at`, `expires_at`.
- İstek sözleşmesinde aynı alanların kaynağını tanımla: istemci/ajanın sunduğu iddialar ile güvenilir müşteri API/PDP tarafından doğrulanan veya atanan alanları ayır.
- Kanonik JSON için kullanılan standardı ve duplicate key, Unicode, sayı, null, alan sırası, encoding davranışını açıkça belirt.
- PDP yanıtındaki `payload_hash` ve `policy_version` zorunlu olsun; opsiyonel olamaz. Gerçek istek/işlem ile tenant, actor, agent, action, resource, payload hash, policy version, request ID ve audience birebir eşleşsin.
- Doğrulama adımları ile örnek JWS aynı alanları kullansın. Örnekten eksik alan bırakma.
- Key rotation, revoke, expiry, clock skew, issuer/audience, JTI replay ve idempotency davranışını tek yerde tanımla.
- İstek imzası, PDP karar imzası ve event imzasını birbirinden ayır; her birinin issuer, key owner, audience, algorithm ve key registry kaynağını belirt.

### R3-3 — Danışman stop kaldırma için tek yetki yolu

Tüm belgeleri tarayıp stop release hakkında tek bir kural bırak:
- `owner`, `Yönetici`, agent, servis hesabı veya platform operatörü rolü tek başına stop kaldıramaz.
- Yalnızca stop olayı, tenant, işlem ve gerekçeyle bağlı; önceden yetkilendirilmiş, kimliği doğrulanmış insan authority kaydı + gerekli MFA/yeniden doğrulama + PDP'nin açık release kararı ile kaldırılabilir.
- Onay tek kullanımlı, süreli, iptal edilebilir ve belirli stop olayına bağlıdır.
- Danışman'ın bağımsız durdurma yetkisi korunur; Yönetici tek başına Danışman stop'unu geçersiz kılamaz.
- Yetki kaydı yok/expired/revoked, tenant veya stop ID uyuşmaz, insan kimliği doğrulanamaz veya PDP kullanılamazsa stop devam eder.
- Break-glass yalnızca önceden insan tarafından onaylanmış dar kapsamlı prosedür olarak kalabilir; owner rolü üzerinden yeni bir bypass yaratma.
- Rol matrisi, GÜV-04 eşlemesi, approval akışı, checklist ve implementation breakdown aynı ifadeyi kullanmalı.
- Negatif testler: owner-only, manager-only, agent, service account, platform operator, expired/revoked authority, wrong tenant, wrong stop ID, replay, PDP unavailable. Hepsi reddedilmeli.

### R3-4 — Rollback ve migration: veri koru, güvenlik kapılarını koru

Aşağıdaki tehlikeli talimatları mimari ve implementation breakdown dahil bütün belgelerden kaldır:
- `DROP SCHEMA`, `DROP TABLE`, `docker-compose down -v` veya volume silerek geri dönüş.
- Güvenlik middleware'i, PDP doğrulaması, Danışman stop, approval veya audit kontrolünü devre dışı bırakma.
- Üretimde mock PDP, simulation veya dev Vault'a fallback.
- Audit lock/advisory lock kaldırma.
- Güvenlik testlerini atlama veya test başarısızlığında korumaları gevşetme.

Tek geri dönüş politikası:
- Güvenlik kapıları daima aktif.
- Güvenli geri dönüş mümkün değilse `DEGRADED_MODE`: hassas/yetki gerektiren yeni işlem yok; mevcut korumalar ve audit aktif; olay insanlara bildirilir.
- Mock/simulation yalnızca izole test ortamında; üretim başlangıcında bu ayarlar kesin hata ile reddedilir.
- Migration expand/contract, backup doğrulama, restore provası, geriye uyumluluk ve veri kaybetmeyen rollback olarak tasarlanır.
- Her geri dönüş adımı için ön koşul, izinli işlem, yasak işlem, veri etkisi, doğrulama ve başarısızlık davranışı gösterilir.
- Implementation breakdown yalnızca mimari politikayla uyumlu rollback adımları içersin. Eski tehlikeli talimatları “örnek”, “alternatif” veya “performans seçeneği” diye bırakma.

### R3-5 — Ajan private key ve Vault sınırı

- Ajan private key yalnızca ilgili ajanın izole runtime'ında güvenli secret/key store içinde tutulur.
- `agent_keys` registry yalnızca public key ve metadata içerir. DB'de `private_key`, encrypted private key, secret blob veya private-key column bulunmaz.
- Vault yolu yalnızca secret manager adresleme örneği olarak tanımlanabilir; gerçek secret veya credential yazma.
- Private key'in tenant/agent'e bağlanması, erişim politikası, rotasyon, revoke, backup/recovery ve compromise response tanımlansın.
- Kontrol düzlemi anahtarları, tenant audit anahtarları ve agent signing key'leri ayrı güven alanlarında tutulmalı.
- 24 saat rotasyon zorunlu mimari kararı gibi sunulmasın; risk/operasyon maliyeti değerlendirilerek açık karar veya öneri olarak işaretlensin.

### R3-6 — Audit zinciri, head ve imza anahtarı

- Audit kayıtlarının tenant bazında sıralaması tek ve kesin algoritmayla tanımlansın.
- `audit_head` satırı bir önceki head kilitlenerek transaction içinde okunmalı; yeni kaydın `prev_hash` alanı önceki `head_hash` olmalı; yeni `event_hash` hesaplandıktan sonra head aynı transaction içinde yeni `event_hash` değerine ilerletilmeli.
- Sequence tahsis sırası, transaction commit sırası ve hash zinciri sırası arasındaki ilişki açıkça tarif edilsin. Sadece BIGSERIAL veya kilidin varlığı yeterli kanıt sayılmasın.
- Concurrent append, rollback, retry, duplicate event, idempotency ve hash mismatch davranışları tanımlansın.
- Runtime rolü audit geçmişini UPDATE/DELETE edememeli; hash chain tek başına WORM değildir.
- Tenant audit export/checkpoint imzası tenant tarafından kontrol edilen bağımsız Ed25519 anahtarıyla doğrulanmalı. Kontrol düzlemi imza anahtarı bu amaçla kullanılmamalı.
- Tenant audit key üretimi, saklama, rotasyon, iptal, kurtarma ve export doğrulama akışı tanımlansın.
- Kontrol düzlemi compromise senaryosunda dış checkpoint'in bağımsız doğrulama sağlayacağı açıklansın.
- Advisory lock performans gerekçesiyle kaldırılabilir seçenek olarak hiçbir yerde kalmamalı.

## 4. Tek kaynak ve belge tutarlılığı

Mimari belge bu altı sözleşmenin normatif kaynağıdır. Implementation breakdown bunları uygulama adımlarına dönüştürür; checklist bağımsız inceleme ölçütlerini tanımlar; rapor kanıtı ve kalan riski kaydeder.

Dört belgede şu terimleri/ifadeleri arayarak tutarlılık taraması yap:
- `RLS`, `current_setting`, `tenant_id`, `tenant credential`, `direct database`
- `HS256`, `HMAC`, `EdDSA`, `Ed25519`, `payload_hash`, `policy_version`
- `owner`, `human_authority`, `stop release`, `R09`, `break-glass`
- `DROP`, `down -v`, `mock`, `simulation`, `middleware`, `advisory lock`, `DEGRADED_MODE`
- `private_key`, `public_key`, `Vault`, `audit_head`, `head_hash`, `event_hash`, `tenant audit key`
- `PROPOSAL`, `APPROVED`, `NOT REVIEWED`, `REVISION_COMPLETE`

Her arama için eşleşmeleri ve her eşleşmenin neden güvenli/tutarlı olduğunu veya nasıl düzeltildiğini raporla. Sadece kelimeyi silerek sorunu gizleme; anlamı düzelt.

## 5. Checklist şartları

`mai01-d01-design-review-checklist.md` dosyasını mutlaka güncelle ve commit diff'inde değiştiğini doğrula.

- R3-1…R3-6 için ayrı kontrol ID, belge/bölüm, gerekli kanıt, PASS/FAIL ölçütü.
- Checklist bağımsız incelemeci için `NOT REVIEWED` kalmalı.
- Checklist'i kendi tesliminde PASS olarak doldurma.
- Eski çelişkili kontrol ifadelerini kaldır.
- GÜV-01…GÜV-08 izlenebilirliğiyle eşleştir.
- Checklist, mimari ve implementation breakdown ile aynı sözleşmeleri yansıtmalı.

## 6. Teslim raporu

`docs/tasks/mai01-d01-r3-consistency-report.md` oluştur. Şunları içersin:
1. R3-1…R3-6 için değişiklik, bölüm, negatif senaryo, kanıt ve kalan risk.
2. Her çelişkinin eski yeri ve yeni çözümü.
3. Dört belge arası tutarlılık arama terimleri, eşleşme sonuçları ve açıklamalar.
4. Checklist'in commit diff'inde değiştiğine dair doğrulama.
5. Açık kararlar ve bunları kimin/hangi aşamada onaylaması gerektiği.
6. Kod, SQL, migration, altyapı, deployment ve canlı bağlantı yapılmadığı teyidi.
7. Commit SHA, değişen dosyalar ve diff özeti.
8. Son durum: yalnızca tüm kabul kriterleri karşılanıyorsa `REVISION_READY_FOR_INDEPENDENT_REVIEW`; aksi halde `REVISION_REQUIRED`.

## 7. Kabul kriterleri

1. Tenant izolasyonu için tek model var; RLS/GUC ve doğrudan DB erişimi çelişkileri giderildi.
2. PDP JWS request/response, alanlar, hash, policy version, issuer/audience ve algoritma bakımından eksiksiz ve tutarlı.
3. Danışman stop kaldırma yalnızca önceden yetkilendirilmiş insan authority + MFA + PDP release ile mümkün.
4. Bütün rollback/migration talimatları veri koruyor ve güvenlik kapılarını aktif tutuyor.
5. Private key DB'de saklanmıyor; agent, tenant audit ve control-plane key sınırları ayrı.
6. Audit head/hash algoritması atomik ve sıralı; tenant bağımsız imza anahtarı tek standart.
7. Dört belge arasında arama ve çelişki denetimi kanıtlı.
8. Checklist güncel, diff'te mevcut ve NOT REVIEWED.
9. Hiçbir kod veya canlı sistem değişikliği yapılmadı.
10. D-02 uygulama izni verilmedi.

Bir kriter bile karşılanmıyorsa teslimi hazır olarak etiketleme.

## 8. Git teslimi
- Yalnızca `feature/mai01-d01-r3-consistency-baseline` dalında çalış.
- Başlangıç noktası R2 teslimidir; önceki commitleri değiştirme.
- Mantıklı commit(ler) oluştur ve çalışma ağacını temiz bırak.
- `main`, PR, merge, release, deployment yok.
- Son raporda commit SHA ve değişen dosyaları açıkça bildir.

## 9. Son ilke

Bu görev bir “metin düzeltme” işi değildir. MAI-01'in güven sınırlarını ve yetki modelini teknik olarak tutarlı bir tasarım tabanına oturtma görevidir. Güvenlik iddiası, yalnızca belgeye yazıldığı için doğru sayılmaz. Her iddia için güvenilir aktör, yetki kaynağı, doğrulama adımı, negatif senaryo ve fail-closed sonucu gösterilmelidir. Tasarımın tamamlanması bağımsız onay veya uygulama yetkisi anlamına gelmez.
