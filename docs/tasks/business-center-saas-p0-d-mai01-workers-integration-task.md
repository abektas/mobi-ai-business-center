# P0-D — Business Center ve MAI-01 / Workers Entegrasyon Sözleşmesi

**Görev ID:** BC-SaaS-P0-D  
**Öncelik:** P0 — Mimari / entegrasyon hazırlığı  
**Durum:** READY_FOR_HERMES  
**Hedef depo:** `abektas/mobi-ai-business-center`  
**İlgili depo:** `abektas/mobi-ai-workers` (mevcut kaynak ve erişim durumu doğrulanmalı)  
**Bağımlılıklar:** Ürün planı §2, §3, §7, §10, §12; hizalama raporu; P0 ana görev; mevcut MAI-01 karar ve PDP belgeleri.

## 1. Amaç

Mobi AI Business Center'ı ana ürün ve merkezi SaaS kontrol düzlemi; MAI-01 / Workers'ı ise müşteri ortamında çalışan bağımsız politika ve güvenlik bileşeni olarak konumlandıran uygulanabilir entegrasyon mimarisini tanımla.

**Depoları fiziksel olarak birleştirme.** Business Center ve Workers ayrı depolarda kalır; entegrasyon açık, sürümlenmiş ve test edilebilir API/olay sözleşmeleri üzerinden tasarlanır.

## 2. Değişmez kararlar

- Business Center ana ürün, müşteri arayüzü ve merkezi SaaS kontrol düzlemidir.
- MAI-01 / Workers; ajan kimliği ve yetkisi, görev/eylem sınırları, PDP kararı, insan onayı, bütçe kontrolü, Danışman durdurması ve audit için güvenlik katmanıdır.
- PDP'nin tek politika otoritesi müşteri tarafındaki MAI-01 bileşenidir. Merkezi SaaS, Hermes veya Yönetici Hermes PDP kararını geçersiz kılamaz.
- Hermes ve Workers müşteri bilgisayarında veya müşteriye tahsis edilmiş izole sunucu/VPS ortamında çalışır.
- Müşterinin özel dosyaları, hafızası, promptları, ham çıktıları, ticari verileri, sırları ve MCP/OAuth tokenları merkezi SaaS'a taşınmaz.
- Merkezi SaaS'a yalnızca açıkça izin verilen asgari operasyon metadata'sı ve güvenli sonuç özeti aktarılır.
- Müşteri ortamı merkezi SaaS'a tenant-bound outbound mTLS bağlantısını kendisi başlatır.
- Keyfi uzaktan komut, shell, terminal, dosya sistemi veya müşteri DB erişimi oluşturulmaz.
- D-01/D-01.1 kapsamı, dosyaları, kabul kriterleri ve sırası değiştirilmez.

## 3. İş kapsamı

1. Workers deposunun erişilebilirliğini ve gerçek kaynak durumunu incele:
   - Repo, branch, commit SHA, tags ve son commit geçmişi.
   - Python kaynak dosyaları, testler, paketleme/build dosyaları ve CI workflow'ları.
   - Yalnızca .pyc veya derleme çıktısı varsa bunu açıkça belirt; kaynak kod varmış gibi davranma.
   - Önceden raporlanan kural/test sayıları ancak ilgili kaynak ve test çıktılarıyla doğrulanırsa kabul edilir.
2. Business Center ve Workers sorumluluk sınırlarını gösteren C4/context ve deployment diyagramları hazırla.
3. Entegrasyon sözleşmesini tanımla:
   - PDP request/response şeması ve sürümleme.
   - ALLOW / DENY / REQUIRE_APPROVAL semantiği.
   - Tenant, agent, task, action, approval ve correlation kimlikleri.
   - İmzalı, tenant-bound, süreli talimat ve replay koruması.
   - Timeout, retry, idempotency, sıra/olay bütünlüğü ve bağlantı kesintisi davranışı.
   - Audit olayları ve güvenli metadata aktarım allowlist'i.
4. Hermes → yerel PDP → izinli eylem → olay/audit → müşteri connector → Business Center akışını tanımla.
5. PDP DENY veya REQUIRE_APPROVAL sonucunda eylemin başlamadığını; Danışman stop durumunun tüm yürütme yollarını kestiğini doğrulayacak test senaryoları yaz.
6. Workers ve Business Center arasında hangi API/SDK/event contract'ın hangi depoda sahiplenileceğini belirt.
7. Sürüm uyumluluğu, minimum desteklenen sürüm, yükseltme/rollback ve geriye dönük uyumluluk politikasını öner.

## 4. Kapsam dışı

- Kod, API, SQL, migration, UI veya altyapı değişikliği.
- Depoları birleştirme, kod kopyalama veya kontrolsüz cherry-pick.
- Canlı müşteri sistemine bağlanma veya müşteri verisi çekme.
- D-01/D-01.1 dosyalarını veya kabul kapılarını değiştirme.
- Yeni politika kuralını onaysız yürürlüğe koyma.

## 5. Teslimatlar

- `docs/architecture/mai01-workers-business-center-integration.md`
- `docs/architecture/mai01-workers-source-provenance-audit.md`
- Gerekirse yalnızca dokümantasyon amaçlı API/event şema örnekleri.
- `docs/tasks/` altında sonraki uygulama işlerine ayrılabilecek, bağımlılıkları belirlenmiş task önerileri.

## 6. Kabul kriterleri

- Workers kaynak kodunun hangi repo/branch/commit'te bulunduğu kanıtla belirtilir; bulunamıyorsa BLOCKED olarak raporlanır.
- Business Center ile Workers'ın sorumlulukları ve güven sınırları çakışmasızdır.
- PDP tek otorite olarak kalır ve merkezden atlanamaz.
- Müşteri verisi egress sınırı ve izinli metadata listesi açıkça tanımlıdır.
- Tenant-bound outbound mTLS ve imzalı talimat akışı belgelenmiştir.
- DENY, REQUIRE_APPROVAL, Danışman stop, replay, timeout ve bağlantı kesintisi için test matrisi vardır.
- Hiçbir repo birleştirme veya uygulama değişikliği yapılmamıştır.

## 7. Raporlama

Her iddia için dosya yolu, commit SHA, test/CI çıktısı veya kaynak referansı ver. Doğrulanamayanı varsayım olarak değil, açık BLOCKED/UNKNOWN olarak işaretle.