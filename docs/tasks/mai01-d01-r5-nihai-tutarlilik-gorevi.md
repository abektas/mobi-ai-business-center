# MAI-01 D-01-R5 — Nihai Tutarlılık ve Sözleşme Birleştirme Görevi

**Repo:** `abektas/mobi-ai-business-center`  
**Base:** `feature/mai01-d01-r4-final-contracts`  
**Çalışma dalı:** `feature/mai01-d01-r5-final-consistency`  
**Görev türü:** Yalnızca tasarım/belge düzeltmesi ve kanıtlı tutarlılık denetimi  
**Başlangıç durumu:** D-01 henüz onaylı değildir. D-02 uygulama izni yoktur.

## 1. Amaç

R4 bağımsız incelemesinde tespit edilen çelişkileri kapat. Tenant izolasyonu, PDP imza sözleşmesi, Danışman stop kaldırma yetkisi, rollback, anahtar sahipliği ve audit zinciri için tek ve çelişkisiz normatif sözleşme oluştur. Aynı hüküm mimari, uygulama kırılımı, checklist ve ilişkili D-01 belgelerinde aynı anlama gelmelidir.

Bu görev yeni mimari kapsamı genişletme görevi değildir. Önceki kararlara aykırı yeni yetki veya veri akışı tanımlama.

## 2. R4 bağımsız incelemesinde tespit edilen zorunlu düzeltmeler

Aşağıdaki maddelerin tamamı kapatılmalıdır. Her biri için dosya/satır veya bölüm referansı, eski hükmün kaldırıldığı/değiştirildiği ve yeni hükmün nerede bulunduğu raporlanmalıdır.

### R5-1 — Tenant izolasyonu ve merkezi erişim

1. Tenant başına ayrı PostgreSQL instance/cluster güven sınırı esas alınmalıdır.
2. Merkezi Business Center kontrol düzlemi tenant veritabanına doğrudan bağlanmamalıdır.
3. Merkezi tarafta tenant DB connection string, DB parolası, DB credential referansı veya tenant DB'ye doğrudan erişim sağlayan Vault secret bulunmamalıdır.
4. Tenant ortamı yalnızca izin verilen metadata/telemetriyi tenant tarafından başlatılan, kimliği doğrulanmış ve yetkilendirilmiş outbound mTLS/WebSocket (veya aynı güvenlik özelliklerini kanıtlayan eşdeğer kanal) üzerinden göndermelidir.
5. Merkezi kontrol düzlemi ile tenant yerel API/ajan yürütme düzleminin sorumlulukları, veri akışları ve kimlik sınırları açıkça ayrılmalıdır.
6. RLS, `current_setting('app.current_tenant')`, `SET LOCAL app.current_tenant` veya benzeri değiştirilebilir DB session context mekanizmaları tenant izolasyonunun güven sınırı olarak hiçbir normatif belgede yer almamalıdır. Bunlar yalnızca ek savunma olarak tartışılacaksa açıkça güven sınırı olmadığı belirtilmelidir.
7. Checklist §3.2 ve §2.3 dahil tüm eski doğrudan bağlantı/RLS/GUC maddeleri düzeltilmelidir.
8. Implementation breakdown D-01.2 dahil `db_connection_string_ref`, merkezi Vault credential'ı veya merkezi doğrudan DB bağlantısı çağrışımı yapan alanlar kaldırılmalı ya da tenant-local olduğu açıkça belirtilmelidir.
9. Background job, backup/restore, support access, connection pool ve tenant onboarding akışları da bu güven sınırıyla tutarlı olmalıdır.

### R5-2 — PDP EdDSA imza ve karar sözleşmesi

1. PDP karar imzasında tek algoritma EdDSA/Ed25519 olmalıdır. HS256 veya başka algoritma ile çelişen örnek, tablo, test ya da metin kalmamalıdır.
2. İstek imzası, PDP karar imzası ve ajan olay imzası birbirinden ayrı amaçlar ve anahtar alanları olarak tanımlanmalıdır. Birinin anahtarı/algoritması diğerine yanlışlıkla uygulanmamalıdır.
3. PDP karar payload'ında aşağıdaki alanların tamamı zorunlu ve imzalı olmalıdır:
   - `iss`, `aud`, `kid`, `jti`, `request_id`
   - `tenant_id`, `actor_id`, `actor_type`
   - `agent_id`, `agent_manifest_hash`
   - `action`, `resource`, `payload_hash`
   - `policy_version`, `decision`, `reason_code`
   - `decided_at`, `expires_at`
4. `payload_hash` ve `policy_version` hiçbir örnekte opsiyonel veya atlanabilir olmamalıdır.
5. İstek-karar eşleştirmesi; tenant, actor, agent, manifest, action, resource, payload hash, request ID ve policy version alanlarında birebir doğrulanmalıdır.
6. Canonical JSON/serialization, header `alg` sabitleme, `typ`, `kid` çözümleme, issuer/audience doğrulaması, expiry, key revocation ve replay/idempotency davranışı kesin biçimde tarif edilmelidir.
7. Checklist §1.6 dahil bütün kontrol maddeleri zorunlu alanları ve eşitlik kontrollerini kapsamalıdır.

