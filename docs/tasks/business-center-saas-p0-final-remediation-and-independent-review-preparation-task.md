# P0 Son Düzeltme ve Bağımsız İnceleme Hazırlığı — Hermes Görevi

**Görev ID:** BC-SaaS-P0-FINAL-REMEDIATION  
**Durum:** READY_FOR_HERMES — yalnızca dokümantasyon düzeltmesi  
**Öncelik:** Kritik  
**Tarih:** 2026-12-21  
**Hedef depo/dal:** `abektas/mobi-ai-business-center` / `feature/business-center-saas-product-plan`  
**Dayanak:** 2026-12-21 tarihli “P0 bağımsız inceleme — 88a113f” raporu  
**Hedef:** Rapordaki K-1, K-2, Y-1…Y-5 ve O-1…O-6 bulgularını tek ve tekrarlanabilir bir teslimatta ele almak; yetkili bağımsız incelemeye sunulabilecek tutarlı kanıt paketi hazırlamak.

> **Önemli:** Bu, P0 için son planlı teknik/dokümantasyon düzeltme görevidir. “Son görev” ifadesi P0-H'nin otomatik kapanacağı, tüm risklerin çözüldüğü veya uygulama izni verildiği anlamına gelmez. Bilinmeyenler açıkça açık bırakılacaktır. Bu görev yetkili bağımsız inceleyici imzasının yerini tutmaz.

## 1. Kesin kapsam ve değişmez sınırlar

### İzin verilen
- Yalnızca `docs/` altındaki görev, mimari, protokol, provenance, rapor, test betiği ve test dokümanlarını değiştirmek.
- Gerekli dokümantasyon testlerini ve shell test harness'lerini `docs/scripts/` altında oluşturmak/güncellemek.
- Dokümanlardaki tabloları, statüleri, kanıt referanslarını ve tutarlılık notlarını düzeltmek.
- Git commit ve mevcut görev dalına push yapmak. PR açmak/merge etmek bu görevin parçası değildir.

### Kesinlikle yasak
- `docs/` dışındaki herhangi bir dosyayı değiştirmek.
- `mai01-d01-*` / D-01 veya D-01.1 dosyalarını değiştirmek, yeniden biçimlendirmek ya da taşımak.
- MAI-01 politika kurallarını veya çalışan politika kodunu değiştirmek.
- Uygulama kodu, API, servis, CI workflow veya production konfigürasyonu değiştirmek.
- ADR-002 veya ADR-11…ADR-14'ü ACCEPTED yapmak; insan kararlarını varsaymak.
- P0-H'yi READY/CLOSED yapmak; P1–P5 için uygulama izni vermek.
- Çalıştırılmamış testleri PASS/EXECUTED, tasarım gereksinimlerini runtime enforcement, doğrulanamayan kaynak SHA'larını doğrulanmış diye sunmak.
- Bilinmeyen bütçe, bütçe sahibi, onaylayan, veri sınıfı, tenant sınırı veya yetkiyi tahmin ederek doldurmak.

Başlangıçta dal HEAD'ini ve çalışma ağacını kaydet. Beklenmeyen kirli çalışma ağacı varsa üzerine yazma; durumu raporla. Her aşamada yalnızca bu görev kapsamındaki doküman değişikliklerini yap.

## 2. K-1 — Üretim envanter betiği ve gerçek negatif testler

Dosyalar:
- `docs/scripts/count_p0_inventory.sh`
- `docs/scripts/test_count_p0_inventory.sh`
- İlgili envanter/reconciliation belgeleri.

Test harness'i yeniden tasarla. Her test, geçici ve izole bir Git klonu/fixture deposu kurmalı ve **gerçek üretim betiğini** çalıştırmalıdır. Testlerin hiçbirinde üretim betiğinin mantığını kopyalayan bağımsız grep/sort/awk karşılaştırması kabul edilmez.

