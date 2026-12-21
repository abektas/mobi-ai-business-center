# Mobi AI İç Hermes Yetki ve İşletim Matrisi

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION (rev. 2 — P0 zorunlu teknik düzeltme)
**Tarih:** 2026-12-20
**Görev:** BC-SaaS-P0-GAP-CLOSURE — Paket A (P0-A + P0-E)
**Repo:** `abektas/mobi-ai-business-center`
**Dal:** `feature/business-center-saas-product-plan`
**Uygulama izni:** YOK

---

## 1. Amaç

P0-H denetiminde açık kalan P0-A ve P0-E kabul kriterlerini dokümantasyon seviyesinde somutlaştırmak. Mobi AI'nın kendi SaaS ürününü yöneten beş iç Hermes rolünün görev, araç, veri, bütçe, onay ve audit sınırlarını ayrı ayrı tanımlamak.

Bu belge uygulama kodu, SQL, migration, altyapı veya deployment değişikliği içermiyor. Tüm kararlar insan onayına tabi kalıyor.

---

## 2. İç Hermes Rol × Yetki Matrisi (Kanonik)

Her satır bir (rol, işlem) çiftidir. Tüm sütunlar doldurulmalıdır; bilinmeyen değerler `OPEN — HUMAN DECISION REQUIRED` olarak işaretlenir. Bu matris tasarım/dokümantasyon düzeyindedir; runtime enforcement kanıtı yoktur.

