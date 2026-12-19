# MAI-01 D-01 R12 — Son Kritik Engellerin Kapatılması

Başlangıç: 1c4f21a561e09e75a6a4e6c8c1209b8ef77e41f7
Branch: feature/mai01-d01-r12-final-blocker-closure

## Amaç
R11 bağımsız incelemesinde kalan dört kritik teknik çelişkiyi tek seferde düzelt. Kapsam dışı belge temizliği yapma.

## R12-1 JCS örnek doğruluğu
- RFC 8785 §3.2.2.3 / ECMAScript NumberToString ile tüm örnekleri yeniden doğrula.
- 1e10 girdisinin JCS sayı çıktısı 10000000000 olmalıdır; 1e-7 bilimsel gösterimi korunur.
- Örneklerde girdinin JSON metni ile kanonik UTF-8 çıktısını ayrı göster.
- Üç örneğin her birini bağımsız test vektörü gibi ver; hash algoritması SHA-256 ise hash girdisi byte'larının tam olarak hangi kanonik JSON olduğunu belirt. Hash değerini hesaplamadıysan uydurma.
- Mimari ve breakdown aynı kurala sahip olsun.

## R12-2 Tenant kolon politikası
- Architecture §2.1, §4.1, §4.2 ve implementation breakdown arasında tenant_id zorunluluğunu tekleştir.
- Tenant başına ayrı DB olduğu için tenant_id kolonunun gerekli olmadığı tabloları açıkça belirle; gerekli olduğu tablolarda NOT NULL + tenant_identity FK DDL'sini göster.
- “Tüm tenant tablolarında zorunlu FK” gibi kanıtsız genellemeleri kaldır. Tam tablo envanteri sun.
- tenant_identity CHECK yalnızca en fazla bir sabit kimlik satırına izin verir; satırın varlığını bootstrap + readiness gate sağlar. İkisini karıştırma.

## R12-3 Güvenli rollback
- D-01.1…D-01.13 için 13 ayrı satır tut.
- Mock PDP, middleware/route/Advisor stop kapatma veya bypass, Vault dev/env fallback, audit trigger/REVOKE kaldırma, test skip, CSP report-only ile güvenlik zayıflatma ve kanıtsız migration DOWN seçeneklerini rollback olarak tamamen çıkar.
- Her görevde güvenli önceki sürüme dönüşün ön koşulunu ve doğrulamasını belirt.
- Veri şeması/uyumluluk kanıtı yoksa migration DOWN yasak; sonuç NO ROLLBACK — FAIL-CLOSED.
- Eski tabloyu yalnızca PROHIBITED etiketiyle bırakmak yeterli değil; uygulanabilir rollback seçeneği olarak görünmemeli.
- Mimari ve breakdown tablosu birebir aynı olsun.

## R12-4 Audit atomikliği
- pg_advisory_xact_lock veya eşdeğer seri hale getiren transaction kilidi zorunlu olsun.
- Kilit kaldırma, bypass veya yalnız uygulama seviyesinde sıra üretme yasak olsun.
- Tek transaction içinde lock → head read/lock → seq/prev_hash → event_hash → append insert → head update → commit akışını açıkça tanımla.
- Hata/rollback durumunda log insert ve head update birlikte geri alınmalı; retry idempotency ile aynı olayı ikinci kez yazmamalı.
- Key rotation eski kayıtların doğrulanabilirliğini bozmamalı.
- Mimari ve breakdown tutarlı olsun.

## Dosya sınırı
Yalnızca:
1. docs/architecture/mai01-trusted-server-and-data-architecture.md
2. docs/tasks/mai01-d01-implementation-breakdown.md
3. docs/tasks/mai01-d01-r12-final-blocker-closure-report.md

R11 görevini ve tarihsel raporları değiştirme.

## Yasaklar
Kod, SQL/migration uygulaması, test kodu, altyapı, Docker/VPS, Vault/DB, deployment, canlı sistem, PR, merge, main veya D-02 işlemi yok.

## Teslim
- Dört bulgu için eski ifade → düzeltme → bölüm/kanıt matrisi.
- JCS vektörlerini RFC'ye göre doğrula.
- Tenant tablosu ve kolon envanterini göster.
- 13 rollback satırının tamamını iki belgede karşılaştır.
- Audit transaction sözleşmesini doğrula.
- Sadece gerçek kanıtla PASS ver; çalışma ağacını temiz doğrula.
- Sonuç READY_FOR_INDEPENDENT_REVIEW veya REVISION_REQUIRED.
- Bu görev D-01 onayı veya D-02 izni değildir.
