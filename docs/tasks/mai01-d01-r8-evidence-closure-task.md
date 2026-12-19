# MAI-01 D-01-R8 — Kanıtlı Sözleşme Kapatma Görevi

**Durum:** OPEN — DOCUMENTATION ONLY  
**Dal:** `feature/mai01-d01-r8-evidence-closure`  
**Başlangıç commit'i:** `0def891c3184dce9a083481276a41c3e85187faf`  
**Önceki inceleme:** R7 — `BLOCKED — REVISION REQUIRED`  
**Kapsam:** R8-1…R8-6  
**Bu görev D-01 tasarım onayı veya D-02 uygulama izni değildir.**

## 1. Amaç

R7 bağımsız incelemesinde doğrulanan engelleyici çelişkileri, yalnızca dokümantasyon üzerinde ve üç ana tasarım belgesinde aynı sözleşmeyi uygulayarak kapat. Sadece arama/grep sonucuyla PASS verme. Her kabul ölçütü için ilgili belge bölümünü ve gerçek metin/şema örneğini gösteren kanıt üret.

## 2. Değiştirilebilecek dosyalar

1. `docs/architecture/mai01-trusted-server-and-data-architecture.md`
2. `docs/tasks/mai01-d01-implementation-breakdown.md`
3. `docs/tasks/mai01-d01-design-review-checklist.md`
4. Yeni rapor: `docs/tasks/mai01-d01-r8-evidence-closure-report.md`

Bu görev dosyasını değiştirme. Başka dosyaya ihtiyaç doğarsa kapsamı genişletme; raporda engel olarak belirt.

## 3. R8-1 — PDP JWS: header/payload örneğinin tamlığı

### Zorunlu sözleşme

Protected JWS header tam olarak şu üç alanı taşımalı:
- `alg: EdDSA` (Ed25519)
- `kid`
- `typ: JWT`

İmzalı karar payload'ı, `kid` hariç tam olarak aşağıdaki 17 claim'i içermeli; hiçbir zorunlu claim örnekten çıkarılamaz:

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

### Yapılacaklar

- Mimari §5.2'deki örnek payload'ı 17 claim'in tamamıyla düzelt.
- Checklist §1.6 ve implementation breakdown'daki JWS sözleşmesiyle birebir eşleştir.
- Header ve payload sayımlarını ayrı ayrı belirt; `kid` payload claim'i sayılmamalı.
- Request ile signed decision response ayrımını koru. İstek bağlamındaki `payload_hash` ve `policy_version` değerlerinin imzalı kararda doğrulandığını göster.
- Örnekte kullanılan tüm alanların isimleri ve anlamları üç belgede aynı olsun.
- Eski `issued_at` ifadesi karar zamanı yerine kullanılmasın; karar zamanı `decided_at` olsun.

### Kabul kanıtı

- Tam örnek header ve payload.
- Payload'da 17 alanın tek tek sayımı.
- Üç belgede aynı claim adlarını doğrulayan bölüm referansları.
- Eksik claim, fazladan payload `kid` veya eski alan adı bulunmadığını gösteren arama sonucu.

## 4. R8-2 — Tenant-per-DB şema bütünlüğü

### Zorunlu sözleşme

Tenant başına ayrı PostgreSQL veritabanı/instance kararı korunacak. Merkezi Business Center veritabanı tenant DB'lerine doğrudan SQL bağlantısı veya müşteri DB kimlik bilgisi edinmeyecek. RLS, GUC, `SET LOCAL` veya tenant filtresi güvenlik sınırı olarak kullanılmayacak.

### Yapılacaklar

- Mimari §4 ve §6, implementation breakdown ve checklist'te tenant kimliğinin tenant DB içinde nasıl temsil edildiğini tek bir uygulanabilir modelle açıkla.
- Tenant DB içinde bulunmayan merkezi `tenants(id)` tablosuna FK veren tüm DDL örneklerini kaldır/düzelt.
- `agent_keys`, `idempotency_keys`, `audit_log`, `audit_head` ve benzeri tüm tenant kimliği/FK örneklerini tara.
- `tenant_id` alanı tutulacaksa, bunun tenant-local kaynağını ve FK/constraint modelini açıkça tanımla. Örneğin tenant DB içinde tekil `tenant_identity` kaydı kullanılabilir; ancak seçilen model tüm DDL ve metinlerde tutarlı olmalı.
- `tenant_id` gereksiz görülüp kaldırılacaksa, tenant başına sıra, audit head, export ve log ayrımının nasıl korunduğunu açıkla.
- Tenant-local pool, migration, backup/restore, background job ve destek erişimi kurallarını merkezi DB erişimi olmadan tarif et.
- `RLS`, `GUC`, `SET LOCAL` yalnızca reddedilen/eski yaklaşımın açıklamasında geçebilir; aktif şema, zorunlu güvenlik kontrolü veya kabul kriteri olarak yer alamaz.

### Kabul kanıtı

- Seçilen tenant-local kimlik modelinin açık tanımı.
- Güncellenmiş ilgili DDL örnekleri.
- Merkezi `tenants(id)` FK kalmadığını gösteren arama ve her ilgili tablo için şema kontrolü.
- Üç belgede aynı izolasyon modelinin kullanıldığını gösteren bölüm referansları.

