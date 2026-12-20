# MAI-01 — Ana Proje Kritik Yol ve İlerleme Görevi

**Dal:** `feature/mai01-main-project-critical-path`
**Taban:** `a413d584940d2ff8de84d810c4f7ffd778c94940`
**Amaç:** MAI-01 ana ürününü tamamlamaya odaklanmak; tekrar eden dokümantasyon düzeltmeleri yerine gerçek ürün ilerleme yolunu belirlemek.

## 1. Mevcut kapılar

- D-01 tasarımı `READY_FOR_HUMAN_APPROVAL` olarak insan kararını beklemektedir. Bu etiket Hermes tarafından `APPROVED` yapılamaz.
- D-01 insan onayı olmadan D-02 veya sonraki aşamaların güven sınırını etkileyen uygulamasına başlanamaz.
- Bu görev D-01 onayı veya D-02 uygulama izni değildir.
- Önceki R12 incelemesini ve kapatılmış hükümleri yeniden açma. Yeni ve somut bir güvenlik çelişkisi bulmadıkça eski belgeleri yeniden düzeltme.

## 2. Yapılacak iş

Mevcut repository'yi ve güncel ana proje belgelerini incele. Kod tabanında zaten bulunan gerçek özellikleri dosya/test kanıtıyla doğrula. Sonra yalnızca aşağıdaki çıktıyı üret:

1. **Ürün kapsamı:** Business Center, tenant-local Hermes, PDP/MAI-01, müşteri veri sınırı ve bağlantı katmanının nihai sorumlulukları.
2. **Gerçek mevcut durum:** Tamamlandı / kısmi / yok / doğrulanamadı sınıflandırması. Her satıra dosya yolu veya test kanıtı ekle.
3. **Kritik yol:** Ürünü müşteriye sunulabilir hale getirmek için gereken en fazla 8 ana iş paketi; bağımlılıkları ve sıralarıyla.
4. **D-01 öncesi paralel işler:** D-01 onayı olmadan güvenlik kapısını aşmadan ilerletilebilecek işler. Yoksa açıkça “yok” de.
5. **Onay kapısına bağlı işler:** D-01 ve D-02…D-08 gibi insan kararı gerektiren aşamaları açıkça ayır.
6. **En yakın sonraki görev:** Tek bir önerilen görev; kapsamı, teslim ölçütleri ve neden kritik olduğu.

## 3. Kapsam sınırları

- Bu görev yalnızca inceleme ve planlama belgesi üretir.
- Kod, SQL, migration, schema, test kodu, altyapı, Docker, CI/CD, deployment veya canlı bağlantı değişikliği yapma.
- PR açma, merge etme veya `main` dalına yazma.
- Yeni politika veya yetki icat etme; onaylanmış MAI-01 kararlarını değiştirme.
- D-01 dokümanlarında kozmetik düzeltme veya yeni tutarlılık turu başlatma.
- Belirsizliği varsayımla kapatma; “doğrulanamadı” olarak işaretle.

## 4. Teslim

Tek dosya oluştur:

`docs/tasks/mai01-main-project-critical-path-report.md`

Rapor kısa, kanıta dayalı ve karar odaklı olsun. Gereksiz mimari tekrar, genel tavsiye veya yeni karar soruları ekleme. En fazla 8 ana iş paketi listele.

## 5. Doğrulama ve sonuç

- Raporun her tamamlandı iddiası repository dosyası veya test çıktısıyla desteklenmeli.
- D-01 insan onayının verilmediği açıkça korunmalı.
- Sonuç etiketi yalnızca `READY_FOR_NEXT_HUMAN_DECISION` veya `BLOCKED` olabilir.
- Tek inceleme ve tek doğrulama geçişi yap. İkinci bir düzeltme döngüsü başlatma.
- İş sonunda commit SHA, değişen dosyalar ve doğrulama sonucunu bildir.

**Bu görev ürün uygulama izni değildir.**
