# Hermes Görevi — P0 Envanter Kanıtı Son Kontrolü ve Bağımsız İnceleme Hazırlığı

**Durum:** READY_FOR_HERMES  
**Repo:** `abektas/mobi-ai-business-center`  
**Dal:** `feature/business-center-saas-product-plan`  
**Başlangıç commit'i:** `24170b166d815d98767d579114660ee0f715f0f4`  
**Öncelik:** P0  
**Çalışma türü:** Dokümantasyon ve kanıt doğrulama בלבד  
**Uygulama izni:** YOK

## Amaç

Önceki teslimatta kalan iki doğrulama boşluğunu kapat:
1. A=32, B=5, C=21, toplam=58 envanterinin sayım komutlarıyla gerçekten ve aynı kapsamda doğrulanması.
2. D-01/D-01.1 dokunulmazlığının tam commit aralığında diff üzerinden doğrulanması.

Ardından bağımsız inceleyici ataması için gereken paketi hazır tut. İnceleyici adı veya yetkisi uydurma; kullanıcı tarafından atanmadıkça atandı olarak gösterme.

## 1. Envanter sayımını yeniden üret

- Başlangıç commit'ini ve dal HEAD'ini doğrula.
- Kapsam A, B ve C'nin tam dosya yollarını ayrı ayrı listele.
- Her kapsamı kendi dosya listesi üzerinden say; regex eşleşme sayısını dosya sayısı yerine kullanma.
- B kapsamındaki 5 dosyanın her birinin sayım çıktısında bulunduğunu açıkça göster.
- C kapsamındaki 21 dosyanın her birinin sayım çıktısında bulunduğunu açıkça göster.
- A=32, B=5, C=21 ve A+B+C=58 sonuçlarını tek bir tekrarlanabilir komut veya script ile üret. Komutun kapsamı, filtreleri ve hariç tuttukları açık olmalı.
- Önceki “35 regex eşleşmesi = 32 A + 3 B” ifadesini incele. Bunun hangi dosyaları eşleştirdiğini göster; hatalı veya eksikse raporlarda düzelt.
- Dosya listesi ile sayım sonucu uyuşmuyorsa “58 doğrulandı” deme; farkı BLOCKED olarak kaydet.

## 2. D-01/D-01.1 tam diff kontrolü

- Gap-closure başlangıç commit'i `6003db3c1cb535e4f6df8551448bea2e4b59a00c` ile güncel dal HEAD'i arasındaki tüm değişen yolları çıkar.
- `mai01-d01` ve `mai01-d01.1` ailelerini path bazında filtrele.
- Sonuç boşsa komut çıktısı/kanıtı kaydet. Boş değilse hiçbir dosyayı değiştirme; derhal BLOCKED raporla.
- D-01 dosya sayısını ayrıca doğrula; dosya sayısı tek başına dokunulmazlık kanıtı değildir.
- D-01/D-01.1 içeriklerine, görevlerine, kararlarına, testlerine veya dallarına dokunma.

## 3. Belgeleri hizala

Aşağıdaki belgelerde envanter ve diff kanıtlarını tutarlı biçimde güncelle:
- `docs/architecture/business-center-saas-file-inventory-reconciliation.md`
- `docs/tasks/business-center-saas-task-register.md`
- `docs/architecture/business-center-saas-p0-progress-report.md`
- `docs/architecture/business-center-saas-p0-integrated-readiness-review.md`
- `docs/tasks/business-center-saas-p0-independent-review-request.md`

35 regex sonucu tam olarak neyi ölçüyorsa onu açıkça adlandır; 58 toplam envanterle karıştırma. Kanıt üretilmemişse NOT VERIFIED yaz.

## 4. Bağımsız inceleyici ataması

- İnceleme talebini ve paketini güncel commit SHA, tam dosya envanteri, sayım kanıtı, D-01 diff kanıtı, P0 kabul kriterleri ve açık blocker'larla güncelle.
- Önceki dokümantasyon yazımına katılmamış ayrı, yetkili mimari/güvenlik inceleyicisi atanması gerektiğini açıkça belirt.
- Yetkili inceleyici bilgisi mevcut değilse atama yapma; `REVIEWER NOT ASSIGNED — USER ACTION REQUIRED` durumunu koru.
- İnceleme yapılmadan PASS veya P0-H kapanışı verme.

## 5. Değişmez sınırlar

- Kod, SQL, migration, altyapı, deployment veya canlı bağlantı yok.
- D-01/D-01.1'e hiçbir şekilde dokunma; D-01.2 başlatma.
- ADR kabulü, insan kararı veya P1–P5 uygulaması yok.
- PR/merge/main değişikliği yok.
- P0-H `BLOCKED` kalacak; bağımsız inceleme ve gerekli insan kararları tamamlanmadan kapatılamaz.

## 6. Teslimat

- Tekrarlanabilir sayım komutları ve tam A/B/C dosya listeleri.
- Regex 35 sonucunun açıklaması veya düzeltilmiş kanıt.
- `6003db3..HEAD` tam diff yol listesi ve D-01/D-01.1 filtre sonucu.
- Güncellenmiş beş belge.
- Commit SHA, değişen dosyalar ve doğrulama sonuçları.
- İnceleyici atama durumu ve kullanıcıdan beklenen tek sonraki adım.

**Bitiş durumu:** Kanıtlar doğrulanırsa `EVIDENCE_RECONCILED — INDEPENDENT REVIEW PENDING`; aksi halde ilgili konu `BLOCKED / NOT VERIFIED`. P0-H her durumda bağımsız inceleme tamamlanana kadar `BLOCKED` kalır.
