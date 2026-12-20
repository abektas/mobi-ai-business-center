# Hermes Görevi — BC-SaaS P0-B Tenant Başına Müşteri İlişkileri Ajanı

**Görev ID:** BC-SaaS-P0-B
**Öncelik:** Yüksek
**Durum:** READY_FOR_EXECUTION
**Repo:** abektas/mobi-ai-business-center
**Dal:** feature/business-center-saas-product-plan
**Ana plan:** docs/architecture/business-center-saas-product-plan.md (§14)
**Bağımlılık:** Ürün planı §14, `data-boundary.md` ve `security-threat-model.md`. P0 ana hizalama raporu referans girdisidir; P0 kapanışına bağımlı değildir.

## Amaç

Her tenant için ayrı Müşteri İlişkileri Hermes Ajanı (Customer Success & Relationship Agent) mimarisini tanımlamak: tenant veri modeli, hafıza sınırı, talep yaşam döngüsü, iletişim yetkisi, audit ve offboarding gereksinimleri.

## Kapsam

- Her firma için ayrı kimlik ve tenant'a özel hafıza
- Firma profili, faaliyet alanı, iş modeli ve yetkili müşteri kişilerini öğrenme
- İstek, ihtiyaç, şikâyet, beklenti ve geliştirme taleplerini kaydetme
- Talepleri kategori/öncelik/etki/aciliyet/sorumlu/durum/hedef tarih ile izleme
- Açık talepler ve çözümleri takip etme; müşteri durum ve memnuniyet raporları hazırlama
- İzinli kullanım ve dijital çalışan performans metadata'sından iyileştirme fırsatları çıkarma
- Talepleri Mobi AI iç operasyon/uzman kuyruklarına yönlendirme ve müşteriye durum bilgisi verme

## Kapsam dışı

- Ajanın kendi başına teknik ajan kurması/kaldırması
- Hermes, entegrasyon, model, rol, bütçe veya güvenlik ayarının değiştirilmesi
- Müşteri talebinin kendi başına teknik yürütülmesi (servis talebi/iç görev açar)
- Ticari taahhüt, fiyat/sözleşme değişikliği, harcama, veri aktarım izni, yetki değişikliği ve kritik iletişim (insan onayına tabi)
- Kod/SQL/migration/altyapı/deployment değişikliği (yalnızca görev planı ve dokümantasyon)

## Dosya alanı

- `docs/architecture/business-center-saas-alignment-report.md` (ADR-13 bölümüne eklenecek)

## Bağımlılıklar

- Ürün planı §14; `data-boundary.md`; `security-threat-model.md`
- `data-boundary.md` §3 (asgari telemetri)
- `security-threat-model.md` (tenant izolasyon, T-01, T-03)

## Test / Kanıt

- Her müşteri ilişkileri ajanı yalnızca kendi tenant'ına ait müşteri profili, görüşme özeti, talepler, hizmet geçmişi ve izinli operasyon metadata'sına erişir
- Başka tenant hafızası, konuşması, dosyası veya ticari bilgisine erişilemez
- Müşteri offboarding sürecinde hafıza ve açık talepler kontrollü devredilir/saklanır/silinir
- Müşteri iletişim yetkileri ve insan onay kapıları belgelenmiş

## Kabul kriteri

- Her tenant için Müşteri İlişkileri Ajanı mimarisi ve talep yaşam döngüsü tanımlanmış
- Tenant başına hafıza/veri izolasyonu ve çapraz tenant negatif testleri belirtilmiş
- Müşteri iletişim yetkileri ve insan onay kapıları belgelenmiş
- D-01 ve D-01.1 dosyalarında değişiklik yok
- Kod/SQL/migration/altyapı/deployment değişikliği yok (yalnızca görev planı ve dokümantasyon)
