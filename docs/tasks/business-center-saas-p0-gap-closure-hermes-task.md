# BC-SaaS-P0-GAP-CLOSURE — Hermes Görevi

**Durum:** READY_FOR_HERMES_DOCUMENTATION_ONLY  
**Öncelik:** P0 — P0-H kapanış ön koşulları  
**Repo:** `abektas/mobi-ai-business-center`  
**Dal:** `feature/business-center-saas-product-plan`  
**Görev türü:** Mimari / güvenlik / ürün sözleşmesi dokümantasyonu  
**Uygulama izni:** YOK

## 1. Amaç

P0-H denetiminde açık kalan P0-A, P0-E, P0-F, P0-G ve P0-D kabul kriterlerini dokümantasyon seviyesinde somutlaştır. Her belirsizliği, öneriyi, kararı ve insan onayı gerektiren konuyu birbirinden ayır. P0-H'yi bu görev sonunda otomatik olarak kapatma.

Başlangıç noktası:
- `docs/tasks/business-center-saas-task-register.md`
- `docs/architecture/business-center-saas-p0-integrated-readiness-review.md`
- `docs/architecture/business-center-saas-p0-progress-report.md`
- `docs/architecture/mobi-ai-internal-hermes-operating-model.md`
- `docs/architecture/mobi-ai-management-console-spec.md`
- `docs/architecture/customer-relations-agent-contract.md`
- `docs/architecture/customer-relations-memory-and-data-boundary.md`
- `docs/architecture/customer-request-lifecycle.md`
- `docs/architecture/business-center-two-zone-access-model.md`
- `docs/architecture/business-center-identity-and-session-model.md`
- `docs/architecture/mai01-workers-business-center-integration.md`
- `docs/architecture/mai01-workers-source-provenance-audit.md`

## 2. İş paketleri

### A. P0-A + P0-E — İç Hermes yetki ve işletim matrisi

Beş rolü ayrı ayrı ele al:
1. Yönetici Hermes
2. Danışman Hermes
3. Ürün ve Yazılım Hermes
4. Operasyon Hermes
5. Araştırma ve İş Geliştirme Hermes

Her rol için doldurulmuş bir matris üret:
- görev ve sorumluluk;
- izin verilen / yasak araçlar;
- erişebileceği veri sınıfları ve tenant kapsamı;
- bütçe ve harcama sınırları;
- insan onayı gerektiren eylemler;
- audit kayıtları ve kanıt;
- escalation / hata / erişim reddi davranışı;
- görev devri ve tamamlanma kriterleri.

Danışman stop kuralı normatif ve açık olmalı:
- Danışman stop'u Yönetici, uzman ajan veya müşteri tarafından kaldırılamaz.
- Stop kaldırma yalnızca önceden yetkilendirilmiş insan tarafından, tanımlı kapsam ve audit kaydıyla yapılabilir.
- Yönetici politika oluşturamaz, genişletemez veya tek başına Danışman stop'unu geçersiz kılamaz.
- Danışman kendi stop kararını tek başına onaylayıp kaldıramaz.

İşletim akışlarını; görev atama, onay kuyruğu, stop/escalation, release onayı, olay yönetimi ve insan devri için tanımla. KPI'ları ölçüm tanımı ve veri kaynağıyla belirt; ölçülemeyen KPI'ı uygulanabilir kabul kriteri gibi sunma.

### B. P0-F — Veri sınıflandırma, saklama ve iletişim yetkisi

- Sabit iki yıllık saklama süresini onaylanmış karar gibi kullanma.
- Veri sınıflarını, amaçlarını, veri sahibini, erişim sınırını, saklama/silme/hold seçeneklerini ve hukuki/sözleşmesel onay ihtiyacını tabloya dök.
- Saklama sürelerini `PENDING_HUMAN_LEGAL_APPROVAL` olarak işaretle; süre uydurma veya hukuki uygunluk iddiasında bulunma.
- CRM ajanı iletişim iznini yapılandırılmış bir yetki kaydı olarak tanımla: tenant, yetkili kişi, kanal, doğrulanmış alıcı/allowlist, konu, amaç, sıklık/rate limit, başlangıç-bitiş, kapsam, grant/revoke zamanı ve audit referansı.
- İzin iptalinin mevcut kuyrukta, planlanmış ve devam eden iletişimde nasıl uygulanacağını belirt. İptalden sonra yeni iletişim başlatılmamalı.
- Fiyat, sözleşme, ticari taahhüt, harcama, veri paylaşımı, erişim yetkisi ve kritik müşteri iletişimi için yetkili insan onayı sınırlarını koru.

### C. P0-G — İki alanlı SaaS kimlik seçenekleri ve ADR çözümlemesi

Aşağıdaki seçenekleri karşılaştır:
1. ADR-002 yaklaşımı: müşteri OIDC birincil, kontrollü yerel hesap yedek;
2. merkezi SaaS kimlik sağlayıcısı / broker;
3. hibrit federasyon.

Her seçenek için güvenlik, MFA sahipliği, tenant/account linking, personel-müşteri ayrımı, token issuer/audience, session binding, recovery, logout/revocation, operasyonel karmaşıklık ve geçiş etkisini değerlendir.

