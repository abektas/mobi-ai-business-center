# P0 Kalan Denetim Bulguları — İkinci Düzeltme Görevi

**Repo:** `abektas/mobi-ai-business-center`  
**Dal:** `feature/business-center-saas-product-plan`  
**Öncelik:** BLOCKER — P0-H BLOCKED kalacak  
**Görev türü:** Dokümantasyon, doğrulama betiği ve tekrarlanabilir test kanıtı  
**Başlangıç:** Göreve başlamadan önce gerçek branch HEAD'ini, çalışma ağacını ve önceki teslim commitini kaydet.

## Amaç

Önceki bağımsız teknik denetimde açık kalan bulguları kapat veya insan/bağımsız güvenlik kararı gerektirenleri açıkça BLOCKED/PROPOSED olarak bırak. İddia değil, tekrarlanabilir kanıt üret.

## Kesin kapsam sınırları

- Yalnızca bu görevde listelenen dokümanlar, envanter betiği ve test kanıtları değiştirilebilir.
- Uygulama/runtime/policy koduna dokunma.
- `mai01-d01*`, D-01, D-01.1 dosyalarını değiştirme; D-01/D-01.1 kararlarını veya kabul kriterlerini değiştirme.
- MAI-01 politika kurallarını değiştirme.
- Hiçbir ADR'yi ACCEPTED yapma; insan kararlarını verme veya varsayma.
- Workers deposunda merge/PR/branch değişikliği yapma.
- P0-H'yi kapatma, READY/APPROVED ilan etme veya bağımsız inceleme imzası üretme.
- Çalışma kapsamı dışı dosya değişikliği gerekiyorsa dur ve raporla.

## A. Envanter betiği: kapsamlar arası tekrar ve test kanıtı

Dosya: `docs/scripts/count_p0_inventory.sh`

1. A, B ve C listeleri arasında da yinelenen yolları reddet. Yalnızca her listenin kendi içindeki tekrar kontrolü yeterli değildir.
2. Toplam sayımın her dosya yolunu tam bir kez saydığını doğrula. Kategori kesişimi veya tekrar, sessiz çift sayım yaratmamalı.
3. Testleri repo içinde kalıcı, tek komutla çalıştırılabilir bir harness olarak ekle (ör. `docs/scripts/test_count_p0_inventory.sh`). Testler scratch dizinine veya geçici, teslim edilmeyen dosyalara bağlı olmasın.
4. En az şu pozitif/negatif senaryoları otomatikleştir:
   - Geçerli base/target ve beklenen envanterle PASS.
   - Geçersiz base commit → non-zero.
   - Geçersiz target commit → non-zero.
   - Başlangıç referansından hedefe D-01 yolu değişikliği → non-zero.
   - Envanterde listelenmiş eksik yol → non-zero.
   - A listesi içinde tekrar → non-zero.
   - A/B/C listeleri arasında tekrar → non-zero.
   - Boş kategori/listenin yanlışlıkla bir kayıt sayılmaması.
   - Git diff/komut hatasının PASS veya “değişiklik yok” olarak yutulmaması.
5. Her testte beklenen ve gerçek exit code'u, kısa stdout/stderr kanıtını kaydet. Testlerin gerçekten çalıştırıldığı komut ve sonucu raporda göster.
6. Betiği repo kökünden ve alt dizinden çalıştır; test harness'i temiz checkout koşulunu da doğrulasın veya bu doğrulamanın nasıl yapıldığını belgelendirsin.
7. Envanter sayıları değiştiyse yalnızca gerçek dosya ağacından yeniden hesapla; beklenen sayıları gerekçesiz güncelleme.

## B. P0-D: protokolün açık teknik boşlukları

İlgili dosyalar:
- `docs/architecture/mai01-workers-signed-command-and-approval-protocol.md`
- `docs/architecture/mai01-workers-business-center-integration.md`
- `docs/architecture/mai01-workers-source-provenance-audit.md`

Aşağıdaki konuları birbirinden ayırarak belgele:

### B1. Replay store
- Kalıcılık ve dayanıklılık modeli; tenant/ortam ayrımı.
- Replay kaydının anahtarı ve benzersizlik kuralı.
- TTL, saklama/temizleme ve kapasite sınırı.
- Eşzamanlı iki tüketim denemesinde atomik tek-kullanım garantisi.
- Depo erişilemez, dolu veya tutarsız olduğunda fail-closed davranış.
- Bu garantilerin hangi testlerle kanıtlanacağı.

### B2. Onay tüketimi ve idempotency
- Onayın hangi tam kapsam alanlarına bağlandığı (tenant, agent, task, action, payload hash, policy version, TTL, approver identity).
- Onay tüketiminin eylem başlatma ile atomik ilişkisi; crash/retry senaryoları.
- Idempotency anahtarı üretimi, kapsamı, saklama süresi ve aynı anahtarla farklı payload gelmesi davranışı.
- “Exactly once” gibi kanıtlanmamış garanti ifadeleri kullanma; gerçek teslim semantiğini açıkça belirt.

