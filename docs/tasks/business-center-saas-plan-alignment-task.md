# Hermes Görevi — Business Center SaaS Ürün Planı Mimari Hizalama

**Görev ID:** BC-SaaS-PLAN-001
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Ana plan:** docs/architecture/business-center-saas-product-plan.md

## Amaç

Mobi AI Business Center'ı merkezi, çok kiracılı kurumsal SaaS çalışma alanı; Hermes ve alt ajanları ise her müşterinin kendi bilgisayarında/sunucusunda çalışan izole ajan altyapısı olarak ele alan ürün yönünü mevcut mimari belgelerle tutarlı hâle getirmek.

Müşteri teknik ajan kurulumunu/yapılandırmasını yapmaz. Mobi AI ekibi ajanları kurar, yapılandırır, sürümler ve müşteri ortamına dağıtır. Müşteri Business Center'dan ajanları izler, talimat/görev verir, izinli sonuçları görür, onay/ret ve iptal işlemlerini yapar, maliyetleri takip eder ve görsel operasyon akışını izler.

## D-01 kesin kapsam koruması

D-01 ve D-01.1 bu görevin dışındadır.
- D-01 kararlarını, D-01.1 görevini, uygulama kodunu, CI iş akışlarını, kabul kriterlerini veya review statüsünü değiştirme.
- D-01.2 başlatma.
- D-01 kapsamında yeni karar veya onay üretme.
- D-01.1'in kabul edildiğini varsayma.
- Bu görev için D-01 dosyalarına değişiklik gerekiyorsa dur ve yalnızca çakışmayı raporla.
- Bu iş yalnızca ürün/mimari dokümantasyon hizalaması ve sonraki aşamalar için uygulama kırılımıdır.

## Yapılacaklar

1. Ana planı ve mevcut mimari belgelerini oku:
   - docs/architecture/business-center-saas-product-plan.md
   - docs/architecture/platform-architecture.md
   - docs/architecture/adr.md
   - docs/architecture/data-model.md
   - docs/architecture/security-threat-model.md
   - docs/architecture/roadmap.md
2. Her çelişkiyi kabul edilmiş ürün yönü, mevcut karar, önerilen mimari değişiklik ve MAI-01 etkisi olarak sınıflandır.
3. Özellikle şu kararları analiz et; mevcut ADR'leri sessizce değiştirme:
   - Tek merkezi SaaS UI ve tenant hesap/kimlik doğrulaması.
   - Müşteri başına ayrı Hermes/connector/data plane.
   - Tenant izolasyonunun API, DB, cache, object storage, search, queue, logs ve telemetri boyunca sağlanması.
   - Tenant-initiated outbound mTLS; imzalı, şemalı, süreli mesajlar.
   - Merkezi SaaS'a aktarılabilecek görev/ajan/onay/maliyet metadata'sı.
   - Görev sonucu ve içerik aktarımında veri sınıfı/izin kapısı.
   - Müşterinin ajan teknik ayarlarını değiştirememesi; Mobi AI servis/kurulum akışı.
   - Görsel çalışma alanının operasyonel görünüm olması; shell/terminal/uzaktan komut aracı olmaması.
   - Onay, ret, iptal ve fiili durdurma semantiği.
4. docs/architecture/ altında mimari hizalama raporu oluştur:
   - çelişki matrisi;
   - önerilen ADR değişiklikleri/yeni ADR taslakları;
   - merkezi SaaS ve müşteri data plane veri sorumlulukları;
   - tenant ve veri akış diyagramı;
   - güvenlik tehditleri ve test gereksinimleri;
   - açık kararlar ve bağımlılıklar.
5. docs/tasks/ altında P1-P5 geliştirme işlerini küçük, sıralı Hermes görevlerine böl. Her görevde kapsam, kapsam dışı, bağımlılık, dosya alanı, test/kanıt ve kabul kriteri olsun.
6. Ana ürün planını yalnızca açık yazım/bağlantı hataları için güncelle; kararları genişletme.
7. Bağımsız tutarlılık kontrolü yap: yeni plan MAI-01 ilkeleriyle çelişmemeli; müşteri içeriği ve sırlar varsayılan olarak merkezde tutulmamalı; PDP tek politika otoritesi kalmalı.
8. Sonuçları raporla: değişen dosyalar, commit SHA, test/denetim kanıtı, açık noktalar.

