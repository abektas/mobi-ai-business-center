# MAI-01 D-01 R10 — Bağımsız İnceleme Bulgularını Kapatma Görevi

**Durum:** TASK / NOT APPROVED  
**Başlangıç commit'i:** `039912a9282a94c49de22fe43a083e50fb28a299`  
**Branch:** `feature/mai01-d01-r10-independent-review-remediation`  
**Amaç:** R9 bağımsız incelemesinde tespit edilen dokuz bulguyu ve bunların doğurduğu sözleşme çelişkilerini kanıtla kapatmak.  
**Çalışma türü:** Yalnızca dokümantasyon düzeltmesi.  
**Sonuç seçenekleri:** `READY_FOR_INDEPENDENT_REVIEW` veya `REVISION_REQUIRED`.

## 1. Değiştirilemez sınırlar

1. Yalnızca aşağıdaki üç ana belgeyi düzelt ve bir R10 raporu oluştur:
   - `docs/architecture/mai01-trusted-server-and-data-architecture.md`
   - `docs/tasks/mai01-d01-implementation-breakdown.md`
   - `docs/tasks/mai01-d01-design-review-checklist.md`
   - Yeni: `docs/tasks/mai01-d01-r10-independent-review-remediation-report.md`
2. Bu görev dosyasını değiştirme. R8 ve R9 tarihsel raporlarını silme/değiştirme.
3. Kod, SQL migration dosyası, uygulama, test kodu, workflow, Docker, VPS, Cloudflare, Vault, DB, canlı bağlantı veya secret üzerinde işlem yapma. Dokümanlarda SQL/JSON örnekleri düzeltilebilir; bunları çalıştırma.
4. PR açma, merge, main'e push, başka branch'e yazma veya D-02/D-03…D-08 uygulamasına başlama.
5. Önceki raporlardaki PASS iddialarını kanıt olarak kabul etme. Her gereksinimi üç ana belgenin tamamında ara; gerçek metin ve satır/bölüm kanıtı üret.
6. Eksik veya kararsız tasarım kararını kendin varsayarak kapatma. Açık karar olarak işaretle ve uygulama öncesi onay gereğini belirt.
7. D-01 onayı verme. R10 tamamlanması D-01 onayı değildir.

## 2. R10-1 — PDP JWS claim/header sözleşmesi

- Mimari, breakdown ve checklist'teki PDP request/response örneklerini ayrı ayrı doğrula.
- JWS protected header tam olarak `alg=EdDSA`, `kid`, `typ=JWT` içermeli; `kid` payload'a taşınmamalı.
- PDP response payload'ı zorunlu 17 claim'i eksiksiz içermeli: `iss`, `aud`, `jti`, `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource`, `payload_hash`, `policy_version`, `decision`, `reason_code`, `decided_at`, `expires_at`.
- Her örnekte claim sayısı ve header alanları birebir uyuşmalı. Request ve response için farklı JTI/nonce semantiği açık olmalı.
- Request/response binding; tenant, actor, agent, action, resource, payload hash, policy version, audience, issuer, request_id, süre, key status, replay ve idempotency davranışları tanımlanmalı.
- Header örneklerinde `typ=JWT` eksikliği giderilmeli. JSON örneklerinin kendisi geçerli JSON olmalı.

## 3. R10-2 — RFC 8785 / JCS kanonikleştirme doğruluğu

- RFC 8785/JCS açıklamasını standardın gerçek davranışına göre düzelt.
- JCS'nin Unicode NFC normalizasyonu yaptığı, tüm sayılarda bilimsel gösterimi yasakladığı veya JSON `null` değerini stringe dönüştürdüğü gibi yanlış hükümleri kaldır.
- String, sayı, null, object key sıralaması, UTF-8 ve hash girdisi kurallarını JCS ile uyumlu tarif et.
- JCS'nin tek başına uygulama seviyesinde semantik eşitlik/Unicode normalizasyonu sağlamadığını belirt; gerekiyorsa ayrı ve açık bir input validation/normalization katmanı tanımla.
- Aynı canonicalization algoritması PDP payload hash'i, event/request hash'i ve idempotency sözleşmelerinde kullanılıyorsa her birinde açıkça belirt; farklı algoritmalar varsa farkı ve gerekçeyi yaz.
- En az üç örnekle (null, Unicode NFC/NFD farkı, sayısal gösterim) doğru/yanlış davranışı göster; örneklerin JCS'ye uygunluğunu doğrula. Uydurma RFC alıntısı yapma.