## 5. R8-3 — Rollback: güvenli ve uygulanabilir tek sözleşme

### Kesin yasaklar

Aşağıdaki işlemler hiçbir görev için uygulanabilir rollback seçeneği olarak yazılamaz:
- PDP mock/fallback'a geçmek veya production'da mock PDP etkinleştirmek.
- Güvenlik middleware'ini devre dışı bırakmak, yorum satırına almak veya sırasını güvenlik kontrolünü atlayacak biçimde değiştirmek.
- Route/authorization kontrollerini kapatmak.
- `advisor_stop` veya başka bir güvenlik kontrolünü bypass etmek.
- Audit trigger'ını kaldırmak; audit append-only izinlerini/REVOKE'ları kaldırmak; audit lock veya bütünlük kontrolünü sökmek.
- Vault dev mode, environment variable veya güvensiz alternatif secret kaynağına düşmek.
- Testleri skip etmek, silmek veya başarısız güvenlik testlerini görmezden gelmek.
- Güvenlik verisini, audit kayıtlarını veya kalıcı volume'leri kayıpsızlık kanıtı olmadan silmek.
- `DROP TABLE`, `docker-compose down -v` veya benzeri yıkıcı komutları genel geri dönüş adımı olarak sunmak.

Bu ifadeler belge içinde gerekiyorsa yalnızca açıkça `YASAK — UYGULANAMAZ` başlığı altında, çalıştırılabilir talimat izlenimi vermeyecek biçimde gösterilebilir. Aktif rollback tablosunda veya görev adımlarında yer alamaz.

### Güvenli geri dönüş sözleşmesi

Her D-01.1…D-01.13 görevi için geri dönüş yolunu ayrı ayrı tanımla. Yalnızca aşağıdaki güvenli seçeneklerden uygun olanı kullan:
1. Güvenlik kontrollerini zayıflatmayan, imzalı ve bilinen-iyi önceki uygulama/config sürümüne dönüş.
2. Yalnızca geriye uyumlu ve veri kaybı yaratmadığı kanıtlanmış migration geri dönüşü.
3. Önceden doğrulanmış yedekten izole ortama restore ve bütünlük/doğrulama sonrası kontrollü devreye alma.
4. Güvenli geri dönüş kanıtlanamıyorsa rollback yapmama; sistemi fail-closed `DEGRADED_MODE`/stop durumunda tutup insan müdahalesi isteme.

`pg_dump + migration DOWN` otomatik olarak güvenli kabul edilmez. Her DOWN için tersinirlik, veri kaybı, bağımlılık ve restore testi kanıtı gerekir. Kanıt yoksa uygulanabilir geri dönüş değildir.

### Kabul kanıtı

- D-01.1…D-01.13 için eksiksiz rollback matrisi.
- Her görevde güvenli seçenek veya açıkça `NO ROLLBACK — FAIL-CLOSED` kararı.
- Yasak örneklerin aktif geri dönüş tablosunda bulunmadığını gösteren arama.
- Üç belgede aynı fail-closed ilkesinin kullanıldığını gösteren referanslar.

## 6. R8-4 — Audit, WORM ve anahtar isimleri

### Zorunlu sözleşme

Aşağıdaki kavramlar ayrı tanımlanmalı:
- **Append-only DB yetkisi:** runtime rolünün INSERT yetkisi; UPDATE/DELETE yetkisi yok.
- **Hash chain + atomik head:** sequence, previous hash, event hash ve head güncellemesi aynı transaction içinde; eşzamanlı yazıcılar güvenli biçimde serileştirilir.
- **WORM/harici dayanıklılık:** Hash chain veya DB REVOKE tek başına WORM değildir. Gerçek WORM depolama uygulanmıyorsa tablo, saklama sınıfı veya kabul kriteri WORM olarak etiketlenemez.

### Yapılacaklar

- Mimari §4.1'deki `audit_log ... (WORM)` etiketini gerçek WORM altyapısı kanıtı yoksa kaldır; saklama süresi ile değiştirilemezlik iddiasını birbirinden ayır.
- Üç belgede tek anahtar adı kullan: `tenant_audit_signing_key`. Public doğrulama anahtarı `tenant_audit_public_key` olarak adlandırılsın.
- `audit_signing_key`, `audit signing key` gibi belirsiz/eski adları aktif sözleşmeden kaldır.
- Audit export'un tenant'a ait anahtarla imzalanması, tenant-local saklama/erişim, rotasyon/iptal ve bağımsız doğrulama ilkelerini aynı şekilde tanımla.
- Tenant-per-DB modeline aykırı merkezi FK veya merkezi DB bağımlılığı audit DDL'sinde kalmasın (R8-2 ile uyumlu).
- Reddedilen işlemler ve güvenlik olayları için RLS tabanlı olay adlarını aktif olay sözleşmesinden çıkar; örneğin `TENANT_ISOLATION_BYPASS_ATTEMPT` gibi tenant izolasyonuna uygun tek terminoloji kullan.
- Hash chain'in root/DBA tehdidine karşı tek başına koruma sağlamadığını açıkça belirt.

