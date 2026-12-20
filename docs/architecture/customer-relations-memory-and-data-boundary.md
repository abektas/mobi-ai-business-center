# Müşteri İlişkileri Ajanı — Hafıza ve Veri Sınırı

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-F (BC-SaaS-P0-F)
**Bağımlılık:** Ürün planı §14; data-boundary.md; security-threat-model.md

---

## 1. Hafıza Sınırı

Her müşteri firma için ayrı tenant-bound memory namespace tanımlanır:

| Alan | Kaynak | Tarih | Güven seviyesi | Saklama süresi | Silme / offboarding |
|---|---|---|---|---|---|
| Müşteri profili | Müşteri panelinden | Kayıt anı | Düşük | Müşteri ilişkisi süresince | Kontrollü silme |
| Görüşme özeti | İletişim kayıtları | Görüşme tarihi | Orta | 2 yıl | Kontrollü silme |
| Talep kaydı | Müşteri talebi | Talep tarihi | Orta | 2 yıl | Kontrollü silme |
| Hizmet geçmişi | Mobi AI işlemleri | İşlem tarihi | Düşük | 2 yıl | Kontrollü silme |

Diğer tenant'ın görüşmesi, talebi, ticari sırrı veya hafızası hiçbir şekilde erişilebilir / bağlam olarak kullanılabilir olmamalı.

Restricted müşteri dosyaları, ham konuşmalar, prompt / output ve ticari içerik merkezi SaaS'a taşınmaz.

Merkezi alanda yalnızca izinli müşteri ilişkileri metadata'sı ve güvenli özet bulunabilir; her alan için veri sınıfı, amaç, saklama ve aktarım izni tanımlanır.

Müşteri ayrıldığında hafıza, açık talepler, hizmet geçmişi, yasal saklama ve kontrollü devir / silme akışı belgelenir.

---

## 2. Veri Sınıflandırması

| Sınıf | Örnek | Müşteri altyapısında mı? | Merkeze gönderilir mi? |
|---|---|---|---|
| restricted | Sözleşme, fiyat listesi, müşteri kayıdı, e-posta içeriği, şirket hafızası | Evet | Hayır |
| internal | İşçi rolü, iş akışı tanımı, araç izni | Evet | Hayır (meta veri dışında) |
| telemetry | Görev durumu, onay durumu, hata kodu, sağlık metrikleri | Evet | Evet (asgari) |
| control | Müşteri kaydı, lisans, sürüm, sağlık | Hayır (merkezi) | Evet (kontrol düzlemi) |

---

## 3. Merkeze Gönderilebilen Asgari Telemetri

| Alan | Amaç | Hassasiyet | Saklama süresi | Erişim yetkisi | Müşteri onayı |
|---|---|---|---|---|---|
| Ajan kimliği | İşçi tanımı ve izleme | Düşük | Müşteri ilişkisi süresince | Müşteri owner / admin | Gerekli |
| Ajan rolü | Rol bazlı yetki denetimi | Düşük | Müşteri ilişkisi süresince | Müşteri owner / admin | Gerekli |
| Çalışma durumu | Sağlık raporu, kontrol paneli | Düşük | 2 yıl | Müşteri tüm rolleri | Gerekli |
| Görev kimliği | Görev takibi | Orta | 2 yıl | Müşteri owner / admin / approver | Gerekli |
| Görev durumu | İş akışı görünümü | Orta | 2 yıl | Müşteri tüm rolleri | Gerekli |
| Görev başlangıç / bitiş zamanı | Performans ve SLA | Orta | 2 yıl | Müşteri tüm rolleri | Gerekli |
| Onay bekleyen işlem bilgisi | Onay merkezi görünümü | Orta | 2 yıl | Müşteri owner / admin / approver | Gerekli |
| Hata kodu | Güvenlik ve denetim | Yüksek | 2 yıl | Müşteri owner / admin / auditor | Gerekli |
| Güvenlik olayı kategorisi | Danışman denetimi | Yüksek | 2 yıl | Müşteri owner / admin / auditor | Gerekli |
| İzin verilen performans metrikleri | Verimlilik raporu | Düşük | 2 yıl | Müşteri tüm rolleri | Gerekli |
| Kullanım ve maliyet özeti | Faturalama | Orta | 2 yıl (muhasebe) | Müşteri owner / admin | Gerekli |

Kural: gönderilen her veri alanının amacı, saklama süresi, erişim yetkisi ve hassasiyet sınıfı tanımlanmalı. Bu liste dışında alan eklenemez.

---

## 4. Veri Dışa Aktarım ve Saklama

- Müşteri kendi verilerini, ajan faaliyet geçmişini, görev kayıtlarını, onayları, şirket hafızasını, şirkete özel skill'lerini ve konfigürasyonlarını standart / yeniden kullanılabilir formatlarda dışa aktarabilir (MAI-01 Karar 05).
- Hizmet sona erdiğinde şirket verileri silinir; yalnızca yürürlükteki hukukun zorunlu tuttuğu kayıtlar gerekli kapsam ve süreyle ayrı olarak tutulur (Karar 06).
- Denetim kaydı 2 yıl; görev verisi 2 yıl; belge müşteri politikasına bağlı.

---

## 5. Teslimatlar

- Bu belge (`docs/architecture/customer-relations-memory-and-data-boundary.md`)
- `docs/architecture/customer-relations-agent-contract.md` (P0-F ana belge)
- `docs/architecture/customer-request-lifecycle.md`

---

## 6. Kabul Kriterleri

- Her müşteri için ayrı identity ve memory namespace tanımlı.
- Tenantlar arası erişim ve hafıza karışması engellenmiş ve test senaryolarıyla ifade edilmiş.
- Veri sınıflandırması ve asgari telemetri listesi açıkça tanımlanmış.
- Yalnızca dokümantasyon teslim edilmiştir.