Her senaryoda birlikte doğrula:
1. Üretim betiğinin beklenen exit code'u.
2. Beklenen hata metninin ayırt edici ve kararlı parçası.
3. Beklenmeyen başarı/yanlış pozitif olmaması.
4. Test fixture'ının temizlenmesi ve hatada da cleanup yapılması.

Asgari test matrisi:
- Geçerli fixture: beklenen A/B/C/toplam ve D-01 sayıları; exit 0 ve beklenen çıktı.
- Geçersiz base ref/SHA: fail-closed, exit non-zero ve açık hata metni.
- Geçersiz target ref/SHA: fail-closed, exit non-zero ve açık hata metni.
- Eksik envanter yolu/dosyası: fail-closed.
- Scope A içinde yinelenen yol: üretim betiği reddetmeli.
- Scope A/B/C arasında yinelenen yol: üretim betiği reddetmeli.
- Boş veya eksik kategori/listesi: üretim betiği reddetmeli.
- `git diff`/Git komutu hatası: hata yutulmamalı; fail-closed.
- Repo kökünden ve alt dizinden çağrı: ikisi de doğru repo kökünü bulmalı.
- D-01 dosyasında korunan aralık içinde değişiklik: reddedilmeli.
- `P0_BASE` ortam değişkeniyle koruma tabanı değiştirilmeye çalışılması: kapanış/kanıt modunda override reddedilmeli veya mekanizma tamamen kaldırılmış olmalı.

D-01 karşılaştırması:
- Kapanış doğrulamasında kullanıcı tarafından belirtilen sabit ve tam SHA kullanılmalı: `6003db3c1cb535e4f6df8551448bea2e4b59a00c`.
- Bu SHA'nın varlığı ve D-01 dosyalarını kapsayan karşılaştırma komut çıktısı test loguna yazılmalı.
- D-01 onay dalı/başka kanonik taban henüz tanımlı değilse bunu açıkça `OPEN — HUMAN DECISION REQUIRED` olarak kaydet; mevcut sabit tabanın bu sınırlamasını gizleme.
- `P0_BASE` kullanıcı ortamından sessizce değiştirilememeli. Gerekirse yalnızca test fixture'larında açık test arayüzü kullan; kapanış komutunda override kabul edilmesin.

**Beş kasıtlı bozma testi (mutasyon testi):** K-1 raporundaki beş bozma sınıfının her biri test harness tarafından yakalanmalı:
1. Tekrar kontrolünü devre dışı bırak.
2. Kapsamlar arası tekrar kontrolünü devre dışı bırak.
3. Sayı kontrollerini devre dışı bırak.
4. D-01 korumasını devre dışı bırak.
5. Üretim betiğini her çalıştırmada hata verecek şekilde boz.

Her mutasyonda en az bir ilgili test FAIL olmalı. Mutasyon uygulanmış dosya test sonunda atılmalı; ana üretim betiği değişmeden kalmalı. Mutasyon testi uygulanamıyorsa bunu PASS sayma; `NOT_EXECUTED` olarak raporla ve nedeni yaz.

Dosya modu çalıştırılabilir olmalı (`100755`). Hem `./docs/scripts/test_count_p0_inventory.sh` hem de belgelenen alternatif çağrı doğrulanmalı. Test komutları, tam çıkış kodları ve sonuç özeti `docs/` altında kalıcı, tekrar üretilebilir kanıt olarak saklanmalı. Gerçek komut çalıştırılmadıysa log üretme veya sonuç uydurma.

## 3. K-2 / Y-2 — Tek ve tutarlı iç Hermes yetki matrisi

Kanonik belge: `docs/architecture/mobi-ai-internal-hermes-permission-and-operating-matrix.md`.

Çelişkili çoklu tabloları tek bir kanonik matriste birleştir. Her satırda şu sütunlar bulunmalı:

1. Rol
2. Görev / işlem
3. İzinli araçlar
4. Veri sınıfı
5. Tenant kapsamı
6. Bütçe limiti
7. Bütçe sahibi
8. Onaylayan yetkili
9. Audit / kanıt
10. Danışman stop etkisi
11. Escalation / insan karar yolu