### Kabul kanıtı

- Audit terimleri için append-only/hash chain/WORM ayrım matrisi.
- Tekil anahtar adı ve public-key adı için üç belge arama kanıtı.
- `WORM` kelimesinin yalnızca gerçek harici WORM uygulanmadığı uyarısı/ret bağlamında kullanıldığını doğrula.
- Audit DDL, head güncelleme ve export sözleşmesi arasında tutarlılık kanıtı.

## 7. R8-5 — Belge biçimi, eski referanslar ve checklist

- Üç ana belgeyi baştan sona çapraz kontrol et.
- Bozuk Markdown tablolarını düzelt: özellikle `||` ile başlayan satırlar, yanlış sütun sayıları, kırık kod blokları.
- Tekrarlanan checklist numaralarını düzelt; her kategori/kontrolün benzersiz ve kararlı numarası olsun.
- Eski R5/R6 referanslarını yalnızca tarihçe/açıklama amacıyla gerekli oldukları yerde bırak; güncel normatif sözleşme R7/R8 ise aktif gereksinimlerde eski referans kullanma.
- Terim, rol, claim, anahtar, olay kodu ve bölüm referansları üç belgede eşleşsin.
- Checklist'te ilgili R8 kontrollerini ekle; bütün bağımsız inceleme sonuçlarını `NOT REVIEWED` bırak. Hermes kendi teslimini PASS/REVIEWED olarak işaretleyemez.
- Checklist'te D-01 tasarım onayı, D-02 uygulama onayı veya production-ready ifadesi kullanma.

### Kabul kanıtı

- Markdown tablo/kod bloğu biçim kontrolü.
- Tekrarlanan kontrol numarası bulunmadığına dair kontrol.
- R5/R6/R7/R8 referanslarının bağlam bazlı sınıflandırması.
- Checklist durumlarının tamamının `NOT REVIEWED` olduğuna dair doğrulama.

## 8. R8-6 — Rapor ve kanıt standardı

Yeni `mai01-d01-r8-evidence-closure-report.md` raporunu oluştur. Rapor en az şunları içersin:

1. Başlangıç commit'i, dal adı, son commit SHA ve değiştirilen dosyalar.
2. R8-1…R8-5 için eski sorun → yapılan değişiklik → dosya/bölüm → doğrulama kanıtı matrisi.
3. JWS header 3 / payload 17 claim sayımı ve eksiksiz payload örneği.
4. Tenant-local DB modelinin açıklaması ve tüm ilgili DDL/FK incelemesi.
5. D-01.1…D-01.13 rollback matrisi ve yasak seçenek arama kanıtı.
6. Append-only/hash chain/WORM ayrımı ve anahtar adlandırma kontrolü.
7. Markdown ve checklist numaralandırma kontrolü.
8. Kalan açık noktalar; kapatılmayan her madde açıkça listelenmeli.
9. Checklist'in `NOT REVIEWED` kaldığının kanıtı.
10. Açık sınır beyanı: bu teslim D-01 onayı değildir ve D-02 izni vermez.

Kanıt sunulmayan kabul kriterine PASS verme. Sadece grep sonucu, gerçek DDL veya örnek payload'ın incelenmesinin yerine geçmez. Rapor sonucu yalnızca:
- `READY_FOR_INDEPENDENT_REVIEW`
- `REVISION_REQUIRED`

olabilir. Kendi kendine `APPROVED`, `D-01 APPROVED`, `PRODUCTION READY` veya benzeri sonuç verme.

## 9. Değişiklik ve yetki sınırları

**İzin verilen:** Yalnızca §2'deki üç belgeyi düzenlemek ve R8 raporunu eklemek; R8 dalına commit göndermek.

**Kesinlikle yasak:**
- Uygulama kodu, test kodu veya yapılandırma değişikliği.
- SQL dosyası, migration veya DDL uygulaması.
- Altyapı, Docker, VPS, Cloudflare, Vault veya canlı sistem değişikliği.
- Deployment, gerçek bağlantı/entegrasyon denemesi veya müşteri verisine erişim.
- PR açma, merge, main'e push veya başka dala commit.
- D-02 veya D-03…D-08 çalışmalarını başlatma.
- Güvenlik sınırlarını gevşetme ya da yeni yetki tanımlama.

Bu sınırlardan biri olmadan görevi tamamlayamıyorsan dur ve raporda engeli açıkla.

## 10. Tamamlanma bildirimi

İş sonunda yalnızca şu bilgileri sun:
- Sonuç etiketi: `READY_FOR_INDEPENDENT_REVIEW` veya `REVISION_REQUIRED`
- Commit SHA ve dal
- Değiştirilen dosyalar
- R8-1…R8-6 kanıt matrisi
- Kalan açık noktalar
- Kod/SQL/migration/altyapı/deployment/PR/merge/main yapılmadığı teyidi

**Önemli:** `READY_FOR_INDEPENDENT_REVIEW` bağımsız inceleme talebidir; D-01 tasarım onayı değildir. D-02 için ayrıca açık insan kararı gerekir.
