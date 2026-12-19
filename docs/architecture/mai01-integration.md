# MAI-01 Entegrasyon Sözleşmesi — Hermes ile Mobi AI Workers Arasında

**Aşama:** 2 · **Durum:** `PROPOSAL` · **Tarih:** 2026-12-18 · **Kaynak:** Aşama 1 gap analizi + `mobi-ai-workers/mobi_platform/policy.py` (16 kural, 277 test)

## Yönetici özeti

Hermes (müşterinin kendi altyapısındaki ana yönetici ajanı) ile Mobi AI Workers (MAI-01 güvenlik ve politika denetimi bileşeni) arasındaki politika kontrolünün teknik sözleşmesi. Her AI işçi eylemi tek bir karar noktasından geçer: PDP. İzin / Ret / İnsan onayı / Güvenlik incelemesi dört kararı açıkça tanımlanır. Kontrat: `mobi_platform/policy.py` schon mevcut; bu belge onu Hermes ile bağlayan arayüzü belirler.

## 1. Katman ayrımı

| Katman | Sorumluluk | Yer |
|---|---|---|
| Kontrol düzlemi | Müşteri kayıtları, lisans, sürüm, sağlık, destek erişimi, faturalama meta verisi | Mobi AI kontrol düzlemi (merkezi) — müşteri içeriği yok |
| Veri düzlemi / AI çalışma ortamı | Görev, onay, iş akışı, şirket hafızası, belge, görev sonucu | Müşteri kendi ortamında |
| Politika denetimi | Ajan kimliği, yetki, politika, risk, fail-closed | Workers / `mobi_platform` PDP |
| Koordinasyon | Görev dağıtım, iş akışı yürütme, dosya sistemi, model yönlendirme | Hermes (müşteri ortamında) |

Hermes, müşterinin ajanlarının çalıştığı **merkezi yürütme ortamı değildir**. Workers, müşteri şirketinin ticari dosyalarını veya şirket hafızasını merkezi olarak saklamaz.

## 2. Entegrasyon akışı (dokunulacak kural sırası)

1. Hermes bir görev veya işlem başlatmak ister.
2. İşlem türü ve gerekli bağlam belirlenir.
3. MAI-01 politika motoruna denetim isteği gönderilir (konnektör üzerinden, dar REST yüzeyi, mTLS).
4. Politika motoru ajan kimliğini, görev yetkisini ve işlem sınırlarını kontrol eder.
5. Sonuçlardan biri üretilir: **İzin ver** / **Reddet** / **İnsan onayı bekle** / **Güvenlik incelemesine gönder**.
6. Hermes yalnızca izin verilen veya gerekli onayları alınmış işlemleri yürütür.
7. İşlem sonucu ve karar kaydı uygun biçimde saklanır.
8. Business Center'a yalnızca izin verilen izleme bilgileri iletilir.

Fail-closed: politika motoru yanıt vermezse, yetki doğrulanamazsa, kimlik doğrulanamazsa, onay kaydı doğrulanamıyorsa işlem yürütülmez.

## 3. Politik denetim sözleşmesi — asgari alanlar

Hermes → Workers denetim isteği:

| Alan | Tür | Açıklama |
|---|---|---|
| `request_id` | uuid | Tekrar oynatma saldırısına karşı idempotency anahtarı |
| `tenant_id` | uuid | Müşteri kimliği, sunucu tarafında doğrulanır |
| `agent_id` | uuid | AI işçi kimliği (manifest sürümüyle birlikte) |
| `action` | text | Eylem sözlüğü (ör. `crm:quote:send`, `erp:order:create`) |
| `resource` | text | Hedef kaynak (ör. `crm:customer:123`, `erp:bom:456`) |
| `requested_at` | ISO-8601 | İstek zamanı |
| `policy_version` | text | Uygulanacak politika sürümü |
| `decision` | text (çıkış) | `allow | deny | human_approval | security_review` |
| `reason_code` | text (çıkış) | Karar gerekçesi kodu (ör. `R09`, `R14`, `R15`) |
| `approval_required` | boolean (çıkış) | İnsan onayı gerekir mi |
| `approval_reference` | uuid | İlgili onay kaydı kimliği (varsa) |
| `audit_reference` | uuid | Denetim kaydı kimliği (her zaman) |

