# MAI-01 D-01-R6 — Son Artık Çelişkilerin Giderilmesi Görevi

**Repo:** `abektas/mobi-ai-business-center`  
**Base:** `feature/mai01-d01-r5-final-consistency`  
**Çalışma dalı:** `feature/mai01-d01-r6-final-consistency`  
**Görev türü:** Yalnızca belge/tasarım tutarlılığı düzeltmesi  
**Başlangıç durumu:** D-01 tasarım onaylı değildir. D-02 uygulama izni yoktur.

## 1. Amaç ve sınır

R5 bağımsız incelemesinde ana mimari, implementation breakdown ve checklist içinde kalan çelişkileri kapat. Yeni mimari karar veya yetki üretme; mevcut MAI-01 kararlarını ve aşağıdaki altı temel sözleşmeyi tüm D-01 belgelerinde aynı ve normatif biçimde uygula.

Bu görev, R5'in başarısız kalan maddelerine odaklıdır. Belgeyi yalnızca arama-değiştir yöntemiyle düzeltme; her eşleşmenin bağlamını okuyup doğru anlamı koru. Çelişkiyi başka bir bölüme taşımak kabul edilmez.

## 2. Zorunlu düzeltmeler

### R6-1 — Tenant izolasyonu: tenant başına DB, merkezi doğrudan erişim yok

- Tenant başına ayrı PostgreSQL instance/cluster, tenant veri güven sınırıdır.
- Merkezi Business Center kontrol düzlemi tenant DB'ye doğrudan bağlanamaz; tenant DB credential, connection string veya bunlara erişim sağlayan secret referansını tutamaz.
- Tenant ortamı yalnızca izinli metadata/telemetriyi, tenant tarafından başlatılan doğrulanmış outbound mTLS/WebSocket veya eşdeğer güvenli kanal üzerinden merkeze gönderir.
- RLS, `current_setting`, `SET LOCAL` ve benzeri session context yöntemleri tenant izolasyonunun güven sınırı değildir. Normatif belgelerde tenant güvenlik kontrolü olarak sunulamaz.
- Aşağıdaki eski hükümler dahil tüm D-01 belgelerini düzelt:
  - Mimari §2.1'de tenant DB için RLS güven sınırı ifadesi.
  - Mimari §5.2'de `Tenant DB (RLS)` akışı.
  - Implementation breakdown D-01.6'da `RLS Zorunlu` başlığı ve RLS otomatik filtreleme kabul ölçütleri.
  - Checklist §8.6'da RLS bypass'ı tenant izolasyonunun ana negatif testi gibi tanımlayan ifade.
- Checklist'teki testleri tenant DB/tenant API sınırını, tenantlar arası erişim yokluğunu ve merkezi DB credential yokluğunu doğrulayacak şekilde değiştir.
- Backup/restore, background job, support access, pool ve onboarding hükümleri tenant-local güven sınırıyla uyumlu olmalıdır.

### R6-2 — PDP tek ve zorunlu EdDSA claim sözleşmesi

- PDP karar imzası EdDSA/Ed25519 olmalıdır; HS256 veya başka algoritmayla çelişen normatif tanım kalmamalıdır.
- Request signing, PDP decision signing, agent event signing ve tenant audit export signing ayrı anahtar amaçlarıdır.
- PDP imzalı kararında şu claim'lerin tümü zorunludur: `iss`, `aud`, `kid`, `jti`, `request_id`, `tenant_id`, `actor_id`, `actor_type`, `agent_id`, `agent_manifest_hash`, `action`, `resource`, `payload_hash`, `policy_version`, `decision`, `reason_code`, `decided_at`, `expires_at`.
- Checklist §1.6 ve uygulama planındaki tüm doğrulama adımları aynı listeyi kullanmalıdır. Eski `issued_at` alanı, `decided_at` yerine geçemez; ek alan olarak kullanılacaksa bunun anlamı açıkça ayrılmalıdır.
- İstek ve karar; tenant, actor, agent, manifest hash, action, resource, payload hash, request ID ve policy version açısından birebir eşleştirilmelidir.
- Canonical serialization, header alg pinning, issuer/audience, expiry, revocation, replay ve idempotency doğrulamaları normatif ve test edilebilir biçimde belirtilmelidir.
- `payload_hash` doğrudan işlenecek kanonik istek payload'ından hesaplanmalı; hangi byte/serialization girdisinin hash'lendiği açık olmalıdır.

