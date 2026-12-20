# İki Alanlı Business Center — Kimlik ve Oturum Modeli

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-G (BC-SaaS-P0-G)
**Bağımlılık:** Ürün planı §13.2, §14; ADR-002 ek notu; ADR-11…ADR-14 önerileri

---

## 1. İki Katmanlı Kimlik

| Katman | Sorumlu | Kimlik kaynağı | Kapsam |
|---|---|---|---|
| Merkezi SaaS oturumu | Mobi AI | Merkezi kimlik sağlayıcı | Tenant kimliği + rol |
| Müşteri tarafı oturumu | Müşteri | OIDC / SAML / yerel hesap | Müşteri tenant kullanıcı kimliği |

Müşteri şifreleri Mobi AI'ya görünür hale gelmemelidir.

---

## 2. Müşteri Tenant Kimliği

| Özellik | Açıklama |
|---|---|
| Tenant kimliği | Her müşteri için benzersiz, imzalı |
| Kullanıcı rolü | owner / admin / approver / auditor / operator / viewer |
| MFA | Zorunlu (personel ve müşteri tenant kullanıcıları için) |
| Oturum bağlamı | Tenant ve çalışma alanı bağlamı her istekle birlikte gelir |
| Tenant switch | İzin verilmez; oturum her zaman tek tabana bağlı |
| Provisioning / deprovisioning | Ayrı iş akışları; offboarding kontrollülü |
| Davet | Müşteri yetkilisi tarafından yapılır |
| Hesap kurtarma | Müşteri yetkilisi üzerinden |

---

## 3. Mobi AI Personel Kimliği

| Özellik | Açıklama |
|---|---|
| Personel kimliği | Ayrı personel kimlik havuzu |
| MFA | Zorunlu |
| Rol | Yönetim Konsolu personel rolleri (admin, auditor, operator, vb.) |
| Erişim | Yalnızca Yönetim Konsolu; müşteri çalışma alanına yok |
| Müşteri verisine erişim | YOK (keyfi DB / shell / terminal erişimi yok) |

---

## 4. Service Identity

| Tür | Açıklama |
|---|---|
| Connector sertifikası | Müşteri ortamından merkeze outbound mTLS |
| Agent identity | İnsan kimliğinden ayrı; tenant-bound |
| Insan kimliği | Yetkili insan kullanıcı; onay ve tasarım sorumluluğu |

Service identity, insan kimliğinden kesin olarak ayrıdır.

---

## 5. Break-Glass Erişimi

Break-glass erişimi şunlara tabidir:

- Gerekçeli
- Süreli
- İnsan onaylı
- Audit'li

Break-glass erişimi onay kaydında tamamen belgelenir.

---

## 6. Oturum / Tenant Değişiminde Sızıntı Kontrolü

| Potansiyel sızıntı | Kontrol |
|---|---|
| Cache sızıntısı | Oturum değişikliğinde cache temizlenir |
| Search sızıntısı | Arama sonuçları tenant scope'unda filtrelenir |
| Queue sızıntısı | Kuyruk tenant'a göre ayrılır |
| Log sızıntısı | Loglar tenant kimliğiyle etiketlenir; çapraz tenant görünmez |

---

## 7. Teslimatlar

- Bu belge (`docs/architecture/business-center-identity-and-session-model.md`)
- `docs/architecture/business-center-two-zone-access-model.md` (P0-G ana belge)
- ADR-11…ADR-14 için karar taslakları veya mevcut ADR dosyasına yalnızca öneri niteliğinde ek

---

## 8. Kabul Kriterleri

- Müşteri alanı ile Mobi AI personel alanı kimlik, rol, oturum, API ve veri erişiminde ayrıdır.
- Tenant bağlamı istemcinin serbestçe belirlediği bir değer değildir.
- ADR-001 / ADR-002 çelişkileri kanıtlı ve seçenekli biçimde ele alınmıştır.
- ADR-11…ADR-14 kabul edilmiş gibi gösterilmemiştir.
- Güvenlik negatif testleri tanımlanmıştır.
- P0-C ile tutarlılık sağlanmış veya açık çelişki listesi üretilmiştir.
- Yalnızca dokümantasyon teslim edilmiştir.
