# Mobi AI İç Hermes Yetki ve İşletim Matrisi

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION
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

## 2. İç Hermes Rol × Yetki Matrisi

Her rol için: görev ve sorumluluk, izin verilen / yasak araçlar, erişebileceği veri sınıfları ve tenant kapsamı, bütçe ve harcama sınırları, insan onayı gerektiren eylemler, audit kayıtları, escalation / hata / erişim reddi davranışı, görev devri ve tamamlanma kriterleri.

| Alan | Yönetici Hermes | Danışman Hermes | Ürün ve Yazılım Hermes | Operasyon Hermes | Araştırma ve İş Geliştirme Hermes |
|---|---|---|---|---|---|
| **Görev ve sorumluluk** | Yetkili insanın talimatlarını alır; işleri dağıtır; portföy ve operasyon özeti üretir. Politikaya sahip olmaz. | MAI-01 bağımsız güvenlik ve politika kontrolü. Stop yetkisi kendi tanımlı sınırları içinde. | GitHub görevleri, mimari dokümanlar, kod/test kanıtları, release hazırlığı. | Müşteri onboarding, kurulum envanteri, sürüm/sağlık, destek ve servis talepleri, SLA takibi. | Pazar, sektör, potansiyel müşteri ve ürün fırsat araştırması; kaynaklı raporlama. |
| **İzin verilen araçlar** | Görev atama, onay kuyruğu, operasyon paneli, raporlama. | Denetim kaydı okuma, PDP politikalarını inceleme, stop tetikleme. | GitHub, kod editörü, test/rün araçları, mimari belge araçları. | Müşteri kurulum envanteri, sürüm/health paneli, destek takibi. | Araştırma raporu, pazar analizi, dış kaynak takibi. |
| **Yasak araçlar** | Müşteri terminal/shell, doğrudan müşteri DB, politika yazma. | Müşteri terminal/shell, doğrudan müşteri DB, politika uygulama. | Müşteri terminal/shell, doğrudan müşteri DB, canlı müşteri bağlantısı. | Müşteri terminal/shell, doğrudan müşteri DB, politika değişikliği. | Müşteri terminal/shell, doğrudan müşteri DB, canlı müşteri bağlantısı. |
| **Veri sınıfları / tenant kapsamı** | İç Mobi AI operasyon verisi; müşteri meta verisi (izinli). | Tüm denetim ve güvenlik verisi (read-only). | İç mimari ve geliştirme verisi; müşteri içeriği yok. | Müşteri kurulum, sürüm, sağlık, destek meta verisi. | Kamu/araştırma verisi; müşteri içeriği yok. |
| **Bütçe / harcama sınırı** | Portföy özeti; onay gerektiren harcamalar. | Yok. | Geliştirme bütçesi; onay gerektiren harcamalar. | Müşteri SLA ve lisans meta verisi; harcama yok. | Araştırma bütçesi; onay gerektiren harcamalar. |
| **İnsan onayı gerektiren eylemler** | Görev dağıtma (kapsamlı), release onayı. | Politikaya bağlı güvenlik durdurma, stop kaldırma (insan onayı). | Kod değişikliği, doküman yayın, release. | Müşteri onboarding, destek erişimi (süreli). | Yeni araştırma alanı, harcamalar. |
| **Audit kayıtları** | Görev atama, dağıtım, özet raporu. | Stop, start, güvenlik inceleme, tüm kayıtları okur. | Commit, PR, doküman değişikliği, test kanıtı. | Müşteri kurulum, sürüm, destek, SLA olayları. | Araştırma raporu, fırsat, kaynak referansı. |
| **Escalation / erişim reddi** | Belirsiz yetki → yetkili insana. | Güvenlik ihlali → Danışman stop → operasyona bildirim. | Build/test başarısızlığı → release engeli. | SLA aşımı → yöneticiye escalation. | Belirsiz fırsat → ürün yöneticisine. |
| **Görev devri / tamamlanma** | Görev atanır → kanıt → review → insan onayı → tamamlanma. | Stop tetiklenir → audit → insan onaylı kaldırma → devam. | Kanıt hazırlanır → test → review → insan onayı → release. | Destek talebi çözülür → müşteri bilgilendirmesi → kapatma. | Rapor hazırlanır → kaynak denetimi → yayın. |

---

## 3. Danışman Stop Kuralı (Normatif)

