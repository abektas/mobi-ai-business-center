# P0 Zorunlu Teknik Düzeltmeler ve Kanıt Teslim Görevi

**Repo:** `abektas/mobi-ai-business-center`  
**Dal:** `feature/business-center-saas-product-plan`  
**Öncelik:** BLOCKER — P0-H açık kalacak  
**Görev türü:** Teknik/dokümantasyon düzeltmesi ve kanıt üretimi  
**Başlangıç referansı:** mevcut dal HEAD'i; önce gerçek HEAD'i ve çalışma ağacını kaydet.

## Amaç

Teknik masa başı incelemesinde bulunan zorunlu eksikleri düzelt, her düzeltmeyi tekrarlanabilir kanıtla doğrula ve raporla. Yalnızca yetki dahilindeki teknik düzeltmeleri yap. İnsan kararı gerektiren konuları çözülmüş gibi göstermeden açık karar maddesi olarak bırak.

## A. Envanter betiğini fail-closed düzelt

Dosya: `docs/scripts/count_p0_inventory.sh`

1. `set -euo pipefail` korunsun.
2. Verilen BASE ve TARGET commitlerinin ikisinin de mevcut commit olduğunu `git cat-file -e "$REF^{commit}"` ile doğrula; yoksa sıfır olmayan kodla dur.
3. D-01 diff kontrolünde `git diff ... | grep ... || true` kullanma. Diff komutunun hata kodunu koru; diff çıktısını önce güvenli biçimde değişkene/alana al, ardından D-01 yollarını kontrol et. Diff hatası hiçbir koşulda “değişiklik yok” sayılmamalı.
4. Hedef commitin tüm ağaç envanterini oluştur. A/B/C açık listelerinin benzersiz olduğunu, her yolun committe bulunduğunu, beklenen sayıları ve toplamı kontrol et. Ek olarak ilgili klasörlerdeki kapsama girmeyen dosyaları raporla; sessizce dışarıda bırakma.
5. Scope A/B/C listelerinin kendi içindeki yinelenen yolları reddet. Sayımda boş listeyi 1 satır sayma hatası olmasın.
6. Regex açıklamasını sabit/yanıltıcı “şu an kesin 36” gibi ifadeler yerine seçilen committe gerçekten hesaplanan sonuçtan üret. Regex sayısı ana envanter sayımı yerine kullanılmasın.
7. D-01/D-01.1 koruması: başlangıç referansı `6003db3c1cb535e4f6df8551448bea2e4b59a00c` geçerli değilse dur. Bu referanstan hedefe değişen dosya yollarını göster; `mai01-d01` eşleşen tek bir yol dahi varsa betik hata versin. D-01 dosya sayısını hedef committe ayrıca hesapla; beklenen sayı farklıysa açıklama olmadan PASS verme.
8. Betiği temiz bir checkout/clone üzerinde ve repo alt dizininden çalıştır. Başarılı ve negatif test kanıtlarını ekle: geçersiz base SHA, geçersiz target SHA, kasıtlı D-01 yolu içeren test diff'i, eksik envanter yolu, yinelenen yol. Negatif testlerde beklenen hata kodu ve mesaj görülmeli.
9. Betiğin çalışma mantığını ve komut çıktısını `docs/architecture/business-center-saas-file-inventory-reconciliation.md` içinde özetle.

## B. P0-D imzalı komut/onay protokolünü normatif hale getir

İlgili dosyalar:
- `docs/architecture/mai01-workers-signed-command-and-approval-protocol.md`
- `docs/architecture/mai01-workers-business-center-integration.md`
- `docs/architecture/mai01-workers-source-provenance-audit.md`