| Rol | Görev / işlem | İzinli araçlar | Veri sınıfı | Tenant kapsamı | Bütçe limiti | Bütçe sahibi | Onaylayan yetkili | Audit / kanıt | Danışman stop etkisi | Escalation / insan karar yolu |
|---|---|---|---|---|---|---|---|---|---|---|
| Yönetici Hermes | Görev atama (iç) | Görev atama, onay kuyruğu, operasyon paneli, raporlama | İç Mobi AI operasyon verisi; müşteri meta verisi (izinli) | Tüm tenantlar | Portföy özeti; onay gerektiren harcamalar | Yönetici Hermes | Yetkili insan | Görev atama, dağıtım, özet raporu | Etkilemez (kaldırılamaz) | Belirsiz yetki → yetkili insana |
| Yönetici Hermes | Release onayı | Release onayı | İç Mobi AI operasyon verisi | Tüm tenantlar | Portföy özeti; onay gerektiren harcamalar | Yönetici Hermes | Yetkili insan | Release onayı | Etkilemez | Belirsiz yetki → yetkili insana |
| Yönetici Hermes | Denetim kaydı okuma | Denetim kaydı okuma | Tüm denetim ve güvenlik verisi | Tüm tenantlar | Yok | Yok | Yetkili insan | Tüm kayıtları okur | Etkilemez | Belirsiz yetki → yetkili insana |
| Yönetici Hermes | PDP politikası inceleme | — | — | — | — | — | — | — | Etkilemez | — |
| Yönetici Hermes | Stop tetikleme | — | — | — | — | — | — | — | Tetikleyici değil | — |
| Yönetici Hermes | GitHub kod değişikliği | deny | — | — | — | — | — | — | Etkilemez | — |
| Yönetici Hermes | Doküman yayın | deny | — | — | — | — | — | — | Etkilemez | — |
| Yönetici Hermes | Müşteri onboarding | deny | — | — | — | — | — | — | Etkilemez | — |
| Yönetici Hermes | Destek erişimi (süreli) | deny | — | — | — | — | — | — | Etkilemez | — |
| Yönetici Hermes | Politikaya sahip olma | deny | İç Mobi AI operasyon verisi | Tüm tenantlar | Yok | Yok | Yok | — | Etkilemez | — |
| Yönetici Hermes | Müşteri terminal/shell erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Yönetici Hermes | Doğrudan müşteri DB erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Yönetici Hermes | Politikaya yazma | deny | — | — | — | — | — | — | Etkilemez | — |
| Yönetici Hermes | Yeni araştırma alanı | deny | — | — | — | — | — | — | Etkilemez | — |
| Yönetici Hermes | Danışman stop kaldırma | deny (Yönetici de yapamaz) | — | — | — | — | — | — | Kaldırılamaz | — |
| Danışman Hermes | Görev atama (iç) | deny | — | — | — | — | — | — | Tetikleyici değil | — |
| Danışman Hermes | Release onayı | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Denetim kaydı okuma | allow | Tüm denetim ve güvenlik verisi (read-only) | Tüm tenantlar | Yok | Yok | Yetkili insan | Stop, start, güvenlik inceleme, tüm kayıtları okur | Etkilemez | Belirsiz yetki → yetkili insana |
| Danışman Hermes | PDP politikası inceleme | allow | Tüm denetim ve güvenlik verisi | Tüm tenantlar | Yok | Yok | Yetkili insan | PDP politika inceleme kayıtları | Etkilemez | Belirsiz yetki → yetkili insana |
| Danışman Hermes | Stop tetikleme | allow | Tüm denetim ve güvenlik verisi | Tüm tenantlar | Yok | Yok | Yetkili insan | Stop, start, güvenlik inceleme | Tetikleyici | Güvenlik ihlali → Danışman stop → operasyona bildirim |
| Danışman Hermes | GitHub kod değişikliği | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Doküman yayın | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Müşteri onboarding | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Destek erişimi (süreli) | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Politikaya sahip olma | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Müşteri terminal/shell erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Doğrudan müşteri DB erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Politikaya yazma | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Yeni araştırma alanı | deny | — | — | — | — | — | — | Etkilemez | — |
| Danışman Hermes | Danışman stop kaldırma | deny (kendi stopunu da kaldıramaz) | — | — | — | — | — | — | Kaldırılamaz | — |
| Ürün ve Yazılım Hermes | Görev atama (iç) | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | Release onayı | allow (insan onayı) | İç mimari ve geliştirme verisi | Tüm tenantlar | Geliştirme bütçesi; onay gerektiren harcamalar | Ürün ve Yazılım Hermes | Yetkili insan | Kod değişikliği, doküman değişikliği, test kanıtı | Etkilemez | Belirsiz yetki → yetkili insana |
| Ürün ve Yazılım Hermes | Denetim kaydı okuma | allow | İç mimari ve geliştirme verisi | Tüm tenantlar | Yok | Yok | Yetkili insan | Commit, PR, doküman değişikliği, test kanıtı | Etkilemez | Belirsiz yetki → yetkili insana |
| Ürün ve Yazılım Hermes | PDP politikası inceleme | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | Stop tetikleme | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | GitHub kod değişikliği | allow (insan onayı) | İç mimari ve geliştirme verisi | Tüm tenantlar | Geliştirme bütçesi; onay gerektiren harcamalar | Ürün ve Yazılım Hermes | Yetkili insan | Commit, PR, doküman değişikliği | Etkilemez | Belirsiz yetki → yetkili insana |
| Ürün ve Yazılım Hermes | Doküman yayın | allow (insan onayı) | İç mimari ve geliştirme verisi | Tüm tenantlar | Geliştirme bütçesi; onay gerektiren harcamalar | Ürün ve Yazılım Hermes | Yetkili insan | Doküman değişikliği | Etkilemez | Belirsiz yetki → yetkili insana |
| Ürün ve Yazılım Hermes | Müşteri onboarding | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | Destek erişimi (süreli) | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | Politikaya sahip olma | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | Müşteri terminal/shell erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | Doğrudan müşteri DB erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | Politikaya yazma | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | Yeni araştırma alanı | deny | — | — | — | — | — | — | Etkilemez | — |
| Ürün ve Yazılım Hermes | Danışman stop kaldırma | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Görev atama (iç) | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Release onayı | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Denetim kaydı okuma | allow | Müşteri kurulum, sürüm, sağlık, destek meta verisi | İlgili tenantlar | Yok | Yok | Yetkili insan | Müşteri kurulum, sürüm, destek, SLA olayları | Etkilemez | Belirsiz yetki → yetkili insana |
| Operasyon Hermes | PDP politikası inceleme | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Stop tetikleme | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | GitHub kod değişikliği | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Doküman yayın | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Müşteri onboarding | allow | Müşteri kurulum, sürüm, sağlık, destek meta verisi | İlgili tenantlar | Yok | Yok | Yetkili insan | Müşteri kurulum, sürüm, destek, SLA olayları | Etkilemez | Belirsiz yetki → yetkili insana |
| Operasyon Hermes | Destek erişimi (süreli) | allow (insan onayı) | Müşteri kurulum, sürüm, sağlık, destek meta verisi | İlgili tenantlar | Yok | Yok | Yetkili insan | Müşteri kurulum, sürüm, destek, SLA olayları | Etkilemez | Belirsiz yetki → yetkili insana |
| Operasyon Hermes | Politikaya sahip olma | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Müşteri terminal/shell erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Doğrudan müşteri DB erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Politikaya yazma | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Yeni araştırma alanı | deny | — | — | — | — | — | — | Etkilemez | — |
| Operasyon Hermes | Danışman stop kaldırma | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Görev atama (iç) | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Release onayı | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Denetim kaydı okuma | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | PDP politikası inceleme | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Stop tetikleme | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | GitHub kod değişikliği | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Doküman yayın | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Müşteri onboarding | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Destek erişimi (süreli) | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Politikaya sahip olma | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Müşteri terminal/shell erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Doğrudan müşteri DB erişimi | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Politikaya yazma | deny | — | — | — | — | — | — | Etkilemez | — |
| Araştırma ve İş Geliştirme Hermes | Yeni araştırma alanı | allow (insan onayı) | Kamu/araştırma verisi | Tüm tenantlar | Araştırma bütçesi; onay gerektiren harcamalar | Araştırma ve İş Geliştirme Hermes | Yetkili insan | Araştırma raporu, fırsat, kaynak referansı | Etkilemez | Belirsiz fırsat → ürün yöneticisine |
| Araştırma ve İş Geliştirme Hermes | Danışman stop kaldırma | deny | — | — | — | — | — | — | Etkilemez | — |

