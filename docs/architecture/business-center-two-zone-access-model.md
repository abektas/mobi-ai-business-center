# İki Alanlı Business Center — Erişim Modeli

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-G (BC-SaaS-P0-G)
**Bağımlılık:** Ürün planı §2–§5, §9, §13–17; P0-C; hizalama raporu C-01…C-11 ve ADR önerileri

---

## 1. İki Ayrı Alan

### A. Müşteri çalışma alanı

- Yalnızca kendi tenant'ına ait ajan, görev, workflow, onay, maliyet, rapor ve servis taleplerini görür.
- Görev / talimat oluşturabilir ve izinli onayları verebilir.
- Teknik ajan kurulumunu, model / MCP ayarlarını, rol / politika veya manifestleri değiştiremez.
- İzinli görev için iptal / durdurma isteği gönderebilir; talep ve doğrulanmış yürütme sonucu ayrı gösterilir.

### B. Mobi AI Yönetim Konsolu

- Yalnızca yetkili Mobi AI personeli ve iç Hermes ajanları erişir.
- Tenant onboarding, lisans, kurulum envanteri, sürüm / health, müşteri talepleri, servis / SLA, iç Hermes görevleri, GitHub / CI / release, maliyet ve audit görünümü sağlar.
- Müşteri alanından ayrı kimlik, rol, oturum ve API yetkileri kullanır.
- Keyfi müşteri shell / terminal / DB / dosya sistemi erişimi sağlamaz.

---

## 2. Kimlik ve Erişim Çözümlemesi

Mevcut ADR-002 müşteri OIDC birincil / yerel hesap yedek yaklaşımı ile merkezi SaaS kimlik ihtiyacını karşılaştır:

| Alan | Yaklaşım |
|---|---|
| Merkezi SaaS login ve tenant üyeliği | Merkezi kimlik saati; tenant bound |
| Müşteri IdP / OIDC / SAML federasyonu | Seçenekli federasyon |
| Mobi AI personel kimliği ve MFA | Ayrı personel kimlik havuzu |
| Müşteri tenant kullanıcı kimliği, rol ve MFA | Müşteri tenant scope'unda |
| Oturumun tenant ve çalışma alanı bağlamı | Oturum her zaman tenant'a bağlı |
| Tenant switch ve personel / müşteri rol çakışması | İzin verilmez; roller ayrı tutulur |
| Provisioning / deprovisioning, davet, hesap kurtarma ve offboarding | Ayrı iş akışları |
| Service identity, connector certificate ve agent identity'nin insan kimliğinden ayrılması | Ayrı identiteler |

Tek bir kimlik sağlayıcı kullanılması, personel ve müşteri yetkilerinin birleşmesi anlamına gelmemelidir. Müşteri şifreleri Mobi AI'ya görünür hale gelmemelidir.

---

## 3. ADR İncelemesi

| ADR | Konu | Durum | Gerekçe |
|---|---|---|---|
| ADR-11 | Merkezi Business Center arayüzü | Öneri | Kontrol düzlemi tek application |
| ADR-12 | İç Hermes organizasyonu | Öneri | 5 rol, yetki matrisi |
| ADR-13 | Müşteri ilişkileri ajanı | Öneri | Tenant-bound CRM ajanı |
| ADR-14 | İki alanlı yönetim modeli | Öneri | Yönetim Konsolu vs müşteri çalışma alanı |
| ADR-001 | Veri düzlemi izolasyonu | Ek not | Veri düzlemi için geçerli kalır |
| ADR-002 | Kimlik doğrulama | Ek not | İki katmanlı kimlik |

ADR önerilerini **Accepted** olarak işaretleme; yalnızca yetkili insan kararıyla kabul edilir. Eski ADR'leri onaysız değiştirme.

---

## 4. Test ve Tehdit Modeli — Negatif Testler

| # | Negatif test | Beklenen sonuç |
|---|---|---|
| N-1 | Müşteri kullanıcısının Mobi AI personel alanına erişmesi | Engellenir / 403 |
| N-2 | İç Hermes'in tenant dışı müşteri hafızasını okuması | DENY |
| N-3 | Müşteri tenant'ının başka tenant ID göndererek veri elde etmesi | DENY |
| N-4 | Mobi AI personel hesabının yetkisiz müşteri verisini görmesi | Engellenir |
| N-5 | Oturum / tenant değişiminde cache, search, queue veya log sızıntısı | Sızıntı yok |
| N-6 | Müşteri rolüyle teknik ajan değişikliği yapma | REDDEDİLDİ |
| N-7 | Merkezden PDP kararını atlayan talimat | REDDEDİLDİ |
| N-8 | Süresi dolmuş veya başka tenant'a ait onay / sertifika kullanımı | REDDEDİLDİ |

---

## 5. Kapsam Dışı

- Kimlik sağlayıcı, DB / RLS, API, UI veya altyapı uygulaması.
- Gerçek kullanıcı hesabı veya müşteri IdP bağlantısı.
- ADR'leri onaysız kabul etme veya mevcut mimariyi sessizce değiştirme.
- D-01 / D-01.1 kapsamına müdahale.

---

## 6. Teslimatlar

- `docs/architecture/business-center-two-zone-access-model.md` (bu belge)
- `docs/architecture/business-center-identity-and-session-model.md`
- ADR-11…ADR-14 için karar taslakları veya mevcut ADR dosyasına yalnızca öneri niteliğinde ek
- Threat / test matrix ve migration planı

---

## 7. Kabul Kriterleri

- Müşteri alanı ile Mobi AI personel alanı kimlik, rol, oturum, API ve veri erişiminde ayrıdır.
- Tenant bağlamı istemcinin serbestçe belirlediği bir değer değildir.
- ADR-001 / ADR-002 çelişkileri kanıtlı ve seçenekli biçimde ele alınmıştır.
- ADR-11…ADR-14 kabul edilmiş gibi gösterilmemiştir.
- Güvenlik negatif testleri tanımlanmıştır.
- P0-C ile tutarlılık sağlanmış veya açık çelişki listesi üretilmiştir.
- Yalnızca dokümantasyon teslim edilmiştir.