### B3. Event sıralaması ve kurtarma
- Tenant/akış bazlı sequence veya cursor tanımı.
- Gap detection, yeniden oynatma/snapshot ile recovery, duplicate ve out-of-order event davranışı.
- Cursor ilerletmenin dayanıklılık ve atomiklik koşulları.
- Event kaybı veya belirsiz sıra durumunda fail-safe davranış.
- Kabul testleri ve negatif test senaryoları.

### B4. Anahtar yaşam döngüsü
- Ed25519/JCS gibi önceki teknik seçimleri yalnızca **PROPOSED** olarak etiketle; bağımsız güvenlik onayı olmadan normatif/üretim onaylı gösterme.
- Key generation, protected storage, key-id binding, rotation, revocation, overlap/grace period, compromise response ve tenant/environment separation konularında açık gereksinim ve test kriterleri yaz.
- 90 gün rotasyon, 15 dakika TTL gibi değerleri onaylanmış karar gibi sunma; teknik öneri ve karar sahibi/karar durumu olarak ayır.

### B5. Offline reconnect ve egress
- Her queued command için reconnect anında imza, TTL, tenant binding, replay, güncel PDP, Danışman stop, onay geçerliliği ve idempotency kontrollerinin tekrarlandığını gereksinim olarak belirt.
- Süresi dolmuş, iptal edilmiş veya kapsamı değişmiş komut/onay otomatik çalışmamalı.
- Egress allowlist için alan adı, tür, max length, format, redaction ve negatif test kanıtını göster.

Her alt başlıkta şu etiketlerden birini kullan: `DOCUMENTED_REQUIREMENT`, `PROPOSED_NOT_APPROVED`, `EVIDENCE_MISSING`, `HUMAN_DECISION_REQUIRED`. Dokümantasyon eklemek tek başına teknik garantinin uygulandığını kanıtlamaz. Runtime/CI kanıtı yoksa bunu açıkça `EVIDENCE_MISSING` olarak bırak.

## C. P0-F: iletişim izni revoke yarış durumu

Dosya: `docs/architecture/customer-data-retention-and-communication-permissions.md`

1. Önceki grant/revoke durum makinesini koru ve revoke davranışını şu aşamalar için ayrı ayrı kesinleştir: queued, scheduled, pre-send, send-in-progress, provider-accepted, delivery-confirmed.
2. Mesaj gönderiminden hemen önce izin kontrolünün atomik/lineerleştirilebilir noktası ile revoke işleminin yarıştığı durumda kazanan kuralı tanımla.
3. Provider'a aktarılmış/in-flight mesajın geri alınamayabileceği durumu, sağlayıcı kabiliyetine bağlı sınırlama olarak açıkla; teslim garantisi uydurma.
4. Yeni test senaryoları ekle: revoke-before-send, revoke-vs-send race, duplicate worker, retry, provider timeout/unknown result, queued/scheduled cancellation ve provider-accepted-after-revoke.
5. Testler yalnızca dokümante edilmişse `TEST_SPECIFIED`; gerçekten çalıştırılmış otomatik test kanıtı varsa `TEST_EXECUTED` olarak işaretle. Çalıştırılmamış testleri PASS diye raporlama.

## D. İç Hermes yetki matrisi

Dosyalar:
- `docs/architecture/mobi-ai-internal-hermes-operating-model.md`
- `docs/architecture/mobi-ai-management-console-spec.md`

Mevcut rol/operasyon tablosunu aşağıdaki tüm boyutları kapsayan tek, tutarlı matrise dönüştür:
- Rol/ajan kimliği.
- Görev/operasyon.
- Kullanılabilir araçlar ve yasak araçlar.
- Veri sınıfı ve veri erişim kapsamı.
- Tenant kapsamı (tek tenant, çoklu tenant, merkezi operasyon).
- Bütçe/harcama sınırı ve limit sahibi.
- Onay gereksinimi ve onaylayan yetkili.
- Audit/kanıt gereksinimi.
- Danışman stop etkisi ve escalation yolu.

Yönetici, Ürün/Yazılım, Operasyon, Araştırma/İş Geliştirme ve Danışman rollerini ayrı ayrı işle. Bilinmeyen limit/izinleri uydurma; `OPEN — HUMAN DECISION REQUIRED` olarak bırak. Danışman stop'un tüm yürütme yollarını kestiği iddiası için gerçek enforcement kanıtı yoksa bunu tasarım gereksinimi olarak etiketle; uygulanmış güvence gibi sunma. Break-glass iki yetkili insan onayı gereksinimini PROPOSED/OPEN durumunda tut; insan kararı verme.