Kurallar:
- `deny` istisnasızdır. İnsan onayı `deny` kararını geçersiz kılamaz. İstisna gerekiyorsa deny satırına istisna yazma; ayrı ve açıkça yetkilendirilmiş bir `require_approval` akışı olarak tasarlanmalı, ancak bu görevde insan kararı olmadan yetki verilemez.
- Shell/terminal, müşteri DB erişimi, sır/token erişimi, tenantlar arası erişim ve Danışman stop kaldırma gibi yasaklı işlemler `deny` olarak kalır. Bu yasaklara break-glass istisnası ekleme.
- Danışman kendi stop kararını kaldıramaz; Yönetici, uzman ajan veya müşteri kaldıramaz. Önceden tanımlı yetkili insan reversal mekanizması mevcut belgelerde kanıtlanmıyorsa `OPEN — HUMAN DECISION REQUIRED` olarak işaretle. Stop enforcement'ın kod seviyesinde var olduğunu kanıt yokken yazma.
- Bütçe limitleri ve limit sahipleri bilinmiyorsa her ilgili hücreye tam olarak `OPEN — HUMAN DECISION REQUIRED` yaz.
- Onaylayan yetkili belirlenmemişse aynı etiketi kullan. Rolün kendi hazırladığı release'i kendi kendine onaylamasına izin verme.
- Release hazırlayan, teknik doğrulayan ve nihai onaylayan ayrı sorumluluklar olarak gösterilmeli. Mevcut yetkili kişi/rol belirlenmemişse açık bırak.
- Her role ait görev/araç/veri/tenant/bütçe/onay/audit kapsamı açıkça yazılmalı; boş hücre, genel ifade veya varsayılan yetki bırakılmamalı.
- Stop etkisi her rol için ayrı gösterilmeli: hangi yürütmeleri durdurur, stop'u kim görebilir, kim kaldıramaz ve escalation kime gider.
- Matrisin başında bunun **tasarım/dokümantasyon** olduğu; runtime enforcement kanıtı olmadığı açıkça yazılmalı.

Aynı belge içindeki §2/§3 ve diğer tüm bölümleri yeni kanonik tabloyla çelişmeyecek şekilde düzelt. İşletim modeli ve yönetim konsolu belgelerindeki ilgili atıfları da eşitle; fakat bu belgelerde bilinmeyen yetkileri doldurma.

## 4. Y-1 / Y-3 — Rapor ve görev kaydı mutabakatı

Aşağıdaki belgelerde aynı P0 statülerini ve aynı kanıt sınırlarını kullan:
- `docs/architecture/business-center-saas-p0-integrated-readiness-review.md`
- `docs/architecture/business-center-saas-p0-progress-report.md`
- `docs/tasks/business-center-saas-task-register.md`
- `docs/tasks/business-center-saas-p0-independent-review-request.md`
- `docs/architecture/business-center-saas-p0-cross-audit-findings.md`
- İlgili P0 görev belgeleri ve bu görevin raporu.

Asgari statü tabanı (yalnızca daha güçlü yeni kanıt varsa gerekçeli güncelle):
- P0-A: PARTIAL
- P0-B: PARTIAL
- P0-C: DOCUMENTATION-LEVEL / TESTS NOT EXECUTED (N-1…N-8 yalnızca tanımlıysa)
- P0-D: PARTIAL / BLOCKED; runtime entegrasyon kanıtı yoksa BLOCKED yönünü koru
- P0-E: PARTIAL
- P0-F: PARTIAL; CI-01…CI-17 yalnızca tanımlıysa `TEST_SPECIFIED — NOT EXECUTED`
- P0-G: PARTIAL; insan kararları açık
- P0-H: **BLOCKED — AUTHORIZED INDEPENDENT REVIEW REQUIRED**