### R6-3 — Danışman stop kaldırma: yalnızca yetkili gerçek insan

- Stop yalnızca önceden kayıtlı `human_authority` sahibi gerçek kişi tarafından; tenant, kapsam, işlem türü, geçerlilik, iptal, MFA/fresh-auth, tek kullanımlık/süreli onay ve PDP R09 imzalı ALLOW koşullarıyla kaldırılabilir.
- `owner` rolü, Yönetici ajanı, operator, ajan veya servis hesabı tek başına stop kaldıramaz. Owner onayı human_authority kaydı yerine geçmez.
- Mimari §3.2'deki owner onayı + PDP R09 hükmü ve ilişkili bütün eski ifadeler kaldırılmalı; doğru sözleşmeyle değiştirilmelidir.
- Kimlik, yetki, PDP veya audit doğrulaması yapılamazsa stop aktif kalmalıdır.

### R6-4 — Güvenlik kapılarını koruyan rollback

- Üretim rollback'i auth, PDP, Advisor stop, approval, audit, middleware, imza doğrulaması veya tenant izolasyonunu devre dışı bırakamaz.
- `DROP TABLE`, `DROP SCHEMA`, `TRUNCATE`, veri/volume silme ve `docker-compose down -v` üretim rollback yöntemi değildir.
- D-01.2'deki `DROP TABLE` sıfırlama örneği kaldırılmalı veya yalnızca açıkça yasak örnek olarak işaretlenmelidir.
- D-01.4'te middleware zincirini tek satırla devre dışı bırakan rollback açıklaması kaldırılmalıdır.
- Genel rollback tablosundaki middleware sırasını yorum satırına alma, mock PDP'ye geçme, testleri atlama ve audit lock kaldırma seçenekleri silinmelidir.
- Güvenli geri dönüş yalnızca uyumlu sürüm geri alma, expand/contract, doğrulanmış backup/restore ve fail-closed DEGRADED_MODE üzerinden tanımlanmalıdır.
- Güvenlik doğrulaması yapılamıyorsa işlem durur; fail-open fallback yoktur.

### R6-5 — Anahtar amaçları, algoritma ve sahiplik

- Ajan private key yalnızca ilgili tenant ortamının güvenli secret store/HSM/Vault'unda tutulur; DB'ye veya merkezi kontrol düzlemine aktarılmaz.
- Agent registry yalnızca public key ve gerekli tenant/agent bağlamı, key ID, izinli event türleri, geçerlilik ve revoke metadata'sını tutar.
- PDP decision, API request, agent event ve tenant audit export anahtarları birbirinden ayrıdır.
- Her anahtar için owner, saklama yeri, kullanım amacı, algoritma, doğrulama tarafı, rotasyon/revoke akışı belgeler arasında tutarlı olmalıdır. Daha önce karara bağlanmamış rotasyon süresi açık karar olarak işaretlenmelidir.
- Private key'in DB'de tutulduğunu veya merkezi anahtarın tenant imzası yerine geçtiğini düşündüren hiçbir normatif ifade kalmamalıdır.

### R6-6 — Audit zinciri ve export anahtarı

- Audit append tek atomik transaction'dır: tenant head lock; mevcut head'den seq üretimi; prev_hash=mevcut head_hash; canonical event_hash hesaplama; event insert; aynı transaction'da head_hash=event_hash ve seq güncelleme; commit.
- Concurrent append, retry, duplicate/idempotency ve rollback davranışı açık olmalıdır. BIGSERIAL tahsis sırası commit sırası kabul edilmemelidir.
- Hash chain tek başına WORM/immutable storage değildir.
- Export/checkpoint yalnızca tenant kontrolündeki ve merkezi kontrol düzleminden bağımsız tenant audit signing key ile imzalanır.
- Mimari §10 E4'teki kontrol düzlemi anahtarıyla export imzalama hükmü kaldırılmalı ve §6.2 ile aynı sözleşmeye bağlanmalıdır.
- Rejected/denied girişimler audit'e alınır; audit altyapısı yoksa güvenlik kapısı sessizce kapatılamaz.
- WORM saklama gereksinimi varsa ayrı, açık bir storage/retention kontrolü olarak tanımlanmalı; hash chain ile karıştırılmamalıdır.