## 4. R10-3 — Tenant identity tek-satır invariantı ve FK modeli

- R9'daki `tenant_identity(id UUID PRIMARY KEY)` tasarımının farklı UUID ile ikinci satırı engellemediğini açıkça kabul et ve düzelt.
- Tenant DB başına tam olarak bir kimlik satırını DB seviyesinde güvenceye alan, uygulanabilir ve tutarlı bir invariant tanımla. Örneğin sabit tekil anahtar/check constraint + immutable identity yaklaşımı; alternatif seçilirse gerekçelendir.
- Insert, update, delete, bootstrap, restore, migration ve concurrent initialization davranışlarını tanımla. Sadece uygulama kodu kontrolünü güvenlik garantisi olarak sunma.
- `tenant_id` her tabloda zorunlu mu opsiyonel mi tek bir tutarlı karara bağla. Tenant-scoped tablolar için zorunluysa `tenant_identity(id)` FK'sini ilgili DDL örneklerinde gerçekten göster; opsiyonelse hangi tablolar/niçin açıkça listele.
- Merkezi `tenants(id)` FK'si, merkezi DB credential'ı veya merkezi doğrudan SQL erişimi geri gelmemeli.
- Tenant-local DB identity, müşteri/tenant kimliğinin merkezi kontrol düzlemine bildirilmesi ve tenant-local outbound kanal kimlik doğrulaması birbirine karıştırılmamalı.
- Tenant-local FK veri bütünlüğü sağlar; tenant izolasyonunun tek güvenlik sınırı olarak sunulamaz.

## 5. R10-4 — Rollback ve fail-closed tutarlılığı

- Mimari §9 ve breakdown içindeki D-01.1…D-01.13 rollback satırlarının tamamını yeniden denetle.
- D-01.4 middleware için “tek satırda devre dışı bırakma”, middleware/auth/tenant/PDP/Advisor stop kontrolünü atlama, mock PDP, route disable, audit trigger/REVOKE kaldırma, Vault dev mode/env fallback, test skip, CSP report-only ile korumayı düşürme, yıkıcı DOWN/DROP ve veri/volume silme seçenekleri güvenli rollback olarak sunulamaz.
- Güvenli geri dönüş yalnızca imzalı/önceden doğrulanmış sürüm veya konfigürasyon, uyumlu ve kanıtlanmış migration/restore ya da `NO ROLLBACK — FAIL-CLOSED` olabilir.
- Her görev için precondition, geri dönüş işlemi, veri uyumluluğu, doğrulama, başarısızlık davranışı ve yasak seçenekleri tanımla.
- Mimari ile breakdown rollback tabloları satır satır aynı anlamı taşımalı. Yasak örnekler açıkça `PROHIBITED / YASAK` olarak etiketlenmeli.

## 6. R10-5 — Audit head / hash-chain / WORM ayrımı

- `audit_log`, `audit_head` ve anahtar sözleşmesini tenant-local DB modeline göre baştan sona tutarlı hale getir.
- `audit_head` için eksiksiz şema sözleşmesi ver: tenant-local kimlik ilişkisi, tek satır invariantı, sequence/head hash, timestamps ve constraint'ler.
- Audit yazma atomik işlemini açıkla: transaction, concurrency lock/serialization, önceki head okuma, seq tahsisi, prev_hash/event_hash hesaplama, insert ve head update; rollback/retry/idempotency ve key rotation davranışlarını da kapsa.
- Hash chain + DB REVOKE tek başına WORM veya DBA/root'a karşı değiştirilemezlik değildir. Gerçek WORM altyapısı yoksa bütün `WORM` etiketlerini kaldır; koruma seviyesini doğru isimlendir.
- Harici checkpoint veya imzalı export'un hangi tehdide karşı ne sağladığını ve neyi sağlamadığını açıkla.
- `tenant_audit_signing_key` isimlendirmesi, private/public key sahipliği, tenant-local Vault/HSM/keystore, rotasyon, doğrulama ve merkezi sistem kompromisi senaryosu tüm belgelerde aynı olmalı.
- `RLS_BYPASS_ATTEMPT` gibi eski adlar varsa tenant-per-DB mimarisine uygun hale getir.