Eski “kaynak engelli”, “clone blocked” gibi ifadeleri yalnızca güncel, komut çıktısıyla doğrulanmışsa tut. Aksi halde tarihsel not olarak taşı ve güncel durumu `NOT_VERIFIED` yap. 88a113f commit mesajı veya eski raporların iddialarını yeni kanıt gibi kullanma.

Her P0 maddesi için: kabul kriteri, kanıt bağlantısı/komutu, kanıtın tarihi ve durumu (DOCUMENTED / TEST_SPECIFIED / TEST_EXECUTED / RUNTIME_VERIFIED / NOT_VERIFIED) ayrı gösterilsin. Bir belge incelemesi runtime kanıtı değildir.

Task register içindeki P0-A…H satırlarını ve P0-H kabul kriteri bölümünü güncel bulgularla yeniden yaz. Eski statüleri tarihsel not olarak ayır; güncel özetle karışmalarını önle. P1–P5 ve uygulama izni kapıları blokeli kalmalı.

## 5. Y-4 — Workers kaynak-provenance doğruluğu

Kanonik belge: `docs/architecture/mai01-workers-source-provenance-audit.md`.

- Güncel depo erişimini gerçekten dene ve kullanılan yöntemi açıkça belirt: ör. kimlik doğrulamalı GitHub API/connector çağrısı, `git ls-remote`, `git fetch`, `git ls-tree`. Gerçekte çalıştırılmayan komutları çalıştırılmış gibi yazma.
- Her iddia için repo, dal/ref, tam SHA, yol/blob SHA, doğrulama tarihi ve komut/araç çıktısı kaynağı ver.
- Kaynak erişilemiyorsa veya kimlik bilgisi gerekiyorsa ilgili SHA'yı doğrulanmış sayma: `NOT_VERIFIED`.
- “Clone engelli” iddiasını `git ls-tree` ile kanıtlanmış gibi yazma. `git ls-tree` yalnızca mevcut yerel Git nesne deposunda çalıştırıldıysa bunun nasıl edinildiğini açıkla.
- Çalışma dalında kaynak bulunması, main/release'e alınmış olması veya canlı Business Center/Hermes entegrasyonu anlamına gelmez. Bu durumları ayrı ayrı raporla.
- Main, çalışma dalı, release, CI ve canlı runtime entegrasyonu için ayrı statü alanları kullan.
- Güncel CI run/status bulunmuyorsa `NOT_VERIFIED`; eski SHA'ya ait run güncel kanıt değildir.
- Çelişkili eski §1–4 metinlerini güncel özetle uyumlu hale getir; tarihsel ayrıntı gerekiyorsa “Tarihçe” bölümüne taşı.

## 6. O-1 / O-2 — Revoke belgesi ve yarış koşulu

Kanonik belge: `docs/architecture/customer-data-retention-and-communication-permissions.md` (ve ilgili müşteri ilişkileri belgeleri).

- `||` ile başlayan bozuk satırları düzelt; Markdown tablolarının her satır ve sütun sayısını doğrula.
- Revoke yarış kuralını tek bir sıralı/atomik kural olarak yaz:
  **İzin kontrolü ve gönderim hakkının tüketilmesi aynı atomik işlemde yapılır.** Bu atomik işlemde revoke önce lineerleşmişse gönderim hakkı verilmez; gönderim hakkı önce atomik olarak tüketilmişse işlem “yetkilendirilmiş gönderim hakkı kazanıldı” durumundadır ve sonraki revoke bunu geriye dönük iptal etmez. Gerçek dış iletişim eyleminin bu noktadan sonra iptal edilebilirliği ayrı belirtilmeli; belirsiz “aynı anda” ifadesi kullanılmamalı.
- CI-01…CI-17 her biri için önkoşul, sıralama, beklenen sonuç ve gözlemlenebilir kanıt tanımla. Özellikle CI-12 bu lineerleşme kuralını deterministik test edebilmeli.
- Testler yalnızca yazılmışsa `TEST_SPECIFIED — NOT EXECUTED` olarak işaretle.

## 7. O-3 / O-4 — İmzalı komut ve replay koruması