Koşullu notlar:
- `allow (insan onayı)`: işlem, yetkili insanın açık onayı olmadan başlatılamaz.
- `deny`: işlem asla yürütülemez; geçici istisna için insan onayı ve kapsamlı audit gereklidir.
- Tüm `allow` işlemleri tenant kapsamı içinde sınırlıdır; çapraz tenant erişim DENY.
- `—` (tire): işlem o rol için tanımlı değildir / uygulanmaz.

---

## 4. Break-Glass (Acil Erişim) — Öneri

| Öğe | Gereksinim | Durum |
|---|---|---|
| **Onay modeli** | İki kişili insan onayı (yetkili kişi A + yetkili kişi B) | PROPOSED |
| **Kapsam** | Tanımlı ve sınırlı; yalnızca acil senaryo | PROPOSED |
| **Süre** | Azami süre sınırı (örn. 4 saat); süre dolunca otomatik iptal | PROPOSED |
| **Gerekçe** | Yazılı gerekçe zorunlu; audit kaydına kaydedilir | PROPOSED |
| **Audit** | Tüm break-glass işlemleri, onaylayanlar, süre ve sonuç audit kaydına yazılır | PROPOSED |
| **Danışman stop etkisi** | Break-glass, Danışman stop'u atlayamaz | KESİN |
| **Politika / rol / bütçe** | İnsan onayı olmadan yeni politika, rol veya bütçe değeri belirlenemez | KESİN |

---

## 5. Danışman Stop — Teknik Enforcement Gereksinimi

| Öğe | Gereksinim | Durum |
|---|---|---|
| **Kaldırılamayanlık** | Yönetici Hermes, uzman ajan, müşteri ve Danışman kendi başına Danışman stop'u kaldıramaz | KESİN |
| **Kaldırabilirlik** | Yalnızca önceden yetkilendirilmiş insan, tanımlı kapsam ve audit kaydıyla | KESİN |
| **Yönetici sınırı** | Politikaya sahip olmaz, genişletemez veya tek başına Danışman stop'unu geçersiz kılamaz | KESİN |
| **Danışman sınırı** | Kendi stop kararını tek başına onaylayıp kaldıramaz | KESİN |
| **Tetikleme koşulu** | Güvenlik ihlali, yetki artırma, veri sızıntısı riski, PDP DENY zinciri | KESİN |
| **Kaldırma akışı** | İnsan yetkisi → tanımlı kapsam → audit kaydı → süreli / kapsamlı erişim → işleme devam | KESİN |
| **Teknik enforcement** | Danışman stop, tüm yürütme yollarını kod seviyesinde keser; işlem geri alınamaz (insan onayı hariç) | KESİN |

