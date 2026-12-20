# P0-E — Mobi AI İç Hermes Organizasyonu ve İşletim Modeli

**Görev ID:** BC-SaaS-P0-E  
**Öncelik:** P0 — Mimari / operasyon hazırlığı  
**Durum:** READY_FOR_HERMES  
**Bağımlılıklar:** Ürün planı §13, §15–17; P0-A; P0-C; MAI-01 yetki ve Danışman stop kararları.

## 1. Amaç

Mobi AI'nın kendi SaaS ürününü, müşteri kurulumlarını ve hizmet operasyonunu Hermes ajanlarıyla nasıl yöneteceğini uçtan uca tanımla. P0-A'daki rol tanımlarını tekrar yazmak yerine, bunları görev akışına, araç izinlerine, onay kapılarına, gözlemlenebilirliğe ve operasyon konsoluna dönüştürülebilir bir işletim modeline bağla.

## 2. İç Hermes rolleri

- Yönetici Hermes: Yetkili insan talimatlarını alır, işleri dağıtır, portföy ve operasyon özeti üretir; politika otoritesi değildir.
- Ürün ve Yazılım Hermes: GitHub görevleri, mimari dokümanlar, kod/test kanıtları ve release hazırlığı.
- Operasyon Hermes: Tenant onboarding, müşteri kurulum envanteri, sürüm/health, servis talepleri ve SLA takibi.
- Araştırma ve İş Geliştirme Hermes: Pazar, sektör, potansiyel müşteri ve ürün fırsatı araştırması; kaynaklı raporlama.
- Danışman Hermes: MAI-01 bağımsız güvenlik kontrolü ve kendi yetki sınırları içindeki stop. Yönetici veya uzman ajan stop'u kaldıramaz.

## 3. Tanımlanacak işletim ayrıntıları

1. Rol × görev × araç × veri kapsamı × onay matrisi.
2. Her ajanın ayrı kimlik, profil, hafıza, sır alanı, bütçe, görev kapsamı ve audit kaydı.
3. Ortak Hermes altyapısı kullanılsa dahi tenant/customer memory ve iç Mobi AI hafızasının kesin ayrımı.
4. Yönetici Hermes'in görev dağıtma yetkisi ile Danışman'ın bağımsız durdurma yetkisinin çakışmasız semantiği.
5. GitHub iş akışında task dosyası → ajan görevi → kanıt → review → insan onayı → commit/push/release zinciri.
6. CI başarısızlığı, güvenlik ihlali, müşteri etkisi, bütçe aşımı ve belirsiz yetki durumlarında escalation.
7. İç ajanların müşteri sistemlerine doğrudan/sınırsız erişememesi; destek erişiminin süreli, kapsamlı, müşteri onaylı ve audit'li olması.
8. İnsanların hangi durumlarda onay vereceği, reddedeceği veya işi durduracağı.
9. İç ajanların performans, maliyet, görev süresi, hata ve yeniden iş oranlarının ölçümü.

## 4. Mobi AI Yönetim Konsolu

Müşteri Business Center alanından ayrı Mobi AI personel konsolunun ekran/modül ve yetki haritasını hazırla:
- SaaS sağlık ve operasyon durumu.
- Tenant onboarding, lisans ve kurulum envanteri.
- Müşteri başına Hermes/Workers sürümü, bağlantı ve health.
- İç Hermes ajanlarının görevleri, maliyetleri ve performansı.
- GitHub görevleri, CI kanıtları, release ve onay kuyruğu.
- Müşteri talepleri, destek/SLA ve değişiklik iş listeleri.
- Güvenlik olayları, audit ve insan onayları.
- Müşteri ortamı için kontrollü paket yayınlama, rollout/rollback görünümü.

Bu konsol terminal, shell, uzaktan masaüstü veya müşteri DB yönetim paneli değildir.

## 5. Kapsam dışı

- Hermes ajanlarını fiilen kurmak veya yeniden yapılandırmak.
- Gerçek müşteri sistemlerine bağlanmak.
- UI/backend/DB/infra kodu yazmak.
- Danışman stop yetkisini Yöneticiye devretmek.
- İç personel rolünü müşteri tenant rolüyle birleştirmek.

## 6. Teslimatlar

- `docs/architecture/mobi-ai-internal-hermes-operating-model.md`
- `docs/architecture/mobi-ai-management-console-spec.md`
- Rol/yetki matrisi ve kritik iş akışları.
- Operasyonel KPI ve audit alanları listesi.

## 7. Kabul kriterleri

- Beş iç Hermes rolünün görev, araç, veri ve onay sınırları açık.
- Danışman bağımsızdır; stop'u Yönetici veya başka ajan kaldıramaz.
- Müşteri ve iç Mobi AI hafızaları/kimlikleri/sırları ayrıdır.
- Müşteri ortamına sınırsız uzaktan erişim yoktur.
- Konsolun müşteri alanından ayrımı ekran, rol, API ve veri düzeyi gereksinimleriyle tanımlanmıştır.
- P0-A ve P0-C ile çelişki/tekrar varsa raporlanmış ve görevler arası sahiplik belirlenmiştir.
- Yalnızca dokümantasyon teslim edilmiştir.