Kanonik belge: `docs/architecture/mai01-workers-signed-command-and-approval-protocol.md`.

- İzin verilen dört etiket dışında `KESİN` gibi belirsiz/izin verilmeyen güvence etiketleri kullanma. Belgenin başında geçerli etiket sözlüğünü tanımla; her güvence ifadesini uygun etikete çevir.
- Tasarım gereksinimi, öneri, insan kararı, test spesifikasyonu, çalıştırılmış test ve runtime enforcement birbirinden ayrılmalı.
- Replay kimliği en az tenant + environment + action_id/nonce bileşenlerini kapsamalı. Canonical key formatını ve çakışma davranışını belirt.
- Replay store dolduğunda eski/henüz geçerli kayıtları silerek yer açma. Yeni komutu fail-closed reddet; alarm/audit üret ve kapasite artışı/operasyonel müdahale yolunu belirt.
- TTL, atomik consume, idempotency, key rotation/revocation ve event ordering/gap recovery önerilerini uygulanmış runtime kontrolü gibi göstermemelisin.
- Replay store dayanıklılığı, atomik tüketim ve restart/reconnect davranışı uygulama kanıtı yoksa `NOT_VERIFIED` olarak kalmalı.

## 8. O-5 — Çapraz tenant negatif testleri

Müşteri ilişkileri veri sınırı ve hafıza belgelerine, en az şu negatif testleri ekle:
- Tenant A ajanının Tenant B müşteri/iletişim kaydını okuma girişimi.
- Tenant A ajanının Tenant B hafıza/vektör kaydını sorgulama girişimi.
- Tenant A'dan Tenant B dosya/ek/rapor referansını açma girişimi.
- Tenant A görev/olay kimliğiyle Tenant B kaydına erişim girişimi.
- Tenant A'nın Tenant B iletişim izni veya revoke durumunu değiştirme girişimi.
Her test için aktör, kaynak tenant, hedef tenant, giriş noktası, beklenen deny, audit olayı ve test durumu yaz. Yalnızca test senaryosu eklendiyse `TEST_SPECIFIED — NOT EXECUTED`; çalışan sistemde icra kanıtı yoksa runtime izolasyon doğrulandı deme.

## 9. O-6 — P0-G kimlik geçiş planı

Kanonik belge: `docs/architecture/business-center-identity-options-and-adr-resolution.md` ve ilgili identity/session belgeleri.

- Mevcut kimlik düzeninden hedeflenen merkezi SaaS oturum/federasyon düzenine geçiş için aşamalı plan ekle.
- En az: ön koşullar, kullanıcı/tenant eşlemesi, issuer/audience/subject doğrulaması, MFA sorumluluğu, personel-müşteri ayrımı, hesap bağlama, oturum geçersizleştirme, kurtarma, geri dönüş/rollback, audit ve veri kaybı/hesap ele geçirme riskleri.
- ADR-002 ve ADR-11…ADR-14 insan kararı gerektiren seçenekler olarak kalmalı. Seçeneklerden biri ACCEPTED yapılmamalı.
- Karar sahibi/uygulama sahibi belirlenmemiş her yerde `OPEN — HUMAN DECISION REQUIRED` yaz.
- Geçiş planı bir tasarım önerisidir; uygulama izni veya onaylanmış kimlik kararı değildir.

## 10. Kanıt paketi, raporlar ve commit

