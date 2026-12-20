# BC-SaaS-P0 — Birleşik Tutarlılık Düzeltmesi ve Bağımsız İnceleme Hazırlığı

**Durum:** READY_FOR_HERMES  
**Öncelik:** P0 — P0-H kapanış ön koşulu  
**Repo:** `abektas/mobi-ai-business-center`  
**Dal:** `feature/business-center-saas-product-plan`  
**Başlangıç referansı:** `6003db3c1cb535e4f6df8551448bea2e4b59a00c`  
**Çalışma türü:** Dokümantasyon, kanıt doğrulama ve bağımsız inceleme koordinasyonu  
**Uygulama izni:** YOK

## 1. Amaç

Önceki P0 gap-closure teslimatındaki tüm açık noktaları tek görev kapsamında ele al:
1. Dosya envanteri ve rapor sayısı tutarsızlığını gerçek Git ağacı üzerinden çöz.
2. P0-G kimlik mimarisi analizini karar verilebilir seviyeye getir.
3. P0-D ve diğer P0 belgelerinin kabul kriterleri ile kanıt bağlarını çapraz denetle.
4. P0-H için bağımsız inceleme paketini hazırla ve ayrı, yetkili bir inceleyiciye inceleme talebini ilet.
5. İnceleme gerçekten tamamlanmadan P0-H'yi kapatma.

Bu görev birleştirilmiş çalışma görevidir; tek başına insan kararı, ADR kabulü veya uygulama yetkisi vermez.

## 2. Başlangıç ve kapsam doğrulaması

Önce belirtilen commit ve dalı doğrula. Çalışma ağacını ve commit farkını incele. Aşağıdaki dosyaları ve ilişkili P0 belgelerini oku:
- `docs/tasks/business-center-saas-task-register.md`
- `docs/architecture/business-center-saas-p0-progress-report.md`
- `docs/architecture/business-center-saas-p0-integrated-readiness-review.md`
- `docs/architecture/mobi-ai-internal-hermes-permission-and-operating-matrix.md`
- `docs/architecture/customer-data-retention-and-communication-permissions.md`
- `docs/architecture/business-center-identity-options-and-adr-resolution.md`
- `docs/architecture/mai01-workers-signed-command-and-approval-protocol.md`
- `docs/architecture/mai01-workers-source-provenance-audit.md`

### 2.1 Dosya sayısı tutarsızlığı

Task register'daki 37 dosya ve entegre inceleme raporundaki 44 dosya ifadelerini tahminle uzlaştırma.
- İlgili commit'teki gerçek dosya ağacını ve görev kayıt defterinin sayım kapsamını belirle.
- “Dosya” sayısının tüm repo dosyaları mı, P0 teslimat dosyaları mı, yoksa mimari/görev belgeleri mi olduğunu açıkça tanımla.
- Aynı kapsam ve sayım kuralını kullanarak görev kayıt defteri, ilerleme raporu ve entegre inceleme raporundaki sayıları eşitle.
- Her sayıyı dosya yolu listesi veya tekrarlanabilir envanter kanıtıyla destekle.
- Sayıların kapsamı farklıysa tek sayıya zorlamak yerine her birini açıkça adlandır.
- Değişen dosyalar için D-01/D-01.1 etkilenmediğini path/diff kanıtıyla doğrula.

## 3. P0-G — Kimlik ve oturum mimarisini karar verilebilir hale getir

Mevcut üç seçeneği derinleştir:
1. ADR-002: müşteri OIDC birincil, kontrollü yerel hesap yedek.
2. Merkezi SaaS kimlik sağlayıcısı / broker.
3. Hibrit federasyon.

Her seçenek için somut akış ve tehdit analizi hazırla. En az şu konuları kapsa:
- müşteri kullanıcıları ile Mobi AI personelinin kimlik alanlarının ayrılması;
- tenant üyeliği ve tenant/account linking doğrulaması;
- IdP issuer, audience, subject ve client kimlikleri;
- access token / ID token doğrulaması, imza algoritması ve JWKS/key rotation;
- MFA sorumluluğu, enforcement ve step-up authentication;
- session cookie/token bağlama, ömür, yenileme ve idle/absolute timeout;
- logout, global revoke, kullanıcının tenant'tan çıkarılması ve oturum sonlandırma;
- hesap kurtarma, break-glass ve yerel yedek hesabın kontrolü;
- davet, ilk kayıt, hesap birleştirme ve tenant değiştirme;
- Mobi AI destek erişimi ve müşteri verisine erişim sınırı;
- audit olayları, başarısız giriş/rate limit ve anomali yönetimi;
- IdP kesintisi, sertifika/anahtar rotasyonu ve felaket kurtarma.

Teslimatta:
- Her seçenek için sequence diagram veya adım adım auth akışı;
- güvenlik/operasyon/uyumluluk/karmaşıklık karşılaştırma matrisi;
- tehditler, kötüye kullanım senaryoları ve azaltımlar;
- açık kararlar, karar sahibi, kararın etkilediği ADR ve bağımlı P1 işleri;
- önerilen seçenek ve gerekçesi (yalnızca öneri statüsünde).

**Kesin sınır:** ADR-002 veya başka bir ADR'yi ACCEPTED yapma. Karar statüsü `PROPOSED — HUMAN DECISION REQUIRED` olarak kalmalı. Yetkili insanın seçmesi gereken açık soruları tek tek listele. Seçim yapılmış gibi P1 kimlik uygulamasını başlatma.

## 4. P0-A / P0-E / P0-F / P0-D çapraz denetimi

