# Mobi AI Yönetim Konsolu — Spesifikasyon

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-E (BC-SaaS-P0-E)
**Bağımlılık:** Ürün planı §13.2; P0-E işletim modeli

---

## 1. Amaç

Müşteri Business Center alanından ayrı Mobi AI personel konsolunun ekran/modül ve yetki haritasını hazırlamak. Konsol yalnızca yetkili Mobi AI personeli ve iç Hermes ajanı içindir.

---

## 2. Konsol Modülleri ve Ekranları

| Modül | Açıklama | Erişim |
|---|---|---|
| SaaS sağlık ve operasyon durumu | Sistem sağlığı, servis durumu, performans metrikleri | Mobi AI personel |
| Tenant onboarding, lisans ve kurulum envanteri | Yeni müşteri kaydı, lisans planı, kurulum durumu | Mobi AI personel |
| Müşteri başına Hermes/Workers sürümü, bağlantı ve health | Her tenant için sürüm, bağlantı durumu, sağlık raporu | Mobi AI personel |
| İç Hermes ajanlarının görevleri, maliyetleri ve performansı | İç ajanların görev listesi, maliyet, başarı/hatası oranı | Mobi AI personel |
| GitHub görevleri, CI kanıtları, release ve onay kuyruğu | Görev dosyaları, CI sonuçları, release onayı | Mobi AI personel |
| Müşteri talepleri, destek/SLA ve değişiklik iş listeleri | Müşteri taleplerinin durumu, destek talepleri, SLA | Mobi AI personel |
| Güvenlik olayları, audit ve insan onayları | Güvenlik eventi, audit kaydı, onay kaydı | Mobi AI personel (auditor rolü) |
| Müşteri ortamı için kontrollü paket yayınlama, rollout/rollback görünümü | Paket yayınlama, sürüm güncelleme, rollback | Mobi AI personel |

---

## 3. Konsolun Olmayan Özellikleri

Aşağıdakiler Mobi AI Yönetim Konsolu'nda **olmaz**:

- Terminal / shell erişimi
- Uzaktan masaüstü
- Müşteri DB doğrudan yönetim paneli
- Keyfi müşteri sunucusu komutu çalıştırma

---

## 4. Rol / İzin / Veri / Oturum Sınırları

| Bilesen | Müşteri çalışma alanı | Mobi AI Yönetim Konsolu |
|---|---|---|
| Kimlik | Müşteri kullanıcı kimliği (OIDC) | Mobi AI personel kimliği (MFA) |
| Rol | owner / admin / approver / auditor / operator / viewer | Mobi AI personel rolleri |
| Oturum | Tenant-scoped | Personel-scoped |
| API yetkisi | Tenant-scoped API | Personel API |
| Veri erişimi | Sadece kendi tenant verisi | Tüm tenant metadata'sı (kontrol düzlemi) |
| Müşteri DB erişimi | YOK | YOK |
| Shell / terminal | YOK | YOK |

---

## 5. Teslimatlar

- Bu belge (`docs/architecture/mobi-ai-management-console-spec.md`)
- `docs/architecture/mobi-ai-internal-hermes-operating-model.md` (P0-E ana belge)

---

## 6. Kabul Kriterleri

- Konsolun müşteri alanından ayrımı ekran, rol, API ve veri düzeyi gereksinimleriyle tanımlanmıştır.
- Müşteri DB / shell / terminal erişimi konsolda yoktur.
- P0-A ve P0-C ile çelişki/tekrar varsa raporlanmış ve görevler arası sahiplik belirlenmiştir.
- Yalnızca dokümantasyon teslim edilmiştir.
