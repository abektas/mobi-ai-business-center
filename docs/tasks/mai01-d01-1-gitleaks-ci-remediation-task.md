# MAI-01 D-01.1 — Gitleaks CI engeli ve rapor doğruluğu

**Durum:** READY_FOR_HERMES  
**Dal:** `feature/mai01-d01-approval-and-d011`  
**Son doğrulanan HEAD:** `cdb12e1304dba2162e0996f3e6d2433d791019c8`

## Bağımsız inceleme kanıtı

GitHub Actions run #2:
https://github.com/abektas/mobi-ai-business-center/actions/runs/50632222984

Head SHA: `cdb12e1304dba2162e0996f3e6d2433d791019c8`  
Sonuç: `failure`

Job sonuçları:
- lint: success
- typecheck: success
- test: success
- build: success
- dependency-audit: success
- docker-build: success
- mock-guard-negative: success
- secret-scan: failure

Gitleaks job logunda `generic-api-key` kuralı iki bulgu üretmiştir:
- `FINAL.md:39`
- `docs/tasks/mai01-d01-1-completion-report.md:131`

İki satırda da `Mai01Konnektor` metninin bulunduğu test sayımı satırı işaretlenmiştir. Gitleaks logundaki değerler redakte edilmiştir. Bu nedenle bulgunun yanlış pozitif olduğu henüz kesin kabul edilmemelidir.

## Yapılacaklar

1. İki bulguyu kaynak dosyalar ve gitleaks kural davranışı üzerinden incele. Gerçek credential/secret olmadığını kanıtla. Gerçek secret şüphesi varsa değeri yazdırma; güvenli rotasyon ve temizleme prosedürünü uygula.
2. Yanlış pozitif olduğu doğrulanırsa en dar düzeltmeyi yap. Tercih sırası: metni/örnek gösterimini güvenli ve anlamı koruyan biçimde değiştir; bu mümkün değilse yalnızca doğrulanan satır/kural için dar kapsamlı allowlist kullan ve gerekçesini belgeleyerek ekle. Gitleaks'i kaldırma, taramayı kapatma, genel `allowlist` veya geniş regex istisnası ekleme.
3. Workflow'daki iki `step-security/harden-runner@v2` adımını incele. İkinci adımın boş `allowed-endpoints` ile tekrarlanmasının gereksiz olup olmadığını belirle; gerekiyorsa tek ve açık yapılandırmaya indir. Gitleaks action logunda `args` girdisinin desteklenmediği uyarısını da düzelt; tarama davranışını varsayımla değiştirme.
4. CI workflow'u yeniden push ile çalıştır. Yeni run URL'sini, run ID/head SHA'yı ve her job sonucunu raporla. Gitleaks job'ı PASS olmadan D-01.1 kabul edildi yazma.
5. `docs/tasks/mai01-d01-1-completion-report.md` dosyasını gerçek kanıtla düzelt:
   - Uygulama kodu commit'i, CI workflow commit'i ve rapor güncelleme commit'ini birbirinden ayır.
   - Raporun `Commit: 205991c` satırının neyi temsil ettiğini doğru tanımla; uygulama commit'i olarak sunma.
   - Eski nested workflow yolu `business-center-api/.github/workflows/ci.yml` ifadesini güncel depo-kökü yolu ile tutarlı hale getir.
   - `npm install` bölümündeki 12 açık (5 moderate, 7 high) ile production audit 0 açık bilgisini ayır. Tam audit çıktısı yoksa tam audit PASS iddiası yazma.
   - Önceki CI run'ın başarısız olduğunu ve gitleaks bulgusunun nasıl çözüldüğünü açıkça kaydet.
6. Değişiklikleri yalnızca bu dalda commit/push et. Çalışma ağacının temizliğini ve son SHA'yı doğrula.

## Kabul koşulları

- Gerçek secret olmadığı doğrulanmış veya varsa güvenli biçimde ele alınmış.
- Gitleaks CI job'ı yeni run'da PASS.
- Tüm diğer CI job'ları PASS.
- Rapor commit ayrımlarını ve audit kapsamını doğru anlatıyor.
- Yeni run'ın head SHA'sı, branch HEAD ve rapordaki CI commit SHA eşleşiyor.
- Yerel test kanıtı ile GitHub Actions kanıtı ayrılmış.

## Sınırlar

Yalnızca bu dalda çalış. Commit/push serbest. main, PR, merge, deployment, D-01.2, D-01.3…D-01.13 ve D-02…D-08 yok. Frontend uygulama koduna, canlı servislere, Cloudflare'a ve production secret'larına dokunma.