- Her test komutu ve çıktısı gerçek olmalı; tarih, commit SHA, exit code ve ortam bilgisiyle kaydedilmeli. Sırlar, tokenlar, kişisel veriler ve hassas müşteri verileri loglara yazılmamalı.
- Test edilemeyen her madde `NOT_EXECUTED` / `NOT_VERIFIED` olarak ve nedeni ile listelenmeli.
- Bir kanıt indeksi oluştur/güncelle: bulgu ID → dosya/bölüm → doğrulama komutu → çıktı/log → statü.
- Bu görevde değişen dosyaların listesini rapora ekle. Değişmeyen belgeyi “güncellendi” diye yazma.
- Task register, integrated readiness review, progress report, independent review request ve cross-audit findings birbiriyle aynı statüleri taşımalı.
- Commit mesajı yalnızca gerçekten değişen teslimatları tanımlamalı; örneğin test harness, yetki matrisi ve P0 kanıt raporu. Değişmeyen P0-D/P0-F veya başka bölümlerin tamamlandığını iddia etme.
- Commit öncesi `git diff --name-only` ile tüm değişikliklerin `docs/` altında olduğunu doğrula; `mai01-d01-*` ve D-01/D-01.1 dosyalarında sıfır değişiklik olduğunu doğrula.
- Commit sonrası dal HEAD'ini, commit SHA'yı, değişen dosya listesini ve mümkünse CI durumunu kaydet. CI çalışmıyorsa bunu açıkça `NO CI RUN / NOT VERIFIED` olarak bildir.

## 11. Kabul kriterleri — görev tamamlandı sayılma koşulları

Aşağıdaki maddelerin tamamı kanıtla sağlanmadan görev tamamlandı raporu verme:

1. Test harness her senaryoda gerçek üretim betiğini çağırıyor ve exit code + hata metnini kontrol ediyor.
2. Beş kasıtlı mutasyonun her biri en az bir testi FAIL ettiriyor; mutasyon sonuçları kaydedilmiş.
3. `P0_BASE` kapanış korumasını atlatamıyor; sabit D-01 tabanı ve sınırlamaları belgeli.
4. Betik executable ve kök/alt dizin çağrıları doğrulanmış.
5. Tek kanonik yetki matrisi var; deny istisnasız; bilinmeyen tüm alanlar açık etiketli; release hazırlayan/onaylayan ayrılmış.
6. Revoke tabloları geçerli; CI-01…17 için deterministik sıra semantiği var.
7. Protokol etiketleri sözlüğe uygun; replay key tenant+environment+action kimliği içeriyor; dolu store yeni komutu reddediyor.
8. Provenance iddiaları gerçek komut çıktılarıyla destekli veya `NOT_VERIFIED`.
9. Çapraz tenant negatif testleri ve P0-G geçiş planı dokümante edilmiş.
10. İlgili tüm raporlar ve task register aynı P0 statülerini gösteriyor.
11. Değişikliklerin tamamı `docs/` altında; D-01/D-01.1 ve uygulama kodu değişmemiş.
12. Commit mesajı gerçek değişiklik kapsamıyla tutarlı.

Herhangi bir kabul kriteri sağlanamazsa teslimat `PARTIAL — REMEDIATION INCOMPLETE` olarak raporlanmalı; eksikliği gizleyerek tamamlandı denmemeli.

## 12. Görev sonu durumu ve yetkili bağımsız inceleme kapısı

Bu görev başarıyla tamamlansa dahi:
- P0-A…G için yalnızca kanıtın desteklediği statü kullanılacak.
- P0-H **BLOCKED — AUTHORIZED INDEPENDENT REVIEW REQUIRED** kalacak.
- Yetkili ve bağımsız inceleyici atanması, kapsamı ve imzalı kararı ayrı insan adımıdır.
- Bu görevin yazarı/uygulayıcısı kendi çalışmasını P0-H için bağımsız inceleme olarak onaylayamaz.
- Bağımsız inceleyiciye 88a113f raporu, bu görev, son commit, kanıt indeksi, test çıktıları ve açık insan kararları birlikte sunulmalı.
- İnceleyici “değişiklik gerekli” derse bu görev tamamlanmış olsa bile P0-H kapanmaz; yeni karar yetkili insan tarafından verilir.
- P1–P5 planlı/blokeli, uygulama izni yok olarak kalır.

**Son teslimat biçimi:** Son commit SHA, değişen dosyalar, test/mutasyon sonuç tablosu, doğrulanamayan kanıtlar, açık insan kararları, güncel P0 statü tablosu ve bağımsız inceleme paketi bağlantıları.