### R5-3 — Danışman stop ve kaldırma yetkisi

1. Danışman stop'unu kaldırma yalnızca önceden kayıtlı `human_authority` sahibi gerçek insan tarafından yapılabilir.
2. Yetki kaydı kapsamı, tenant, işlem türü, geçerlilik süresi ve iptal durumu ile doğrulanmalıdır.
3. MFA/fresh authentication, tek kullanımlık ve süreli onay, PDP R09 imzalı ALLOW ve audit kaydı zorunlu koşullar olarak tutarlı biçimde belirtilmelidir.
4. `owner`, `operator`, Yönetici ajanı, başka ajan veya servis hesabı tek başına stop kaldıramaz. `owner` rolü insan yetki kaydı yerine geçmez.
5. Mimari §3.2, §5.4, §6.5 ve checklist dahil tüm belgelerde eski owner-only/owner+PDP hükümleri kaldırılmalıdır.
6. Belirsizlik, kimlik doğrulama hatası, yetki kaydı uyuşmazlığı veya PDP erişim hatasında stop aktif kalmalıdır.

### R5-4 — Fail-closed ve veri koruyucu rollback

1. Rollback hiçbir koşulda güvenlik kapılarını devre dışı bırakamaz.
2. Aşağıdaki işlemler üretim rollback yöntemi olarak yasaklanmalıdır:
   - `DROP SCHEMA`, `DROP TABLE`, `TRUNCATE`, veri/volume silme
   - `docker-compose down -v`
   - PDP, Danışman stop, approval, auth, audit veya middleware kontrollerini bypass/disable etmek
   - mock PDP, dev Vault, test kimliği veya fail-open fallback kullanmak
   - test/güvenlik kontrollerini atlamak
   - audit sıralama/kilit mekanizmasını performans gerekçesiyle kaldırmak
3. Implementation breakdown D-01.2 ve D-01.4 başta olmak üzere bütün rollback örnekleri bu kurala göre düzeltilmelidir.
4. Güvenli geri dönüş; expand/contract, uyumlu sürüm geri alma, doğrulanmış backup/restore ve gerektiğinde güvenli `DEGRADED_MODE` ile tanımlanmalıdır.
5. Gerekli bağımlılık/kimlik/policy/audit doğrulaması yapılamıyorsa sistem fail-closed davranmalı; güvenli işlem yapamıyorsa ilgili işlem durmalıdır.
6. Eski yasaklı komutlar yalnızca açıkça **YASAK ÖRNEK** olarak gösterilebilir; çalıştırılabilir talimat veya öneri biçiminde kalamaz.

### R5-5 — Anahtar sahipliği ve saklama sınırı

1. Ajan private key yalnızca ilgili tenant ortamındaki güvenli secret store/HSM/Vault benzeri korumalı alanda tutulmalıdır; DB'ye yazılmamalı ve merkezi kontrol düzlemine aktarılmamalıdır.
2. Agent key registry yalnızca public key, tenant/agent bağlamı, izinli event türleri, geçerlilik, key ID ve revoke durumunu tutmalıdır.
3. Anahtar amaçları ayrılmalıdır: PDP decision signing, API request signing, agent event signing ve tenant audit export signing.
4. Anahtar tablosu, mimari, checklist ve uygulama planında algoritma/amaç/sahiplik çelişkisi kalmamalıdır.
5. Rotation süreleri daha önce onaylanmamışsa kesin karar gibi yazılmamalı; açık karar olarak işaretlenmelidir.

### R5-6 — Sıralı audit zinciri ve tenant kontrollü export

1. Audit append algoritması tek ve atomik işlem olarak tanımlanmalıdır:
   - tenant audit head üzerinde transaction-scoped kilit al
   - sıradaki sequence değerini mevcut head'den üret
   - `prev_hash` değerini mevcut `head_hash` olarak ata
   - canonical event içeriğinden yeni `event_hash` hesapla
   - event kaydını ekle
   - aynı transaction içinde `audit_head.head_hash = event_hash` ve sequence değerini güncelle
   - transaction commit et
2. Eşzamanlı append, retry, rollback, duplicate/idempotency ve sıra doğrulaması açıkça tarif edilmelidir. BIGSERIAL tahsis sırasının commit sırası olduğu varsayılmamalıdır.
3. Audit hash chain tek başına WORM/immutable storage olarak sunulmamalıdır.
4. Audit export/checkpoint tenant kontrolündeki, merkezi kontrol düzleminden bağımsız tenant audit signing key ile imzalanmalıdır.
5. Mimari §6.2 ve §10 E4 dahil kontrol düzlemi anahtarını export imzacısı yapan eski hükümler kaldırılmalıdır.
6. Rejected/denied girişimler de güvenli audit politikasına göre kaydedilmelidir; audit altyapısı yoksa koruma sessizce devre dışı bırakılamaz.

## 3. Zorunlu belge kapsamı

Aşağıdaki dosyaları incele ve gerekiyorsa aynı commit içinde güncelle:

- `docs/architecture/mai01-trusted-server-and-data-architecture.md`
- `docs/tasks/mai01-d01-implementation-breakdown.md`
- `docs/tasks/mai01-d01-design-review-checklist.md`
- R4 raporu ve önceki R3 tutarlılık raporu
- D-01 kapsamındaki ilgili threat model, integration architecture, platform architecture ve R1/R2/R3/R4 görev/rapor belgeleri

Yeni bir çelişki bulursan kapsamı D-01 tasarım tutarlılığıyla sınırlı olarak düzelt veya açıkça çözülmemiş bulgu olarak raporla. İlgisiz dokümanları topluca yeniden yazma.

**Önemli:** `platform-architecture.md` veya diğer temel belgelerdeki `PROPOSAL`/onay bekliyor statülerini onaylı karara dönüştürme. R5 teslimi hiçbir önceki kararın onay statüsünü değiştiremez.

## 4. Çalışma yöntemi

1. Önce R4 dalındaki gerçek dosyaları ve ilgili belgeleri oku.
2. Her R4 bulgusu için kaynak dosya/bölüm ve düzeltme hedefini içeren bir izlenebilirlik matrisi oluştur.
3. Belgeleri güncelle.
4. Tüm D-01 kapsamındaki belgelerde aşağıdaki arama/çelişki taramalarını yap:
   - `current_setting`, `SET LOCAL`, RLS tenant boundary
   - `db_connection_string_ref`, central DB connection, central Vault tenant credential
   - `HS256`, EdDSA, `payload_hash`, `policy_version`
   - owner release, owner approval, human_authority
   - `DROP TABLE`, `DROP SCHEMA`, `docker-compose down -v`, bypass/disable middleware
   - private key DB storage, control-plane audit signing key
   - audit head, `prev_hash`, `event_hash`, BIGSERIAL ordering, lock removal
5. Arama sonuçlarını rapora ekle. Yalnızca grep çıktısı değil, bağlamı da incele; yasaklı ifadeler açıkça YASAK ÖRNEK olarak etiketlenmiş olabilir.
6. Checklist'i gerçek belge değişiklikleriyle güncelle; commit diff içinde değiştiğini doğrula.
7. Checklist statüsünü **NOT REVIEWED** olarak bırak. Bağımsız inceleme yapan tarafın alanını doldurma.
8. Tüm değişiklikleri yalnızca bu görev dalına commit et.

## 5. Teslim dosyaları

Yeni dosya oluştur:

`docs/tasks/mai01-d01-r5-final-consistency-report.md`

Rapor şu bölümleri içermelidir:

- Commit SHA, branch ve base bilgisi
- Değiştirilen/eklenen tüm dosyaların tam listesi
- R5-1…R5-6 için eski hüküm → yeni hüküm → dosya/bölüm → kanıt matrisi
- Checklist değişikliğinin diff kanıtı ve NOT REVIEWED durumu
- İlgili D-01 dokümanları için arama terimleri ve sonuç özeti
- Tenant veri sınırı ve merkezi/tenant sorumluluklarının özeti
- PDP zorunlu claim ve doğrulama sözleşmesi
- Stop kaldırma yetki koşulları
- Yasak rollback örnekleri ve güvenli rollback davranışı
- Anahtar sahipliği/secret-store sınırı
- Audit append/export algoritması
- Çözülmemiş noktalar ve açık kararlar
- Kapsam dışı bırakılan uygulama/altyapı işleri
- Sonuç: yalnızca `READY_FOR_INDEPENDENT_REVIEW` veya `REVISION_REQUIRED`

## 6. Kesin yasaklar

Bu görev kapsamında:

- Uygulama kodu, SQL, migration veya test altyapısı yazma/değiştirme.
- Sunucu, Vault, DB, Cloudflare, ağ, deployment veya canlı müşteri sistemine dokunma.
- D-02 Gerçek Kimlik/Oturum uygulamasını başlatma.
- PR açma, merge etme, main/default branch'e push yapma.
- D-01 tasarımını APPROVED ilan etme.
- Checklist'i REVIEWED/PASS/APPROVED olarak işaretleme.
- Onaylanmamış PROPOSAL kararlarını bağlayıcı hale getirme.
- R5 kapsamı dışındaki özellikleri veya politika yetkilerini genişletme.

## 7. Kabul ölçütleri

R5 ancak aşağıdakilerin tamamı sağlanırsa `READY_FOR_INDEPENDENT_REVIEW` olabilir:

- R5-1…R5-6 için hiçbir normatif çelişki kalmamış olmalı.
- Mimari, implementation breakdown ve checklist aynı sözleşmeleri taşımalı.
- Checklist commit diff içinde gerçekten değişmiş ve NOT REVIEWED kalmış olmalı.
- İlgili D-01 belgeleri taranmış; kalan her bulgu açıkça listelenmiş olmalı.
- Rapor dosya/bölüm ve diff kanıtı içermeli.
- Hiçbir uygulama/altyapı/live işlem yapılmamış olmalı.

Bir kabul ölçütü dahi karşılanmıyorsa sonuç `REVISION_REQUIRED` olmalıdır. Bu görev sonucunda D-01 tasarım onayı veya D-02 uygulama izni verilmez.
