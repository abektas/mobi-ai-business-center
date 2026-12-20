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