---

## 6. İşletim Akışları

### 6.1 Görev Atama
Yönetici Hermes → uzman iç Hermes ajanı → görev dosyası oluşturulur → kanıt toplanır → review → insan onayı → commit/push/release zinciri.

### 6.2 Onay Kuyruğu
Her kritik işlem (kod değişikliği, doküman yayın, release, müşteri veri erişimi) insan onayı kuyruğuna girer. Onay verilmezse işlem başlamaz.

### 6.3 Stop / Escalation
Danışman stop tetikler → tüm yürütme yolları kesilir → audit kaydı → insan onayı ile yalnızca tanımlı kapsamda kaldırma → işleme devam.

### 6.4 Release Onayı
Ürün ve Yazılım Hermes kanıtı hazırlar → test → review → insan onayı → release.

### 6.5 Olay Yönetimi
CI başarısızlığı, güvenlik ihlali, müşteri etkisi, bütçe aşımı, belirsiz yetki → escalation → ilgili rol / yönetici.

### 6.6 İnsan Devri
Tamamlanan görev → insan inceleme → onay → kapatma. İnsan devri eksikse görev tamamlanmış sayılmaz.

---

## 7. KPI'lar ve Ölçüm Tanımı

| KPI | Ölçüm tanımı | Veri kaynağı | Kabul kriteri notu |
|---|---|---|---|
| Görev tamamlanma süresi | Görev atanımdan insan onayına kadar süre | Görev dosyası, audit | Ölçülemeyen KPI uygulanabilir kabul kriteri değildir |
| Release başarı oranı | Başarılı release / toplam release | CI, release kanıtı | Ölçülemeyen KPI uygulanabilir kabul kriteri değildir |
| Danışman stop tetiklenme | Stop sayısı / süre | Denetim kaydı | Ölçülemeyen KPI uygulanabilir kabul kriteri değildir |
| Müşteri destek yanıt süresi | Talep açıldığından ilk yanıta kadar | Destek takibi | Ölçülemeyen KPI uygulanabilir kabul kriteri değildir |

---

## 8. Değişmez Güvenlik ve Ürün Sınırları

- MAI-01 müşteri tarafı PDP tek politika otoritesidir; Cloudflare yalnızca bağlantı / erişim katmanıdır.
- Danışman stop bağımsız güvenlik kontrolüdür.
- Tenant izolasyonu zorunludur; tenantlar arası hafıza / veri erişimi yoktur.
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP / OAuth tokenları müşteri ortamında kalır.
- Merkezi SaaS'a yalnızca açıkça izin verilmiş asgari metadata ve güvenli sonuç özeti aktarılır.
- Business Center genel amaçlı terminal, shell veya uzaktan komut paneli değildir.
- Müşteri teknik ajan, model, politika, entegrasyon veya Hermes yapılandırması değiştiremez.
- P1–P5 uygulama görevleri bu dokümantasyon göreviyle başlatılamaz.

---

## 9. Kesinlikle Yapılmayacaklar

- Uygulama kodu, SQL, migration, altyapı veya deployment değişikliği.
- Canlı müşteri bağlantısı, gerçek token / secret kullanımı veya uzaktan komut.
- D-01 / D-01.1 dosyalarına, kararlarına, testlerine veya dallarına dokunmak.
- D-01.2 başlatmak.
- ADR'leri ACCEPTED yapmak veya insan kararı gerektiren ürün / güvenlik kararlarını kesinleştirmek.
- P0-H'yi self-review ile kapatmak; bağımsız inceleme yapılmış gibi göstermek.
- PR açmak, merge etmek veya main dalını değiştirmek.

---

## 10. Teslimatlar

- `docs/architecture/mobi-ai-internal-hermes-permission-and-operating-matrix.md` (bu belge)

---

## 11. Doğrulama ve Raporlama

- Mevcut belgelerle çelişki taraması yapıldı; çelişki sessizce çözülmedi.
- Kabul kriterleri: rol sınırları açık, Danışman stop normatif, KPI'lar ölçüm tanımı ile belirtildi, uygulama izni yok.
- Durum: `DOCUMENTATION_DELIVERED — INDEPENDENT REVIEW REQUIRED`.
