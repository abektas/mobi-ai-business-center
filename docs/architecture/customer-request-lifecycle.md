# Müşteri İlişkileri Ajanı — Talep Yaşam Döngüsü

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-F (BC-SaaS-P0-F)
**Bağımlılık:** Ürün planı §14.3; P0-F sözleşme ve hafıza belgeleri

---

## 1. Talep Yaşam Döngüsü

`Al → sınıflandır → eksik bilgiyi netleştir → iç uzman kuyruğuna aktar → yetki / PDP kontrolü → çözüm ve kanıt → müşteri bilgilendirmesi → kapatma`

| Aşama | Açıklama | Kayıt altına alınacak alanlar | Sorumlu rol | SLA / öncelik | Müşteri görünürlüğü |
|---|---|---|---|---|---|
| Al | Müşteri panel, yetkili iletişim kanalı veya Mobi AI personeli üzerinden talep alınır | Talep kimliği, kaynak, tarih, açıklama | Müşteri İlişkileri Ajanı | — | Evet |
| Sınıflandır | Talep kategori, öncelik, etki, aciliyet, hedef tarih ve kapsamı belirlenir | Kategori, öncelik, etki, aciliyet, hedef tarih, sorumlu | Müşteri İlişkileri Ajanı | 1 iş günü | Evet |
| Eksik bilgiyi netleştir | Eksik bilgi varsa müşteriden açıklama istenir; karar / taahhüt uydurulmaz | Açıklama cevabı, ek bilgi | Müşteri İlişkileri Ajanı | 3 iş günü | Evet |
| İç uzman kuyruğuna aktar | Talep destek, operasyon, ürün / yazılım veya araştırma kuyruğuna yönlendirilir | Hedef kuyruk, yönlendirme nedeni, zaman | Müşteri İlişkileri Ajanı | — | Evet |
| Yetki / PDP kontrolü | Yetki ve güvenlik kontrolü yapılır; gerekiyorsa insan onayı beklenir | Onay durumu, onaylayan, onay zamanı, rule_id | İnsan / MAI-01 kontrolü | 2 iş günü | Evet |
| Çözüm ve kanıt | Talep çözülür; kanıt ve sonuç belgelendirilir | Çözüm açıklaması, kanıt dosyası, sonuç durumu | İlgili uzman | 5 iş günü | Evet |
| Müşteri bilgilendirmesi | İlerleme ve engeller müşteri kaydına işlenir; izinli durum bilgisi müşteriye bildirilir | Bildirim içeriği, kanal, zaman | Müşteri İlişkileri Ajanı | 1 iş günü | Evet |
| Kapatma | Tamamlanma müşteri tarafından doğrulanır veya doğrulanabilir kanıtla kapatılır | Doğrulama durumu, doğrulayan, zaman | Müşteri / Müşteri İlişkileri Ajanı | — | Evet |

---

## 2. Ayrı Olan Kavramlar

Aşağıdaki kavramlar birbirinden ayrı tutulur:

- Müşterinin iptal talebi
- İç işin durdurulması
- Dış sistemdeki etkinin geri alınması

Her birinin kendi kayıt, durum ve onay akışı vardır.

---

## 3. Teslimatlar

- Bu belge (`docs/architecture/customer-request-lifecycle.md`)
- `docs/architecture/customer-relations-agent-contract.md` (P0-F ana belge)
- `docs/architecture/customer-relations-memory-and-data-boundary.md`

---

## 4. Kabul Kriterleri

- Talep yaşam döngüsünün 8 aşaması açıkça tanımlanmış.
- Her aşamada kayıt alanları, sorumlu rol, SLA / öncelik semantiği ve müşteri görünürlüğü belirtilmiş.
- İptal talebi, iş durdurması ve dış sistem geri alma ayrı ayrı gösterilmiştir.
- Yalnızca dokümantasyon teslim edilmiştir.