Aşağıdakileri açık, test edilebilir gereksinimlere dönüştür:
- İmza algoritması seçimi için güvenli varsayılan önerisi; algoritma, anahtar türü/uzunluğu, imzalanan canonical payload biçimi ve hash algoritması.
- Anahtar üretimi, saklama, rotasyon, iptal, tenant/ortam ayrımı ve key-id doğrulaması.
- Tek kullanımlık onayın replay koruması, atomik tüketim ve idempotency davranışı.
- Onay kapsamı: tenant, agent, task, action, payload hash, policy version, TTL, human approver identity.
- İcra öncesi yerel PDP yeniden değerlendirmesi ve Danışman stop kontrolü.
- Offline queue reconnect sırasında her komut için imza, TTL, tenant, replay, güncel PDP, Danışman stop ve idempotency kontrolleri. Süresi dolmuş/iptal edilmiş komut veya onay hiçbir koşulda otomatik çalışmamalı.
- Event ordering, sequence/cursor, gap detection/recovery ve duplicate event davranışı.
- Egress allowlist alanları için tür, maksimum uzunluk, format, redaction ve negatif test kriterleri.

Uygulama kodu yazma. Algoritma/parametre seçimi yalnızca teknik öneri olarak yazılsın; kriptografik tasarımın üretim onayı bağımsız güvenlik incelemesine tabi kalsın.

## C. P0-F veri saklama ve iletişim yetkileri

Dosyalar:
- `docs/architecture/customer-data-retention-and-communication-permissions.md`
- `docs/architecture/customer-relations-agent-contract.md`
- `docs/architecture/customer-relations-memory-and-data-boundary.md`

1. Veri sınıflarını; amaç, veri sahibi/konum, erişim rolü, saklama başlangıç/bitiş tetikleyicisi, silme/anonimleştirme, yedeklerden silinme, hukuki dayanak/onay sahibi ve audit kanıtı alanlarıyla eksiksiz tabloya dönüştür.
2. Audit/telemetry kayıtlarını ayrı sınıf olarak tanımla; hassas içerik taşımama ve allowlist ilkelerini açıkla.
3. Henüz insan/hukuk kararı verilmemiş saklama sürelerini **PENDING_HUMAN_LEGAL_APPROVAL** olarak bırak. Süre uydurma veya 2 yıl gibi varsayılanı onaylanmış gibi sunma.
4. İletişim izni için grant/revoke durum makinesi tanımla. Revoke; kuyruktaki, zamanlanmış, gönderim öncesindeki ve gönderim sırasında olan mesajlarda nasıl uygulanacağını belirt. İptal sonrası yeni gönderim engellenmeli; gönderim anında atomik yetki kontrolü ve yarış durumu davranışı tanımlanmalı.
5. Kanal doğrulama, alıcı allowlist doğrulama, konu/amaç kapsamı, rate limit, izin süresi, yetkili insan, audit ve yeniden yetkilendirme şartlarını test kriterlerine bağla.
6. İnsan kararı gereken SLA, retention, hukuki dayanak veya kanal kapsamı için seçenek/etki/öneri tablosu hazırla; kararı verme.

## D. P0-G kimlik ve oturum

Dosyalar:
- `docs/architecture/business-center-identity-and-session-model.md`
- `docs/architecture/business-center-identity-options-and-adr-resolution.md`
- ilgili ADR taslakları

Q-1…Q-10 maddelerini tek tek ele al. Her madde için: mevcut durum, güvenlik etkisi, uygulanabilir seçenekler, önerilen seçenek ve insan kararı gerekip gerekmediği. Merkezi SaaS oturumu, müşteri OIDC, fallback, issuer/audience, tenant/session binding, hesap bağlama, MFA, recovery ve Mobi AI personeli/müşteri ayrımı için karar matrisi oluştur. **İnsan adına seçim yapma; ADR'leri ACCEPTED yapma.** Karar bekleyen her madde açıkça OPEN / PENDING_HUMAN_DECISION olarak kalsın.

## E. İç Hermes yetki matrisi ve Danışman bağımsızlığı

Dosya: `docs/architecture/mobi-ai-internal-hermes-permission-and-operating-matrix.md`

Eksik matrisi rol × görev × araç × veri sınıfı × tenant kapsamı × bütçe × onay × audit sütunlarıyla tamamla. Her izin için allow/deny/approval koşulu belirt. Danışman stop'unun Yönetici ve uzman ajanlarca kaldırılamadığını teknik enforcement gereksinimi olarak tanımla. Break-glass için iki kişili insan onayı, kapsam, süre, gerekçe ve audit gereksinimlerini öneri olarak yaz; insan onayı olmadan politika/rol/bütçe değeri belirleme.

