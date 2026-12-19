# MAI-01 D-01 R11 — Kritik Sözleşme Kapatma Görevi

## Amaç
R10 bağımsız incelemesinde açık kalan ve D-01 güvenlik/mimari onayını doğrudan engelleyen konuları tek turda kapat. Kozmetik belge düzenlemesi yapma. Arama/grep sonuçlarını tek başına kabul kanıtı sayma.

- Repo: `abektas/mobi-ai-business-center`
- Branch: `feature/mai01-d01-r11-critical-closure`
- Başlangıç commit: `1d746f2f40fe11daac1ee41667122c2bacd62ea0`
- Çalışma türü: Yalnızca dokümantasyon sözleşmesi düzeltmesi.
- Sonuç: `READY_FOR_INDEPENDENT_REVIEW` veya `REVISION_REQUIRED`.

## Kapsam — yalnızca 4 kritik iş paketi

### R11-1 — RFC 8785 / JCS kesin doğruluğu
Mimari belge ve implementation breakdown'daki tüm JCS açıklamalarını tek, standartla uyumlu sözleşmeye getir:
- JCS Unicode NFC/NFD normalizasyonu yapmaz; string değerlerini uygulama seviyesinde normalize ettiğini iddia etme.
- Nesne property adları UTF-16 code unit sırasına göre sıralanır; Unicode code point/ASCII sıralaması deme.
- Sayı serileştirmesi ECMAScript uyumlu kurallara tabidir; bilimsel gösterimi genel olarak yasaklama.
- JSON `null` null kalır; stringe dönüştürülmez.
- Gereksiz whitespace üretilmez; tüm whitespace'i tek boşluğa indirgeme gibi bir kural yazma.
- Duplicate property names reddedilir.
- Kanonik JSON UTF-8 olarak kodlanır; hash/signature girdisi açıkça tanımlanır.
- En az üç somut örnek ekle: null, NFC/NFD olarak farklı Unicode dizileri, üstel gösterim gerektiren sayı. Beklenen JCS çıktısını ve hash girdisi byte dizisinin nasıl oluştuğunu belirt; örnekleri RFC 8785 ile çelişmeyecek şekilde doğrula.
- PDP request/response ve audit/event imzalarında aynı canonicalization sözleşmesini kullan; farklı/örtük serializer kabul etme.

### R11-2 — Tenant-per-DB kimlik ve veri bütünlüğü
- `tenant_identity` sabit UUID CHECK kısıtı en fazla bir satırı garanti eder; tek başına satırın varlığını garanti etmez. Belgelerde bu ayrımı açıkça yap.
- “Exactly one” iddiası ancak bootstrap/provisioning transaction ve runtime readiness gate ile desteklenebilir: kimlik satırı yoksa tenant runtime kapalı/fail-closed; birden fazla satır DB constraint ile imkânsız.
- Bootstrap, restore, migration ve tenant DB yeniden oluşturma akışlarında kimlik satırının oluşturulması/doğrulanması ve değiştirilemezliği tanımlansın.
- Tüm tenant tabloları için tek bir `tenant_id` nullability/FK politikası belirle. Tenant-local FK kullanılacaksa ilgili DDL örneklerinde açıkça göster; merkezî `tenants` tablosuna FK/merkezî DB erişimi ekleme.
- `tenant_id` veri bütünlüğü içindir; tenant izolasyonunun güvenlik sınırı ayrı DB/credential/pool sınırıdır. Bunu açıkça belirt.
- Mimari ve implementation breakdown aynı modeli anlatsın.

