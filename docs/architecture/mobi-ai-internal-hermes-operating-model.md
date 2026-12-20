# Mobi AI İç Hermes Organizasyonu ve İşletim Modeli

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-E (BC-SaaS-P0-E)
**Bağımlılık:** Ürün planı §13, §15–17; P0-A; P0-C; MAI-01 yetki ve Danışman stop kararları

---

## 1. Amaç

Mobi AI'nın kendi SaaS ürününü, müşteri kurulumlarını ve hizmet operasyonunu Hermes ajanlarıyla nasıl yönettiğini uçtan uca tanımlamak. P0-A'daki rol tanımlarını tekrar yazmak yerine, bunları görev akışına, araç izinlerine, onay kapılarına, gözlemlenebilirliğe ve operasyon konsoluna dönüştürülebilir bir işletim modeline bağlamak.

---

## 2. İç Hermes Rolleri

| Rol | Sorumluluk | Politika otoritesi mi? |
|---|---|---|
| **Yönetici Hermes** | Yetkili insanın talimatlarını alır; işleri dağıtır; portföy ve operasyon özeti üretir | Hayır |
| **Ürün ve Yazılım Hermes** | GitHub görevleri, mimari dokümanlar, kod/test kanıtları, release hazırlığı | Hayır |
| **Operasyon Hermes** | Tenant onboarding, müşteri kurulum envanteri, sürüm/health, servis talepleri, SLA takibi | Hayır |
| **Araştırma ve İş Geliştirme Hermes** | Pazar, sektör, potansiyel müşteri ve ürün fırsat araştırması; kaynaklı raporlama | Hayır |
| **Danışman Hermes** | MAI-01 bağımsız güvenlik kontrolü ve kendi tanımlı sınırları içindeki stop | Hayır (bağımsız denetleyici) |

---

## 3. Tanımlanacak İşletim Ayrıntıları

| # | Ayrıntı | Açıklama |
|---|---|---|
| 1 | Rol × görev × araç × veri kapsamı × onay matrisi | Her rolün hangi görevi, hangi aracı, hangi veriye, hangi onayla erişebildiği |
| 2 | Her ajanın ayrı kimlik, profil, hafıza, sır alanı, bütçe, görev kapsamı ve audit kaydı | İç ajan izolasyonu |
| 3 | Ortak Hermes altyapısı kullanılsa dahi tenant / customer memory ve iç Mobi AI hafızasının kesin ayrımı | Müşteri ve iç hafıza karışmaz |
| 4 | Yönetici Hermes'in görev dağıtma yetkisi ile Danışman'ın bağımsız durdurma yetkisinin çakışmasız semantiği | Danışman stop'u Yönetici veya başka ajan kaldıramaz |
| 5 | GitHub iş akışında task dosyası → ajan görevi → kanıt → review → insan onayı → commit/push/release zinciri | Uçtan uca iş akışı |
| 6 | CI başarısızlığı, güvenlik ihlali, müşteri etkisi, bütçe aşımı ve belirsiz yetki durumlarında escalation | Escalation yolu |
| 7 | İç ajanların müşteri sistemlerine doğrudan/sınırsız erişememesi; destek erişiminin süreli, kapsamlı, müşteri onaylı ve audit'li olması | Destek erişimi kısıtlaması |
| 8 | İnsanların hangi durumlarda onay vereceği, reddedeceği veya işi durduracağı | İnsan onay kriterleri |
| 9 | İç ajanların performans, maliyet, görev süresi, hata ve yeniden iş oranlarının ölçümü | Gözlemlenebilirlik |

---

## 4. Mobi AI Yönetim Konsolu

Müşteri Business Center alanından ayrı Mobi AI personel konsolunun ekran/modül ve yetki haritası:

- SaaS sağlık ve operasyon durumu
- Tenant onboarding, lisans ve kurulum envanteri
- Müşteri başına Hermes/Workers sürümü, bağlantı ve health
- İç Hermes ajanlarının görevleri, maliyetleri ve performansı
- GitHub görevleri, CI kanıtları, release ve onay kuyruğu
- Müşteri talepleri, destek/SLA ve değişiklik iş listeleri
- Güvenlik olayları, audit ve insan onayları
- Müşteri ortamı için kontrollü paket yayınlama, rollout/rollback görünümü

**Bu konsol terminal, shell, uzaktan masaüstü veya müşteri DB yönetim paneli değildir.**

---

## 5. Kapsam Dışı

- Hermes ajanlarını fiilen kurmak veya yeniden yapılandırmak.
- Gerçek müşteri sistemlerine bağlanmak.
- UI/backend/DB/infra kodu yazmak.
- Danışman stop yetkisini Yöneticiye devretmek.
- İç personel rolünü müşteri tenant rolüyle birleştirmek.

---

## 6. Teslimatlar

- `docs/architecture/mobi-ai-internal-hermes-operating-model.md` (bu belge)
- `docs/architecture/mobi-ai-management-console-spec.md`
- Rol/yetki matrisi ve kritik iş akışları
- Operasyonel KPI ve audit alanları listesi

---

## 7. Kabul Kriterleri

- Beş iç Hermes rolünün görev, araç, veri ve onay sınırları açık.
- Danışman bağımsızdır; stop'u Yönetici veya başka ajan kaldıramaz.
- Müşteri ve iç Mobi AI hafızaları/kimlikleri/sırları ayrıdır.
- Müşteri ortamına sınırsız uzaktan erişim yoktur.
- Konsolun müşteri alanından ayrımı ekran, rol, API ve veri düzeyi gereksinimleriyle tanımlanmıştır.
- P0-A ve P0-C ile çelişki/tekrar varsa raporlanmış ve görevler arası sahiplik belirlenmiştir.
- Yalnızca dokümantasyon teslim edilmiştir.