## F. Workers kaynak ve CI kanıtı

Repo: `abektas/mobi-ai-workers`

1. `mobi_platform/policy.py` dosyasının main'de bulunmadığı, kaynak kodun `work/mobi-ai-architecture-review` dalında bulunduğu mevcut bulgusunu yeniden doğrula.
2. O dalın güncel HEAD SHA'sını, dosya yollarını, commit tarihini ve workflow/combined status kanıtını kaydet. Önceki SHA `cf18a7984cb29931564ef8f7844d8b15af3ac02c` için workflow run bulunmaması bilgisini güncel kontrolle karşılaştır.
3. Main/release/CI kanıtı yoksa entegrasyonu PASS gösterme; BLOCKED/PARTIAL olarak bırak ve eksik kanıtı belirt.
4. Kaynağı main'e taşıma, merge/PR açma veya entegrasyon kodu yazma. Bu görev yalnızca kanıt ve dokümantasyon güncellemesidir.

## G. Rapor ve denetim izi

Şu belgeleri güncelle:
- `docs/architecture/business-center-saas-p0-progress-report.md`
- `docs/architecture/business-center-saas-p0-integrated-readiness-review.md`
- `docs/architecture/business-center-saas-p0-cross-audit-findings.md`
- `docs/tasks/business-center-saas-task-register.md`
- `docs/tasks/business-center-saas-p0-independent-review-request.md`

Her bulgu için ID, önceki durum, yapılan düzeltme, doğrulama komutu/kanıt, kalan risk, yeni durum ve sorumlu belirt. Durumları yalnızca kanıt varsa yükselt. Teknik masa başı inceleme, resmi bağımsız inceleme yerine geçmez.

## Kesin sınırlar

- **Yalnızca dokümantasyon ve doğrulama betiği düzeltmesi.** Ürün uygulama koduna dokunma.
- D-01/D-01.1 dosyalarını değiştirme; D-01/D-01.1 diff'i sıfır olmalı.
- MAI-01 politika kurallarını değiştirme; yeni karar/rol/izin yetkisi üretme.
- ADR-11…14 veya başka ADR'leri ACCEPTED yapma.
- Q-1…Q-10, retention süreleri, SLA, hukuki dayanak ve ticari iletişim yetkileri hakkında insan adına karar verme.
- Workers kaynak kodunu main'e taşıma, PR/merge yapma.
- P0-H'yi **BLOCKED** tut. Formal bağımsız reviewer atanmış ve imzalı inceleme teslim edilmiş değilse READY/PASS olarak işaretleme.
- Commit/push yapabilirsin; fakat yalnızca bu görev kapsamındaki değişiklikleri içeren commit(ler). Mevcut kullanıcı değişikliklerini ezme veya temizleme.
- Herhangi bir beklenmeyen D-01 farkı, güvenlik sınırı çatışması veya kapsam dışı değişiklik görürsen dur ve raporla.

## Teslim kabul kriterleri

1. Düzeltilmiş betik başarılı pozitif/negatif testlerle kanıtlandı.
2. P0-D/F/G ve iç Hermes matrisindeki teknik eksikler belgelerde ele alındı; insan kararları OPEN kaldı.
3. Workers branch/main/CI kanıtı güncel ve kaynak statüsü dürüstçe raporlandı.
4. İlgili raporlar aynı durum ve sayıları gösteriyor.
5. D-01/D-01.1 değişikliği yok.
6. Uygulama kodu, MAI-01 politika değişikliği, ADR kabulü, PR/merge yok.
7. P0-H BLOCKED ve resmi bağımsız inceleme bekliyor.
8. Son raporda commit SHA'ları, test komutları/çıktıları, değişen dosya listesi, açık insan kararları ve kalan blocker'lar bulunuyor.

**Görev tamamlandı demek için tüm kabul kriterlerini kanıtla. Yalnızca belge yazmak veya dosya sayısını tutturmak yeterli değildir.**