## 3. Belge kapsamı

Öncelikle aşağıdakileri incele ve gerekenleri güncelle:

- `docs/architecture/mai01-trusted-server-and-data-architecture.md`
- `docs/tasks/mai01-d01-implementation-breakdown.md`
- `docs/tasks/mai01-d01-design-review-checklist.md`
- `docs/tasks/mai01-d01-r5-final-consistency-report.md`
- D-01 kapsamındaki integration architecture, threat model, platform architecture ve R1–R4 görev/rapor belgeleri.

Yalnızca gerekli D-01 tutarlılık düzeltmelerini yap. Onaylanmamış `PROPOSAL` statülerini onaylı karara dönüştürme. Başka karar veya yetki alanlarını genişletme.

## 4. Çalışma yöntemi ve kanıt

1. R5 dalındaki dosyaları ve ilgili D-01 belgelerini oku.
2. R5 bağımsız inceleme bulgularını R6-1…R6-6 izlenebilirlik matrisi olarak kaydet.
3. Normatif belgeleri düzelt; mimari, implementation breakdown ve checklist'i karşılaştır.
4. D-01 belgelerinin tamamında şu terimleri bağlamıyla tara: RLS, current_setting, SET LOCAL, Tenant DB (RLS), HS256, issued_at, policy_version, payload_hash, owner approval/release, human_authority, DROP TABLE, DROP SCHEMA, TRUNCATE, down -v, mock PDP, middleware disable/bypass, audit lock removal, WORM, control-plane signing key, tenant audit key.
5. Her arama eşleşmesini incele. Yasaklı bir komut yalnızca açıkça YASAK ÖRNEK olarak bulunabilir; uygulanabilir talimat olarak kalamaz.
6. Checklist commit diff içinde değişmelidir ve statüsü **NOT REVIEWED** kalmalıdır.
7. R5 raporundaki yanlış PASS iddialarını düzelt veya R6 raporunda açıkça geri çek. Rapor eski R5 sonuçlarını doğrulanmış kabul etmemelidir.
8. Yalnızca R6 dalına commit gönder.

## 5. Teslim

Yeni rapor oluştur:

`docs/tasks/mai01-d01-r6-final-consistency-report.md`

Raporda şunlar bulunmalı:
- Commit SHA, branch ve base.
- Değiştirilen dosyaların tam listesi.
- R6-1…R6-6 eski hüküm → yeni hüküm → dosya/bölüm → diff/arama kanıtı matrisi.
- Checklist diff kanıtı ve NOT REVIEWED statüsü.
- D-01 belgelerinde yapılan arama terimleri, eşleşme bağlamları ve sonuçlar.
- Çözülmemiş bulgular ve açık kararlar.
- Kod/SQL/migration/altyapı/deployment/live işlem yapılmadığı beyanı.
- Sonuç yalnızca `READY_FOR_INDEPENDENT_REVIEW` veya `REVISION_REQUIRED`.

## 6. Kesin yasaklar

- Uygulama kodu, SQL, migration veya test altyapısı yazma/değiştirme.
- DB, Vault, sunucu, Cloudflare, ağ, deployment veya canlı müşteri sistemine dokunma.
- D-02 Gerçek Kimlik/Oturum uygulamasını başlatma.
- PR açma, merge etme, main/default branch'e push yapma.
- D-01'i APPROVED ilan etme.
- Checklist'i REVIEWED/PASS/APPROVED yapma.
- PROPOSAL kararlarını onaylı hale getirme.

## 7. Kabul ölçütleri

R6 yalnızca R6-1…R6-6'nın tamamı tüm ilgili D-01 belgelerinde tutarlıysa, checklist gerçek diff'te değişmiş ve NOT REVIEWED kalmışsa, rapor diff ve bağlam kanıtı içeriyorsa ve hiçbir uygulama/altyapı işlemi yapılmamışsa `READY_FOR_INDEPENDENT_REVIEW` olabilir.

Herhangi bir normatif çelişki veya kanıt eksikliği kalırsa sonuç `REVISION_REQUIRED` olmalıdır.

**R6 tamamlanması D-01 tasarım onayı veya D-02 uygulama izni değildir.**
