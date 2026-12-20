# Mobi AI İç Hermes Organizasyonu ve İşletim Modeli

**Durum:** PROPOSAL — insan onayı bekliyor  
**İlgili görev:** BC-SaaS-P0-E

## 1. Organizasyon

| Rol | Sorumluluk | Yetki sınırı |
|---|---|---|
| Yönetici Hermes | Kurucu/yetkili insan talimatlarını alır, görevleri dağıtır, müşteri portföyünü koordine eder | Politika yazamaz/değiştiremez; Danışman stop'unu kaldıramaz |
| Ürün ve Yazılım Hermes | Repo task'ları, mimari doküman, kod, test, CI, release hazırlığı | Yetkili insan onayı olmadan protected branch merge/release yok |
| Operasyon Hermes | Tenant onboarding, kurulum envanteri, sürüm/health, servis/SLA | Müşteri sistemine sınırsız erişim veya teknik değişiklik yetkisi yok |
| Araştırma ve İş Geliştirme Hermes | Pazar/ürün araştırması, lead/segment analizi, kaynaklı rapor | Müşteri adına taahhüt, fiyat veya sözleşme yok |
| Danışman Hermes | MAI-01 güvenlik/politika denetimi, bağımsız stop | Kendi stop'unu kaldıramaz; ürün/operasyon işini kendisi yürütmez |

## 2. İzolasyon ilkeleri

Her iç ajan için ayrı agent identity, profil, hafıza, araç allowlist, sır alanı, bütçe, görev kapsamı ve audit. Ortak Hermes hostu kullanılsa bile OS/container ve secret scope ayrımı risk değerlendirmesiyle zorunlu hale getirilir. Müşteri tenant hafızası iç Mobi AI hafızasına kopyalanmaz.

İç ajanlara müşteri tarafı DB, dosya, Hermes state veya MCP tokenlarına doğrudan erişim verilmez. Destek erişimi müşteri talebi/onayı, amaç, kapsam, süre, operatör kimliği ve audit kaydı ile JIT açılır. Varsayılan kapalıdır.

## 3. Görev yaşam döngüsü

`İnsan talimatı → Yönetici Hermes triage → uzman Hermes görevi → kanıt/deliverable → Danışman bağımsız kontrol → insan kararı → izinli commit/release/operasyon`

- Yönetici yalnızca görev dağıtır ve birleştirir.
- Danışman kontrolü ayrı kimlik ve ayrı görev bağlamında yapılır.
- Danışman stop varsa tüm ilgili iş durur; Yönetici bunu override edemez.
- İnsan onayı olmadan ADR PROPOSAL statüsünden ACCEPTED'a geçmez.
- CI sonucu commit SHA'ya bağlanır; eski SHA'nın yeşil sonucu yeni SHA'ya taşınmaz.
- Commit/push yetkisi repo ve görev bazında tanımlanır; merge/release ayrıca onay kapısıdır.

## 4. İnsan onay matrisi

| İş | Varsayılan |
|---|---|
| Doküman taslağı ve salt-okunur araştırma | Önceden verilen görev kapsamı içinde izinli |
| Feature branch'e dokümantasyon commit/push | Task kapsamı izin veriyorsa |
| Kod değişikliği | İlgili uygulama görevi ve açık onay gerekir |
| Protected branch merge / release / deploy | Yetkili insan onayı |
| Harcama, satın alma, sözleşme, fiyat taahhüdü | Yetkili insan onayı |
| Müşteri verisi egress / erişim genişletme | Yetkili insan onayı + PDP |
| Danışman stop reversal | Önceden yetkili insan; Danışman/Yönetici değil |
| Müşteriye kritik iletişim | Yetkili insan onayı |

## 5. Escalation

- Güvenlik olayı veya stop: işi durdur, Danışman ve yetkili insana ilet.
- CI başarısızlığı: merge/release yok; SHA ve log kanıtıyla Ürün/Yazılım Hermes'e aktar.
- Müşteri etkisi/servis kesintisi: Operasyon Hermes olay kaydı açar, etki ve SLA raporlar.
- Bütçe limiti: PDP R16 deny/approval; Yönetici limiti artıramaz.
- Yetki belirsizliği: eylem yok, insan kararı istenir.
- Veri sınırı ihlali şüphesi: egress durdurulur, audit korunur.

## 6. Ölçüm

Görev çevrim süresi, ilk seferde kabul oranı, tekrar iş, CI başarı oranı, güvenlik stop/deny, müşteri talep çözüm süresi, SLA, tenant başına maliyet, ajan başına token/maliyet ve insan onayı bekleme süresi. KPI'lar ajanı yetki artırmaya teşvik etmemeli.

## 7. Açık kararlar

Ajanların aynı hostta mı ayrı container/VPS'te mi çalışacağı; iç konsolun personel SSO/MFA sağlayıcısı; break-glass prosedürü; KPI hedef eşikleri. Bunlar PROPOSAL/OPEN_QUESTION, kullanıcı kararı olmadan kesinleşmez.