- Yetkili insan kararı olmadan ADR-002 veya başka ADR'yi ACCEPTED yapma.
- Önceki kararla çelişki varsa açıkça göster; varsayılanı değiştirme.
- Öneri sunabilirsin, fakat karar statüsünü `PROPOSED — HUMAN DECISION REQUIRED` tut.
- Uygulama ve sağlayıcı seçimi yapma.

### D. P0-D — MAI-01 / Workers entegrasyon protokolü

Normatif dokümantasyon hazırla; en az şunları kapsa:
- talimat imzası, algoritma/anahtar kimliği, anahtar rotasyonu ve iptal;
- tenant, agent, task, action ve payload hash bağlama;
- TTL, nonce, replay store ve idempotency;
- REQUIRE_APPROVAL için kapsamlı, tek kullanımlık onay kaydı; yetkili insan kimliği ve politika sürümü;
- yürütme öncesi müşteri tarafı PDP'nin yeniden değerlendirilmesi ve Danışman stop kontrolü;
- olay sıra numarası, duplicate/gap recovery ve audit korelasyonu;
- offline queue, reconnect ve expiry davranışı;
- expired veya revoke edilmiş talimat/onayların reconnect sonrasında hiçbir koşulda otomatik çalışmaması;
- güvenli telemetry/summary allowlist, boyut/format sınırları, redaction ve egress test gereksinimleri.

Kaynak kodun varlığını, main/release durumunu veya CI başarısını yeniden doğrulamadan iddia etme. Mevcut kaynak provenance belgesindeki doğrulanmış ve doğrulanmamış alanları koru. Bu görev kod entegrasyonu değildir.

## 3. Değişmez güvenlik ve ürün sınırları

- MAI-01 müşteri tarafı PDP tek politika otoritesidir; Cloudflare yalnızca bağlantı/erişim katmanıdır.
- Danışman stop'u bağımsız güvenlik kontrolüdür.
- Tenant izolasyonu zorunludur; tenantlar arası hafıza/veri erişimi yoktur.
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP/OAuth tokenları müşteri ortamında kalır.
- Merkezi SaaS'a yalnızca açıkça izin verilmiş asgari metadata ve güvenli sonuç özeti aktarılır.
- Business Center genel amaçlı terminal, shell veya uzaktan komut paneli değildir.
- Müşteri teknik ajan, model, politika, entegrasyon veya Hermes yapılandırması değiştiremez.
- P1–P5 uygulama görevleri bu dokümantasyon göreviyle başlatılamaz.

## 4. Kesinlikle yapılmayacaklar

- Uygulama kodu, SQL, migration, altyapı veya deployment değişikliği.
- Canlı müşteri bağlantısı, gerçek token/secret kullanımı veya uzaktan komut.
- D-01 / D-01.1 dosyalarına, kararlarına, testlerine veya dallarına dokunmak.
- D-01.2 başlatmak.
- ADR'leri ACCEPTED yapmak veya insan kararı gerektiren ürün/güvenlik kararlarını kesinleştirmek.
- P0-H'yi self-review ile kapatmak; bağımsız inceleme yapılmış gibi göstermek.
- PR açmak, merge etmek veya main dalını değiştirmek.

## 5. Teslimatlar

1. `docs/architecture/mobi-ai-internal-hermes-permission-and-operating-matrix.md`
2. `docs/architecture/customer-data-retention-and-communication-permissions.md`
3. `docs/architecture/business-center-identity-options-and-adr-resolution.md`
4. `docs/architecture/mai01-workers-signed-command-and-approval-protocol.md`
5. Görev kayıt defteri ve P0 ilerleme raporunda yalnızca kanıtlanmış teslimat durumlarını güncelle.
6. P0-H entegre hazırlık raporuna kalan açık kararları, bağımlılıkları ve bağımsız inceleme gereğini ekle.

Her belge başında `DRAFT — NOT APPROVED FOR IMPLEMENTATION` ibaresi yer almalı. İnsan kararı gereken maddeler ayrı bir karar günlüğünde; seçenek, öneri, etki, risk ve karar sahibi ile listelenmeli.

## 6. Doğrulama ve raporlama

- Mevcut belgelerle çelişki taraması yap; çelişkiyi sessizce çözme.
- Her kabul kriterini `PASS / PARTIAL / GAP / BLOCKED` ve kanıt bağlantısıyla değerlendir.
- Bilinmeyenleri açıkça `NOT VERIFIED` yaz.
- Dosyaları ve görev kayıt defterini güncelle; değişiklikleri yalnızca bu dalda commit/push et.
- Commit SHA, değişen dosyalar, doğrulama sonuçları ve kalan insan kararlarını raporla.
- PR/merge yok.

## 7. Bitiş kriteri

Dokümantasyon teslimatları tamamlanıp kendi tutarlılık denetiminden geçtiğinde bu görev `DOCUMENTATION_DELIVERED — INDEPENDENT REVIEW REQUIRED` olarak raporlanabilir. Bu durum P0-H kapanışı, ADR kabulü veya uygulama izni anlamına gelmez. P0-H, ayrı yetkili bağımsız mimari/güvenlik incelemesi ve insan kararları tamamlanana kadar `BLOCKED` kalır.