## Yasaklar

- Uygulama kodu, SQL migration, API endpoint, UI, deployment veya altyapı değişikliği yapma.
- Canlı müşteri ortamına bağlanma veya Hermes kurulumlarını değiştirme.
- Müşteri verisi, sır, token veya dosya içeriğini merkezi SaaS'a taşıma.
- PDP dışında ikinci bir politika otoritesi oluşturma.
- Danışman durdurmasını müşteri/Yönetici tarafından kaldırılabilir yapma.
- Arbitrary shell, browser terminal veya remote command özelliği önermeyi/uygulamayı.
- Var olmayan Hermes REST API veya yetenek varsayma.
- PR açma, merge etme veya D-01 dalına değişiklik taşıma.

## Tamamlanma ölçütü

- Mimari çelişki matrisi ve önerilen ADR taslakları yazılmış.
- P1-P5 için uygulanabilir görev dosyaları oluşturulmuş.
- D-01 ve D-01.1 dosyalarında değişiklik olmadığı doğrulanmış.
- MAI-01 güvenlik ilkeleri için açık bir tutarlılık kontrolü sunulmuş.
- Herhangi bir kod/altyapı/deployment değişikliği yapılmamış.
- Durum: READY_FOR_INDEPENDENT_REVIEW.

Bu görev bir planlama ve mimari dokümantasyon görevidir; uygulama veya canlıya alma yetkisi vermez.


---

## Ek kapsam — Birleşik Hermes işletim mimarisi

Ana planın 13–17. bölümleri bu görevin kapsamına dahildir. Aşağıdaki konular mimari hizalama raporunda ayrıca ele alınmalı ve görev kırılımına dönüştürülmelidir.

### A. Mobi AI iç Hermes organizasyonu
- Yönetici Hermes: koordinasyon; politika/insan yetkisi yok.
- Ürün ve Yazılım Hermes: GitHub görevleri, dokümantasyon, test/kanıt ve release hazırlığı.
- Operasyon Hermes: onboarding, kurulum/sürüm/sağlık, destek ve servis talepleri.
- Araştırma ve İş Geliştirme Hermes: pazar ve fırsat araştırması.
- Danışman Hermes: MAI-01 bağımsız güvenlik/politika kontrolü ve stop.
- Başlangıçta roller aynı altyapıda çalışabilse de kimlik, profil, hafıza, araç izinleri, sırlar, bütçe, görev kapsamı ve audit ayrımı belgelenmelidir.
- İç ajanların müşteri ortamlarına erişimi sınırlı, tenant-bound ve denetlenebilir olmalıdır.

### B. Tenant başına Müşteri İlişkileri Hermes Ajanı
Her firma için ayrı kimlik ve tenant'a özel hafıza kullanan Customer Success & Relationship Agent tasarla. Görevleri:
- Firma profili, faaliyet alanı, iş modeli ve yetkili müşteri kişilerini öğrenmek.
- İstek, ihtiyaç, şikâyet, beklenti ve geliştirme taleplerini kaydetmek.
- Talepleri kategori/öncelik/etki/aciliyet/sorumlu/durum/hedef tarih ile izlemek.
- Açık talepleri ve çözümleri takip etmek; müşteri durum ve memnuniyet raporları hazırlamak.
- İzinli kullanım ve dijital çalışan performans metadata'sından iyileştirme fırsatları çıkarmak.
- Talepleri Mobi AI iç operasyon/uzman kuyruklarına yönlendirmek ve müşteriye durum bilgisi vermek.