Dört teslimatın kendi iç tutarlılığını ve birbiriyle uyumunu kontrol et:
- Rol × görev × araç × veri × tenant × bütçe × onay × audit matrisi.
- Danışman stop'unun Yönetici, uzman ajan veya müşteri tarafından kaldırılamaması; yalnızca önceden yetkilendirilmiş insanın tanımlı reversal süreci.
- Veri sınıfları, veri yerleşimi, saklama ve silme/hold kararları.
- CRM iletişim grant/revoke ve iptal sonrası kuyruk davranışı.
- İmzalı talimat, tenant/action/payload bağlama, TTL, nonce, replay/idempotency.
- REQUIRE_APPROVAL tek kullanımlı onayı ve yürütme öncesi yerel PDP yeniden değerlendirmesi.
- Offline/reconnect durumunda süresi dolmuş veya iptal edilmiş talimat/onayın asla otomatik yürütülmemesi.
- Telemetry/summary allowlist, redaction ve egress sınırları.

Çelişkileri sessizce düzeltme; bulgu, etkilenen belgeler, risk, önerilen düzeltme ve karar gereksinimi ile kaydet. Hukuki saklama süresi veya sözleşmesel SLA uydurma.

## 5. P0-H bağımsız inceleme

Hermes'in kendi yaptığı kontrol bağımsız inceleme değildir.

- Bağımsız incelemeyi yapacak kişinin/ajanın önceki dokümantasyon yazımına katılmamış, ayrı yetkili ve uygun mimari/güvenlik inceleme yetkinliğine sahip olması gerekir.
- Hermes, inceleme paketini hazırlar: kapsam, commit SHA, dosya envanteri, değişiklik özeti, P0 kabul kriterleri, kanıt bağlantıları, açık kararlar, riskler ve inceleme kontrol listesi.
- Organizasyonda uygun ayrı inceleyici/iş akışı varsa inceleme talebini ona yönlendir. Yoksa inceleyici atanmasını bekleyen açık bir görev/rapor oluştur; inceleme yapılmış gibi işaretleme.
- İnceleyiciye özellikle P0-D kaynak provenance ve CI kanıtlarını bağımsız doğrulat. Kaynak kod clone/erişim engeli varsa bunu açıkça BLOCKED/NOT VERIFIED tut.
- İnceleyici PASS vermeden veya gerekli insan kararları alınmadan P0-H `BLOCKED` kalır.
- Kendi raporunu, kendi testini veya aynı Hermes oturumunun kontrolünü “independent review” diye sunma.

## 6. Değişmez sınırlar

- MAI-01 müşteri tarafı PDP tek politika otoritesidir; Cloudflare yalnızca bağlantı/erişim katmanıdır.
- Danışman stop bağımsız güvenlik kontrolüdür.
- Tenant izolasyonu zorunludur; tenantlar arası veri/hafıza erişimi yoktur.
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP/OAuth tokenları müşteri ortamında kalır.
- Merkezi SaaS'a yalnızca izinli asgari metadata ve güvenli sonuç özeti aktarılır.
- Business Center genel amaçlı terminal, shell veya uzaktan komut paneli değildir.
- Müşteri teknik ajan, model, politika, entegrasyon veya Hermes yapılandırması değiştiremez.
- Görsel/Office konsepti bu görev kapsamı dışındadır; daha sonra verilecek kullanıcı görselleri beklenir.

## 7. Kesinlikle yapılmayacaklar

- Uygulama kodu, SQL, migration, altyapı, deployment veya canlı müşteri bağlantısı.
- Gerçek token/secret kullanımı veya uzaktan komut.
- D-01/D-01.1 dosyaları, kararları, testleri veya dallarına dokunmak; D-01.2 başlatmak.
- ADR kabulü veya insan kararı gerektiren konuları kesinleştirmek.
- P1–P5 uygulamasını başlatmak.
- P0-H'yi self-review ile kapatmak.
- PR açmak, merge etmek veya main dalını değiştirmek.

## 8. Teslimatlar

1. Dosya envanteri/sayım uzlaştırma raporu.
2. Güncellenmiş P0-G seçenek analizi ve karar günlüğü.
3. P0-A/D/E/F çapraz tutarlılık denetimi ve düzeltme kayıtları.
4. Güncellenmiş task register, P0 progress report ve integrated readiness review.
5. P0-H bağımsız inceleme paketi ve ayrı inceleyiciye yönlendirme kaydı (atanmışsa).
6. Kalan açık insan kararları, blocker'lar ve P1–P5 bağımlılık listesi.

Yeni belgelerin başında `DRAFT — NOT APPROVED FOR IMPLEMENTATION` yazmalı. Her iddia kaynak/kanıt ile ilişkilendirilmeli; doğrulanmayanlar `NOT VERIFIED` olmalı.

## 9. Doğrulama ve teslim raporu

- Tüm belgeler arası link/path kontrolü yap.
- Sayım metodunu ve dosya listesini doğrula.
- P0 kabul kriterlerini `PASS / PARTIAL / GAP / BLOCKED` olarak kanıtla.
- Değişiklik diff'inde D-01/D-01.1 dosyalarının yer almadığını doğrula.
- Yalnızca bu dalda commit/push yap.
- Commit SHA, dosya listesi, sayım sonucu, P0-G karar bekleyen sorular, bağımsız inceleme atama/durum bilgisi ve kalan blocker'ları raporla.
- İnceleme atanmamış veya tamamlanmamışsa bunu açıkça belirt.

## 10. Bitiş kriteri

Dokümantasyon ve tutarlılık düzeltmeleri tamamlanırsa durum:
`DOCUMENTATION_RECONCILED — INDEPENDENT REVIEW PENDING`

Bağımsız inceleme ayrı yetkili inceleyici tarafından tamamlanıp gerekli insan kararları verilene kadar P0-H:
`BLOCKED`

Bu görev hiçbir koşulda tek başına P0-H kapanışı veya uygulama izni oluşturmaz.