### R11-3 — D-01.1…D-01.13 rollback ve fail-closed
- On üç görevin tamamı için ayrı ayrı rollback kararı ver; her satırda geri dönüşün güvenli olup olmadığı, ön koşul, doğrulama ve başarısızlık davranışı bulunsun.
- Middleware/PDP/Advisor stop kontrolünü devre dışı bırakma, mock PDP, route kapatma ile güvenlik kontrolünü atlama, audit trigger/REVOKE kaldırma, Vault dev mode veya env fallback, test atlama, veri/volume silme, kanıtsız destructive DOWN migration ve fail-open kesin yasak olsun.
- “Migration DOWN” otomatik güvenli seçenek olarak sunulmasın. Yalnızca kanıtlanmış geriye uyumluluk, yedek/restore prosedürü ve veri kaybı kontrolü varsa değerlendirilebilir; aksi halde `NO ROLLBACK — FAIL-CLOSED`.
- Güvenli geri dönüş: imzası doğrulanmış önceki artifact/config sürümüne dönme ve uyumlu veri şeması şartlarının doğrulanması. Güvenli değilse servis kapalı kalır.
- 13 görev tablosu mimari ve breakdown'da birebir tutarlı olsun.

### R11-4 — Audit bütünlüğü ve anahtar sahipliği
- Tenant-local `audit_head` ve `audit_log` ilişkisinin, tek head kaydı invariant'ının ve atomik append işleminin sözleşmesini tanımla: kilitleme/sıralama, önceki hash, yeni event hash, log insert, head update, commit/rollback.
- Eşzamanlı yazma, retry/idempotency, transaction rollback ve key rotation davranışını belirt.
- Hash-chain + append-only izinler gerçek WORM değildir; hiçbir yerde WORM olarak adlandırma.
- `tenant_audit_signing_key` tek isim olsun; private key tenant'a ait güvenli keystore/Vault/HSM alanında, public verification key ve bağımsız doğrulama/export süreci açıkça tanımlansın.
- Kontrol düzlemi anahtarlarıyla tenant audit imza anahtarlarını karıştırma.

## İzin verilen dosyalar
1. `docs/architecture/mai01-trusted-server-and-data-architecture.md`
2. `docs/tasks/mai01-d01-implementation-breakdown.md`
3. Yeni rapor: `docs/tasks/mai01-d01-r11-critical-closure-report.md`
4. Yalnızca R11-1…R11-4 için gerçekten gerekliyse checklist'teki ilgili kontrol açıklamaları. Biçim/numaralandırma genel temizliği yapma.

R10 görev dosyasını ve tarihsel R8/R9/R10 raporlarını değiştirme.

## Yasaklar
Kod, SQL migration uygulaması, uygulama/test kodu, workflow, Docker/VPS, Cloudflare, Vault/DB, deployment, canlı sistem, credential/secret işlemi, PR, merge, main push, başka branch veya D-02/D-03…D-08 çalışması yapma. D-01'i onaylama.

## Kanıt ve teslim
- Önce üç ana belgeyi ve R10 bulgularını oku; yalnızca arama sonuçlarına dayanma.
- Her R11 paketi için eski ifade → düzeltilmiş sözleşme → dosya/bölüm → teknik gerekçe matrisi hazırla.
- JCS örneklerini standarda göre tek tek doğrula.
- Tenant tablolarının tamamını, tenant_id nullability ve FK'leri envanterle; at-most-one ile runtime existence garantisini ayır.
- D-01.1…D-01.13 rollback tablosunda 13/13 satır bulunduğunu ve mimari/breakdown eşleşmesini doğrula.
- Audit append transaction ve key ownership sözleşmesini iki belgede karşılaştır.
- Açık kalan her kritik konuyu açıkça listele; kanıtsız PASS verme.
- Değişiklikleri yalnızca bu branch'e commit et; çalışma ağacının temiz olduğunu doğrula.
- Sonuç yalnızca `READY_FOR_INDEPENDENT_REVIEW` veya `REVISION_REQUIRED` olsun. Checklist `NOT REVIEWED` kalmalı.

## Onay sınırı
Bu görev yalnızca dokümantasyon düzeltmesidir. Teslim, D-01 tasarım onayı veya D-02 uygulama izni değildir. Bağımsız inceleme ve ayrıca insan kararı gerekir.