| Kural | İçerik |
|---|---|
| **Stop'u kaldıramayanlar** | Yönetici Hermes, uzman ajan, müşteri, Danışman kendi başına. |
| **Stop'u kaldırabilecek** | Yalnızca önceden yetkilendirilmiş insan, tanımlı kapsam ve audit kaydıyla. |
| **Yönetici sınırı** | Politikaya sahip olmaz, genişletemez veya tek başına Danışman stop'unu geçersiz kılamaz. |
| **Danışman sınırı** | Kendi stop kararını tek başına onaylayıp kaldıramaz. |
| **Stop tetikleme koşulu** | Güvenlik ihlali, yetki artırma, veri sızıntısı riski, PDP DENY zinciri. |
| **Stop kaldırma akışı** | İnsan yetkisi → tanımlı kapsam → audit kaydı → süreli / kapsamlı erişim → işleme devam. |

---

## 4. İşletim Akışları

### 4.1 Görev Atama
Yönetici Hermes → uzman iç Hermes ajanı → görev dosyası oluşturulur → kanıt toplanır → review → insan onayı → commit/push/release zinciri.

### 4.2 Onay Kuyruğu
Her kritik işlem (kod değişikliği, doküman yayın, release, müşteri veri erişimi) insan onayı kuyruğuna girer. Onay verilmezse işlem başlamaz.

### 4.3 Stop / Escalation
Danışman stop tetikler → tüm yürütme yolları kesilir → audit kaydı → insan onayı ile yalnızca tanımlı kapsamda kaldırma → işleme devam.

### 4.4 Release Onayı
Ürün ve Yazılım Hermes kanıtı hazırlar → test → review → insan onayı → release.

### 4.5 Olay Yönetimi
CI başarısızlığı, güvenlik ihlali, müşteri etkisi, bütçe aşımı, belirsiz yetki → escalation → ilgili rol / yönetici.

### 4.6 İnsan Devri
Tamamlanan görev → insan inceleme → onay → kapatma. İnsan devri eksikse görev tamamlanmış sayılmaz.

---

## 5. KPI'lar ve Ölçüm Tanımı

| KPI | Ölçüm tanımı | Veri kaynağı | Kabul kriteri notu |
|---|---|---|---|
| Görev tamamlanma süresi | Görev atanımdan insan onayına kadar süre | Görev dosyası, audit | Ölçülemeyen KPI uygulanabilir kabul kriteri değildir |
| Release başarı oranı | Başarılı release / toplam release | CI, release kanıtı | Ölçülemeyen KPI uygulanabilir kabul kriteri değildir |
| Danışman stop tetiklenme | Stop sayısı / süre | Denetim kaydı | Ölçülemeyen KPI uygulanabilir kabul kriteri değildir |
| Müşteri destek yanıt süresi | Talep açıldığından ilk yanıta kadar | Destek takibi | Ölçülemeyen KPI uygulanabilir kabul kriteri değildir |

---

## 6. Değişmez Güvenlik ve Ürün Sınırları

- MAI-01 müşteri tarafı PDP tek politika otoritesidir; Cloudflare yalnızca bağlantı / erişim katmanıdır.
- Danışman stop bağımsız güvenlik kontrolüdür.
- Tenant izolasyonu zorunludur; tenantlar arası hafıza / veri erişimi yoktur.
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP / OAuth tokenları müşteri ortamında kalır.
- Merkezi SaaS'a yalnızca açıkça izin verilmiş asgari metadata ve güvenli sonuç özeti aktarılır.
- Business Center genel amaçlı terminal, shell veya uzaktan komut paneli değildir.
- Müşteri teknik ajan, model, politika, entegrasyon veya Hermes yapılandırması değiştiremez.
- P1–P5 uygulama görevleri bu dokümantasyon göreviyle başlatılamaz.

---

## 7. Kesinlikle Yapılmayacaklar

- Uygulama kodu, SQL, migration, altyapı veya deployment değişikliği.
- Canlı müşteri bağlantısı, gerçek token / secret kullanımı veya uzaktan komut.
- D-01 / D-01.1 dosyalarına, kararlarına, testlerine veya dallarına dokunmak.
- D-01.2 başlatmak.
- ADR'leri ACCEPTED yapmak veya insan kararı gerektiren ürün / güvenlik kararlarını kesinleştirmek.
- P0-H'yi self-review ile kapatmak; bağımsız inceleme yapılmış gibi göstermek.
- PR açmak, merge etmek veya main dalını değiştirmek.

---

## 8. Teslimatlar

- `docs/architecture/mobi-ai-internal-hermes-permission-and-operating-matrix.md` (bu belge)

---

## 9. Doğrulama ve Raporlama

- Mevcut belgelerle çelişki taraması yapıldı; çelişki sessizce çözülmedi.
- Kabul kriterleri: rol sınırları açık, Danışman stop normatif, KPI'lar ölçüm tanımı ile belirtildi, uygulama izni yok.
- Durum: `DOCUMENTATION_DELIVERED — INDEPENDENT REVIEW REQUIRED`.
