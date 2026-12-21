# Müşteri İlişkileri Ajanı — Hafıza ve Veri Sınırı

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION (rev. 2 — P0 zorunlu teknik düzeltme)
**Tarih:** 2026-12-20
**Task:** P0-F (BC-SaaS-P0-F)
**Bağımlılık:** Ürün planı §14; data-boundary.md; security-threat-model.md

---

## 1. Hafıza Sınırı

Her müşteri firma için ayrı tenant-bound memory namespace tanımlanır:

| Alan | Kaynak | Tarih | Güven seviyesi | Saklama süresi | Silme / offboarding |
|---|---|---|---|---|---|
| Müşteri profili | Müşteri panelinden | Kayıt anı | Düşük | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme |
| Görüşme özeti | İletişim kayıtları | Görüşme tarihi | Orta | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme |
| Talep kaydı | Müşteri talebi | Talep tarihi | Orta | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme |
| Hizmet geçmişi | Mobi AI işlemleri | İşlem tarihi | Düşük | PENDING_HUMAN_LEGAL_APPROVAL | Kontrollü silme |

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
| Ajan kimliği | İşçi tanımı ve izleme | Düşük | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri owner / admin | Gerekli |
| Ajan rolü | Rol bazlı yetki denetimi | Düşük | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri owner / admin | Gerekli |
| Çalışma durumu | Sağlık raporu, kontrol paneli | Düşük | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri tüm rolleri | Gerekli |
| Görev kimliği | Görev takibi | Orta | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri owner / admin / approver | Gerekli |
| Görev durumu | İş akışı görünümü | Orta | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri tüm rolleri | Gerekli |
| Görev başlangıç / bitiş zamanı | Performans ve SLA | Orta | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri tüm rolleri | Gerekli |
| Onay bekleyen işlem bilgisi | Onay merkezi görünümü | Orta | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri owner / admin / approver | Gerekli |
| Hata kodu | Güvenlik ve denetim | Yüksek | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri owner / admin / auditor | Gerekli |
| Güvenlik olayı kategorisi | Danışman denetimi | Yüksek | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri owner / admin / auditor | Gerekli |
| İzin verilen performans metrikleri | Verimlilik raporu | Düşük | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri tüm rolleri | Gerekli |
| Kullanım ve maliyet özeti | Faturalama | Orta | PENDING_HUMAN_LEGAL_APPROVAL | Müşteri owner / admin | Gerekli |

Kural: gönderilen her veri alanının amacı, saklama süresi, erişim yetkisi ve hassasiyet sınıfı tanımlanmalı. Bu liste dışında alan eklenemez.

---

## 4. Veri Dışa Aktarım ve Saklama

- Müşteri kendi verilerini, ajan faaliyet geçmişini, görev kayıtlarını, onayları, şirket hafızasını, şirkete özel skill'lerini ve konfigürasyonlarını standart / yeniden kullanılabilir formatlarda dışa aktarabilir (MAI-01 Karar 05).
- Hizmet sona erdiğinde şirket verileri silinir; yalnızca yürürlükteki hukukun zorunlu tuttuğu kayıtlar gerekli kapsam ve süreyle ayrı olarak tutulur (Karar 06).
- Denetim kaydı, görev verisi ve saklama süreleri `PENDING_HUMAN_LEGAL_APPROVAL` ile belirlenir; 2 yıl gibi sabit bir varsayılan yoktur.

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
- Saklama süreleri `PENDING_HUMAN_LEGAL_APPROVAL` olarak işaretlenmiş; sabit süre uydurulmamış.
- Yalnızca dokümantasyon teslim edilmiştir.
