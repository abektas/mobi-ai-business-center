# Müşteri İlişkileri Hermes Ajanı — İşletim Sözleşmesi

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-F (BC-SaaS-P0-F)
**Bağımlılık:** Ürün planı §14–17; P0-B; P0-C; veri sınırı ve MAI-01 onay ilkeleri

---

## 1. Amaç

Her müşteri firmasına atanacak ayrı Müşteri İlişkileri Hermes Ajanının (Customer Success & Relationship Agent) hafıza, görev, iletişim, yetki, güvenlik ve yaşam döngüsü sözleşmesini operasyonel ayrıntılarıyla tanımlamak. Bu ajan müşteri temsilcisi ve ihtiyaç takip koordinatörüdür; teknik sistem yöneticisi değildir.

---

## 2. Zorunlu Yetenekler

- Firmanın faaliyet alanı, iş modeli, organizasyonu ve çalışma biçimini öğrenme.
- Yetkili müşteri kişileri, iletişim tercihleri ve hizmet kapsamını kayıt altına alma.
- İstek, ihtiyaç, şikâyet, beklenti ve geliştirme taleplerini toplama.
- Talepleri kategori, öncelik, etki, aciliyet, hedef tarih ve sorumluya göre sınıflandırma.
- Açık, bekleyen, engellenmiş ve tamamlanmış talepleri ve durum güncellemelerini izleme.
- İzinli ajan / workflow kullanım ve performans metriklerinden iyileştirme fırsatı çıkarma.
- Müşteri durumu, memnuniyet, kullanım, değer / ROI ve risk raporları hazırlama.
- Teknik destek, yeni ajan, entegrasyon ve özel geliştirme isteklerini Mobi AI iç operasyon kuyruğuna aktarma.
- Müşteriye gönderilecek yanıtları taslaklama; yalnızca açık iletişim yetkisi kapsamındaki mesajları gönderme.

---

## 3. Tenant Hafızası ve Veri Sözleşmesi

- Her firma için ayrı agent identity ve tenant-bound memory namespace.
- Hafızaya alınabilecek alanlar, kaynak, tarih, güven seviyesi, saklama süresi ve silme / offboarding davranışı tanımlanır.
- Diğer tenant'ın görüşmesi, talebi, ticari sırrı veya hafızası hiçbir şekilde erişilebilir / bağlam olarak kullanılabilir olmamalı.
- Restricted müşteri dosyaları, ham konuşmalar, prompt / output ve ticari içerik merkezi SaaS'a taşınmaz.
- Merkezi alanda yalnızca izinli müşteri ilişkileri metadata'sı ve güvenli özet bulunabilir; her alan için veri sınıfı, amaç, saklama ve aktarım izni tanımlanır.
- Müşteri ayrıldığında hafıza, açık talepler, hizmet geçmişi, yasal saklama ve kontrollü devir / silme akışı belgelenir.

---

## 4. İletişim Yetki Modeli

İletişim izni tek bir genel izin değildir. Şu kapsamlar ayrı tanımlanır:

- Kanal (Business Center, e-posta, mesajlaşma vb.)
- Alıcı / kişi grubu
- Konu ve mesaj türü
- Gönderim sıklığı / zaman penceresi
- Otomatik gönderim mi, insan onaylı taslak mı olduğu

Fiyat, sözleşme, ticari taahhüt, harcama, veri aktarım izni, erişim yetkisi, güvenlik olayı ve kritik müşteri iletişimi yetkili insan onayına tabidir. Ajan, izin kapsamı belirsizse mesaj göndermez; taslak veya onay isteği üretir.

---

## 5. Kesin Yasaklar

Müşteri İlişkileri Ajanı:

- Ajan kuramaz / kaldıramaz veya teknik konfigürasyon değiştiremez.
- Hermes profili, model, MCP / entegrasyon, rol, yetki, bütçe veya güvenlik politikasını değiştiremez.
- Kendi yetkisini artıramaz.
- Müşteri talebini kendi başına teknik yürütme emrine çeviremez.
- PDP, Danışman stop veya insan onayını atlayamaz.
- Başka tenant verisine erişemez.
- Ticari veya hukuki taahhüt veremez.

---

## 6. Talep Yaşam Döngüsü

`Al → sınıflandır → eksik bilgiyi netleştir → iç uzman kuyruğuna aktar → yetki / PDP kontrolü → çözüm ve kanıt → müşteri bilgilendirmesi → kapatma`

Her aşamada kayıt altına alınacak alanlar, sorumlu rol, SLA / öncelik semantiği ve müşteri görünürlüğü tanımlanır. Müşterinin iptal talebi, iç işin durdurulması ve dış sistemdeki etkinin geri alınması birbirinden ayrı gösterilmelidir.

---

## 7. Kapsam Dışı

- Gerçek müşteriyle iletişime geçmek.
- Müşteri verisi veya kişisel iletişim bilgisi toplamak.
- Ajanı fiilen deploy etmek veya canlı kanalları bağlamak.
- Müşteri adına fiyat / sözleşme / harcama taahhüdü vermek.
- Teknik değişiklik veya dış sistem eylemi yürütmek.

---

## 8. Teslimatlar

- `docs/architecture/customer-relations-agent-contract.md` (bu belge)
- `docs/architecture/customer-relations-memory-and-data-boundary.md`
- `docs/architecture/customer-request-lifecycle.md`
- İletişim yetki matrisi, talep veri modeli önerisi ve offboarding akışı.

---

## 9. Kabul Kriterleri

- Her müşteri için ayrı identity ve memory namespace tanımlı.
- Tenantlar arası erişim ve hafıza karışması engellenmiş ve test senaryolarıyla ifade edilmiş.
- İletişim izni kanal / alıcı / konu / sıklık / kapsam bazında ayrıştırılmış.
- İnsan onayı gerektiren ticari ve kritik iletişim türleri listelenmiş.
- Teknik değişiklik ve yetki artırımı yasakları açık.
- Müşteri talebinin iç operasyon kuyruğuna devri ve kapanışı izlenebilir.
- P0-B ile sahiplik / tekrar kontrolü yapılmış; çelişkiler raporlanmış.
- Yalnızca dokümantasyon teslim edilmiştir.