## 7. R10-6 — Checklist ve Markdown bütünlüğü

- Checklist'in tüm satırlarını kontrol et; `||` ile başlayan/bozulan tablo satırı sıfır olmalı.
- Her tablo satırı aynı sütun sayısına sahip olmalı.
- Yinelenen kontrol numarası sıfır olmalı; bölüm içi ve bölüm başlığı numaraları tutarlı olmalı.
- R7/R8/R9/R10 referansları tarihsel veya aktif olma durumuna göre doğru olmalı; aktif kabul maddeleri R10'a bağlanmalı.
- Markdown code fence, tablo, başlık hiyerarşisi ve link/path yazımlarını doğrula.
- Checklist'in değerlendirme alanları `NOT REVIEWED` kalmalı. Hermes kendi bağımsız inceleme sonucunu checklist'e PASS olarak yazamaz.

## 8. R10-7 — Üç belge arası sözleşme matrisi

Aşağıdaki konular için mimari / breakdown / checklist arasında madde bazlı tutarlılık matrisi oluştur:
1. PDP JWS header ve 17 payload claim
2. RFC 8785 canonicalization
3. request/response binding ve replay
4. tenant-per-DB ve tenant_identity tek-satır invariantı
5. tenant_id nullability ve FK modeli
6. tenant outbound kanal / merkezi kontrol düzlemi sınırı
7. human_authority + MFA + PDP R09 stop release
8. D-01.1…D-01.13 rollback ve fail-closed
9. audit_head / hash chain / WORM sınırı
10. tenant_audit_signing_key sahipliği/rotasyonu
11. fail-closed ve açık kararlar
12. checklist NOT REVIEWED statüsü

Her satırda üç belgedeki bölüm referansları ve gerçek tutarlılık sonucu olmalı. Yalnızca arama sonucu veya dosya adı yeterli kanıt değildir.

## 9. R10-8 — R10 kanıt raporu

Yeni rapor şunları içermeli:
- başlangıç SHA, teslim commit SHA, branch, çalışma ağacı durumu;
- değişen dosyaların listesi;
- R9 bağımsız incelemesindeki dokuz bulgunun her biri için eski ifade/konum → düzeltme → yeni konum → kanıt;
- R10-1…R10-7 kabul matrisi;
- PDP request/response tam örnekleri ve claim sayım tablosu;
- JCS doğru davranış örnekleri ve standarda dayalı açıklama;
- tenant_identity tek satır invariantı, tenant_id nullability ve tüm tenant FK envanteri;
- 13 rollback görevinin tam matrisi;
- audit_head/hash-chain/WORM/key ownership doğrulaması;
- üç belge arası tutarlılık matrisi;
- Markdown ve duplicate-number doğrulaması;
- kalan açık kararlar, varsayımlar ve engeller;
- checklist'in NOT REVIEWED kaldığının açık beyanı.

Rapor, yalnızca grep/search sonucu üzerinden PASS iddiası kuramaz. Her kabul ölçütünde gerçek bölüm ve metin kanıtı olmalı. Bir ölçüt tam kapanmıyorsa PASS değil FAIL/OPEN yazılmalı.

## 10. Teslim ve durdurma koşulları

- Dört izinli dosya dışında değişiklik yapma.
- Her düzeltmeyi `feature/mai01-d01-r10-independent-review-remediation` branch'inde commit et.
- Çalışma ağacının temizliğini ve diff kapsamını doğrula.
- R10-1…R10-8 için kanıt matrisi sun.
- Herhangi bir güvenlik sözleşmesi çözülemiyorsa uydurma çözüm üretme; `REVISION_REQUIRED` ile dur.
- Son durum yalnızca `READY_FOR_INDEPENDENT_REVIEW` veya `REVISION_REQUIRED` olabilir.
- `READY_FOR_INDEPENDENT_REVIEW`, D-01 tasarım onayı değildir; D-02 yetkisi vermez.