İmza: `request_id + agent_id + policy_version` imzalanır; karar kaydı taklit edilemez ve tekrar oynatılamaz.

## 4. Karar türleri ve davranışlar

| Karar | Hermes davranışı | Denetim kaydı |
|---|---|---|
| `allow` | Eylemi yürütür | `rule_id` + `ALLOW` |
| `deny` | Eylemi durdurur, nedeni gösterir | `rule_id` + `DENY` |
| `human_approval` | İşlemi bekletir, onay ekranına yönlendirir | `rule_id` + `PENDING_HUMAN` + `approval_reference` |
| `security_review` | Danışman incelemesine gönderir | `rule_id` + `PENDING_SECURITY` |

`human_approval` kararında `approval_reference` zorunludur; onay süresi dolarsa `expired` ve eylem reddedilir.

## 5. Kimlik doğrulama ve bütünlük

- `tenant_id` istemciden gelen parametreye güvenilmez; sunucu tarafında doğrulanır ve yetkilendirilir.
- `agent_id`, manifest sürümüyle birlikte imzalanır; manifest kurcalanırsa `DENY` (`manifest_gate`).
- `request_id` tekrarı engellenir (idempotency, ağ üzerinden tekrar oynatma saldırısına karşı).
- Karar kaydı `audit_reference` ile bağlanır; `rule_id` ve `reason_code` ile nedeni gösterilir.
- Kimlik doğrulaması başarısızsa `DENY` (kimlik doğrulama hatası).

## 6. Hata durumları

| Durum | HTTP / davranış | Denetim kaydı |
|---|---|---|
| Politika motoru yanıt vermiyor | Görev `duraklatıldı` (başarısız değil), kuyruk korunur | `timeout` + `DENY` equivalent |
| Kimlik doğrulama hatası | `DENY`, kimlik bilgisi istenir | `auth_fail` |
| Yetki doğrulanamazsa | `DENY` | `authz_fail` |
| Onay kaydı doğrulanamıyorsa | `DENY` | `approval_invalid` |
| Politika sürümü belirsizse | Güvenli şekilde durdurulur | `policy_unknown` |

Hermes erişilemezse görev `başarısız` değil, `duraklatıldı` olur; kuyruk korunur.

## 7. Önceden tanımlanmış acil durum istisnası

Acil durum yetkisi önceden tanımlı, sınırlı ve koruyucu niteliktedir. Ticari veya geri döndürülemez işlemlere otomatik izin vermez. Müdahale sonrası yetkili insan möglichst kısa sürede bilgilendirilir; olay, gerekçe, kullanılan acil yetki, işlem ve sonuç kaydedilir.

## 8. Bağımlılıklar

- `platform-architecture.md` — katman ayrımı, konnektör, Hermes entegrasyonu
- `adr.md` — ADR-001 (ayrı dağıtım), ADR-004 (konnektör), ADR-005 (PDP tek nokta)
- `data-model.md` — `policy_state`, `audit_log`, `approval_request` tabloları
- `security-threat-model.md` — S-01…S-12 saldırı senaryoları
- `tenant-isolation.md` — müşteri izolasyonu (bu sözleşme tenant-scoped çalışır)

## 9. Açık kararlar ve riskler

| Konu | Karar | Risk |
|---|---|---|
| PDP konum | Müşteri ortamında, `mobi_platform` | Yüksek — PDP erişilemezse işlem durur (fail-closed, kabul edilebilir) |
| Konnektör | 6 uç, mTLS, dar REST | Orta — konnektör bakımı gerekir |
| Kartekkeç | `mobi_platform/policy.py` zaten var ve 277 testi geçti | Düşük — kanıtlanmış kod |
| Tekrar oynatma | `request_id` idempotency | Düşük — sözleşme alanında tanımlı |

Kod değişikliği yok; bu belge yalnızca entegrasyon sözleşmesini tanımlar.