Sınırlar:
- Ajan yalnızca kendi tenant verisine ve izinli metadata'ya erişir.
- Başka tenant hafızası, konuşması, dosyası veya ticari bilgisine erişemez.
- Teknik ajan kuramaz/kaldıramaz; Hermes, entegrasyon, model, rol, bütçe veya güvenlik ayarı değiştiremez.
- Müşteri talebini kendi başına teknik yürütmeye dönüştüremez; servis talebi/iç görev açar.
- Ticari taahhüt, fiyat/sözleşme değişikliği, harcama, veri aktarım izni, yetki değişikliği ve kritik iletişim insan onayına tabidir.
- Müşteriye mesaj gönderme yetkisi kanal, alıcı, konu ve kapsam bazında ayrıca tanımlanır.
- Müşteri offboarding sürecinde hafıza ve açık talepler kontrollü devredilir/saklanır/silinir.

### C. İki alanlı Business Center
- Mobi AI Yönetim Konsolu: yalnızca yetkili Mobi AI personeli; SaaS health, tenant onboarding, müşteri Hermes envanteri, iç ajan görevleri, GitHub/CI kanıtları, destek, sürüm, maliyet ve audit.
- Müşteri çalışma alanı: yalnızca ilgili tenant; dijital çalışanlar, görevler, izinli sonuçlar, onaylar, maliyet, raporlar ve servis talepleri.
- Rol, API, veri ve oturum sınırları ayrıdır; Mobi AI personel rolü müşteri rolüyle birleştirilmez.
- Yönetim Konsolu keyfi shell, terminal, müşteri DB erişimi veya remote command sağlamaz.

### D. Uçtan uca operasyon akışı
Kurucu/yetkili insan → Yönetici Hermes → uzman iç Hermes ajanı → gerekiyorsa Danışman/MAI-01 kontrolü → insan onayı → müşteri tenant'ındaki izole Hermes ortamı → izinli sonuç/metadata → ilgili Business Center alanı.
Müşteri talebi → müşteri ilişkileri ajanı → sınıflandırma ve takip → iç uzman kuyruğu → güvenlik/yetki kontrolü → çözüm ve müşteri bilgilendirmesi.

## İlave yapılacaklar
1. Bu ek kapsamı mevcut platform mimarisi, ADR, veri modeli, güvenlik tehdit modeli ve roadmap ile karşılaştır.
2. İç Hermes organizasyonu için rol-yetki-araç-hafıza-bütçe matrisi hazırla.
3. Müşteri İlişkileri Ajanı için tenant veri modeli, hafıza sınırı, talep yaşam döngüsü, iletişim yetkisi, audit ve offboarding gereksinimlerini tanımla.
4. İki konsol alanının kimlik/rol/veri izolasyonunu ve test senaryolarını tanımla.
5. Bu alanları P0-P5'e bağımlılıklarıyla yerleştir; gerekiyorsa P0-A/P0-B/P0-C alt görevleri oluştur.
6. Tenantlar arası hafıza sızıntısı, yetkisiz müşteri iletişimi, yetkisiz teknik değişiklik, Danışman stop bypass ve müşteri içeriği egress riskleri için tehdit/test matrisi ekle.
7. Yeni görev dosyaları yalnızca dokümantasyon/planlama kapsamı taşımalı; her birinde açıkça uygulama izni verilmediği belirtilmeli.

## Ek tamamlanma ölçütleri
- İç Hermes organizasyon şeması ve yetki matrisi yazılmış.
- Her tenant için Müşteri İlişkileri Ajanı mimarisi ve talep yaşam döngüsü tanımlanmış.
- Tenant başına hafıza/veri izolasyonu ve çapraz tenant negatif testleri belirtilmiş.
- Müşteri iletişim yetkileri ve insan onay kapıları belgelenmiş.
- Mobi AI Yönetim Konsolu ile müşteri çalışma alanı ayrımı netleştirilmiş.
- İlgili P0-P5 görev dosyaları güncellenmiş veya yeni görev dosyaları oluşturulmuş.
- MAI-01 tek politika otoritesi, Danışman stop sınırı ve D-01/D-01.1 koruması bozulmamış.
- Kod, SQL, API, UI, altyapı, deployment veya canlı müşteri ortamı değişikliği yapılmamış.
- Son durum READY_FOR_INDEPENDENT_REVIEW; PR/merge yok.
