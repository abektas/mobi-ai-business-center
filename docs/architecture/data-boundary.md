# Veri Sınırları ve Telemetri Modeli — Mobi AI İşletme Merkezi

**Aşama:** 2 · **Durum:** `PROPOSAL` · **Tarih:** 2026-12-18

## Yönetici özeti

Mobi AI Business Center merkezi olarak müşteri şirketlerinin özel hafızasını tutmaz. Müşterinin özel dosyaları, şirket hafızası, ticari sırları ve özel konuşmaları kendi altyapısında kalır. Business Center'a yalnızca hizmetin yönetimi ve izlenmesi için gerekli asgari telemetri gönderilir. Her telemetri alanı için amaç, veri hassasiyeti, saklama süresi, erişim yetkisi ve müşteri onayı gereksinimi tanımlanır.

## 1. Veri sınıflandırması

| Sınıf | Örnek | Müşteri altyapısında mı | Merkeze gönderilir mi |
|---|---|---|---|
| `restricted` | Sözleşme, fiyat listesi, müşteri kayıtı, e-posta içeriği, şirket hafızası | Evet | Hayır |
| `internal` | İşçi rolü, iş akışı tanımı, araç izni | Evet | Hayır (meta veri dışında) |
| `telemetry` | Görev durumu, onay durumu, hata kodu, sağlık metrikleri | Evet | Evet (asgari) |
| `control` | Müşteri kaydı, lisans, sürüm, sağlık | Hayır (merkezi) | Evet (kontrol düzlemi) |

## 2. Müşteri altyapısında kalması zorunlu veriler

Aşağıdaki veriler **hiçbir koşulda** merkeze gönderilmez:

- Şirket içi özel belgeler
- Ticari sırlar
- Müşteri ve tedarikçi kayıtları
- Fiyat listeleri, teklifler, sözleşmeler
- E-posta içerikleri
- ERP ve CRM kayıtlarının özel içeriği
- Şirket hafızası ve özel bilgi tabanları
- Müşteri şirketine ait özel AI konuşma geçmişleri
- Model istek/yanıt içeriği (`restricted` sınıfı)

## 3. Merkeze gönderilebilen asgari telemetri

Aşağıdaki alanlar yalnızca izleme ve yönetim için gönderilir. Her alanın amacı, hassasiyeti, saklama süresi, erişim yetkisi ve müşteri onayı gereksinimi belirtilmiştir.

| Alan | Amaç | Hassasiyet | Saklama süresi | Erişim yetkisi | Müşteri onayı |
|---|---|---|---|---|---|
| Ajan kimliği | İşçi tanımı ve izleme | Düşük | Müşteri ilişkisi süresince | Müşteri owner/admin | Gerekli |
| Ajan rolü | Rol bazlı yetki denetimi | Düşük | Müşteri ilişkisi süresince | Müşteri owner/admin | Gerekli |
| Çalışma durumu | Sağlık raporu, kontrol paneli | Düşük | 2 yıl | Müşteri tüm rolleri | Gerekli |
| Görev kimliği | Görev takibi | Orta | 2 yıl | Müşteri owner/admin/approver | Gerekli |
| Görev durumu | İş akışı görünümü | Orta | 2 yıl | Müşteri tüm rolleri | Gerekli |
| Görev başlangıç / bitiş zamanı | Performans ve SLA | Orta | 2 jaar | Müşteri tüm rolleri | Gerekli |
| Onay bekleyen işlem bilgisi | Onay merkezi görünümü | Orta | 2 yıl | Müşteri owner/admin/approver | Gerekli |
| Hata kodu | Güvenlik ve denetim | Yüksek | 2 yıl | Müşteri owner/admin/auditor | Gerekli |
| Güvenlik olayı kategorisi | Danışman denetimi | Yüksek | 2 yıl | Müşteri owner/admin/auditor | Gerekli |
| İzin verilen performans metrikleri | Verimlilik raporu | Düşük | 2 yıl | Müşteri tüm rolleri | Gerekli |
| Kullanım ve maliyet özeti | Faturalama | Orta | 2 yıl (muhasebe) | Müşteri owner/admin | Gerekli |

Kural: gönderilen her veri alanının amacı, saklama süresi, erişim yetkisi ve hassasiyet sınıfı tanımlanmalı. Bu liste dışında alan eklenemez.

## 4. Veri dışa aktarım ve saklama

- Müşteri kendi verilerini, ajan faaliyet geçmişini, görev kayıtlarını, onayları, şirket hafızasını, şirkete özel skill'leri ve konfigürasyonlarını standart/yeniden kullanılabilir formatlarda dışa aktarabilir (MAI-01 Karar 05).
- Hizmet sona erdiğinde şirket verileri silinir; yalnızca yürürlükteki hukukun zorunlu tuttuğu kayıtlar gerekli kapsam ve süreyle ayrı olarak tutulur (Karar 06).
- Denetim kaydı 2 yıl; görev verisi 2 yıl; belge müşteri politikasına bağlı (platform mimarisi §12).

## 5. Kontrol düzlemi ile veri düzlemi ayrımı

| Şema | İçerik | Yer | Müşteri içeriği |
|---|---|---|---|
| Kontrol düzlemi (`control`) | Müşteri kaydı, lisans, sürüm, sağlık, destek erişimi, faturalama meta verisi | Merkezi (Mobi AI) | Yok |
| Veri düzlemi (`tenant`) | Görev, onay, iş akışı, şirket hafızası, belge, görev sonucu | Müşteri kendi ortamında | Tam |

İki şema aynı veritabanı sunucusunda bile durmaz (ADR-001, ADR-003). Kontrol düzleminde müşteri belgesi, görev metni, müşteri kişi verisi, kimlik bilgisi, model istek/yanıt içeriği tutulmaz (CI'da şema testi bunu doğrular).

## 6. KVKK ve hukuki not

- Veri işleyen/işveren ayrımı sözleşmede netleşmeli; müşteri kendi sunucusunda çalıştığında veri sorumlusu müşteridir.
- Bu belge hukuki görüş değildir — **avukat görüşü gerekir** (KVKK, uluslararası veri transferi, Veri Sorumlusu ataması).
- Veri yerleşimi: yerel kurulumda veri müşteri ülkesinde kalır; bulut model kullanımı sınıf onayına bağlı.

## 7. Bağımlılıklar

- `platform-architecture.md` — katman ayrımı, konnektör
- `data-model.md` — `control` / `tenant` şemaları, `audit_log`, `approval_request`
- `security-threat-model.md` — T-01 (müşteriler arası veri sızıntısı), T-13 (model verisi buluta sızması)
- `tenant-isolation.md` — müşteri izolasyonu (bu belge onun veri sınırı kısmı)
- `mai01-integration.md` — Hermes–Workers entegrasyonu (bu sözleşme tenant-scoped çalışır)

Kod değişikliği yok; bu belge yalnızca veri sınırları ve telemetri modelini tanımlar.