## E. Workers kaynak-provenance belgesindeki çelişki

Dosya: `docs/architecture/mai01-workers-source-provenance-audit.md`

1. Üst bölümlerdeki “clone/API/web erişimi engelli”, “dosyalar UNKNOWN” gibi artık güncel bulgularla çelişen ifadeleri düzelt.
2. Erişimin GitHub API/branch ref üzerinden sağlandığını, incelenen kaynak dalını ve incelenen commit/blob kimliklerini açıkça kaydet.
3. Şunları birbirinden ayır:
   - Kaynak dosyanın çalışma dalında erişilebilir olması.
   - `main` dalında bulunup bulunmaması.
   - Commit için Actions workflow run/combined status bulunup bulunmaması.
   - Release/production paketine dahil edilmesi.
   - Canlı Hermes/Business Center entegrasyonunun kanıtlanması.
4. Önceki incelemede doğrulanan `work/mobi-ai-architecture-review` / `cf18a7984cb29931564ef8f7844d8b15af3ac02c` bulgusunu güncel API verisiyle yeniden kontrol et. HEAD değişmişse yeni SHA'yı kullan.
5. Doğrulanamayan her iddiayı `NOT_VERIFIED` veya `BLOCKED` olarak bırak. Branch'te kaynak olması main/release/production entegrasyonu anlamına gelmez.
6. Eski ve yeni gözlemlerin tarihini ayır; belge içinde birbiriyle çelişen güncel durum ifadeleri bırakma.

## F. Rapor ve görev kayıtlarının uzlaştırılması

- `docs/architecture/business-center-saas-p0-integrated-readiness-review.md`
- `docs/architecture/business-center-saas-p0-self-consistency-audit.md`
- `docs/architecture/business-center-saas-p0-progress-report.md`
- `docs/tasks/business-center-saas-task-register.md`
- İlgili P0-D/P0-E/P0-F/P0-H görev belgeleri.

1. A–G durumlarını bu görevin gerçek kanıtlarına göre güncelle.
2. Dokümante edilmiş gereksinim, öneri, insan kararı ve uygulanmış/CI ile kanıtlanmış güvenceyi ayrı statülerde göster.
3. P0-D; replay/idempotency/event recovery/key lifecycle runtime kanıtı yoksa PARTIAL/BLOCKED kalmalı.
4. P0-F; revoke yarış testi çalıştırılmadıysa PARTIAL kalmalı.
5. P0-E; tam matris dokümante edilse bile gerçek Danışman stop enforcement kanıtı yoksa PARTIAL kalmalı.
6. P0-G Q-1…Q-10 insan kararları açık kalmalı.
7. P0-H mutlaka `BLOCKED — bağımsız yetkili inceleyici atanmamış/imza yok` olarak kalmalı.
8. Envanter sayımını kalıcı betik ve çalıştırılmış test çıktısıyla uzlaştır.

## Teslimat ve doğrulama

- Başlamadan önce HEAD ve çalışma ağacı durumunu raporla.
- Yalnızca izin verilen dosyalarda değişiklik yap.
- Envanter betiği ve test harness'ini gerçekten çalıştır; komutları, exit code'ları ve çıktıları kaydet.
- Markdown/link/path kontrollerini yap.
- `git diff --check` çalıştır.
- Değişen tüm yolları ve commit SHA'yı raporla.
- D-01/D-01.1 yollarının değişmediğini başlangıç commitine göre tam diff ile doğrula.
- CI çalışmadıysa “CI geçti” deme. Doküman değişikliği nedeniyle CI oluşmamışsa bunu belirt.
- Commit oluştur ve yalnızca `feature/business-center-saas-product-plan` dalına gönder; PR açma ve merge yapma.

## Nihai rapor formatı

1. Başlangıç HEAD / bitiş commit.
2. Değişen dosyalar.
3. A–F bulguları: CLOSED / PARTIAL / BLOCKED ve kanıt.
4. Envanter test matrisi: senaryo, beklenen sonuç, gerçek exit code, kanıt.
5. P0-D teknik konular: öneri ile onaylanmış gereksinim ayrımı.
6. P0-F revoke yarış testi durumu.
7. P0-E tam matris ve enforcement kanıtı ayrımı.
8. Workers kaynak-provenance güncel doğrulaması.
9. D-01/D-01.1 değişmediğinin diff kanıtı.
10. CI durumu ve bağımsız inceleme için kalan açık maddeler.

**Başarı tanımı:** Bu görev dokümantasyon ve test kanıtı boşluklarını azaltır. Tek başına P0-H kapanışı, üretim güvenlik onayı veya uygulama izni vermez.
