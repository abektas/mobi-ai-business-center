# Hermes Görevi — Main / SaaS Dalı Uzlaştırma Denetimi

**Görev ID:** BC-MAIN-SaaS-RECON-01  
**Öncelik:** P0 — entegrasyon öncesi zorunlu  
**Durum:** READY_FOR_HERMES  
**Repo:** abektas/mobi-ai-business-center  
**İnceleme tarihi:** 2026-12-26  
**Ana dal:** `main` — `9277087169fb42bbeaf3ae1d65100facbbde7af8`  
**Mimari çalışma dalı:** `feature/business-center-saas-product-plan` — `6a520cf684bd165151ad69dcaab1030ca0058550`  
**Ortak taban:** `feature/ui-prototype` — `6faaecc97c0cd78ced8b3b3f46157df386907a07`

## 1. Amaç

Main dalında 15–24 Aralık arasında biriken arayüz geliştirmelerini, SaaS ürün/mimari çalışma dalındaki 145 commitlik ilerlemeyle güvenli biçimde uzlaştırmak için kanıtlı entegrasyon planı hazırla.

Bu görev doğrudan merge, rebase, cherry-pick, uygulama değişikliği veya deployment yetkisi vermez. Önce dosya bazlı çatışma ve davranış analizi yapılır; entegrasyon için ayrı bir çalışma dalı önerilir.

## 2. Başlangıçta doğrulanmış durum

- `main`, ortak tabana göre 4 commit ileride; SaaS dalı 145 commit ileride. Dallar diverged durumdadır.
- Main tarafındaki dört commit:
  - `c94060bb` — Dashboard, görev ve çalışan arayüzü
  - `e204cc41` — Onay ekranı ve DemoStore
  - `1d2be12e` — tarayıcı içi demo kimlik doğrulama, hesap değiştirme, sohbet/hafıza
  - `92770871` — bildirim merkezi ve sohbet arayüzü
- Main son commitinde 5 dosya değişmiştir; en büyük değişiklikler `Chat.tsx` ve yeni `NotificationCenter.tsx`.
- SaaS dalında `business-center-api/`, MAI-01 konnektör/API testleri, mimari belgeler, P0–P5 görev envanteri ve `docs/tasks/business-center-saas-task-register.md` bulunur.
- SaaS görev kayıt defterinde P0-H bağımsız inceleme/gap kapanışı bekliyor; P1–P5 uygulama işleri insan onayı olmadan blokelidir.
- Main dalındaki `package.json` yalnızca build/dev/preview komutlarını içeriyor; SaaS dalında ayrıca unit, E2E, a11y ve responsive test komutları tanımlı.
- Main'deki AuthStore tarayıcı `localStorage` içinde kullanıcı ve parola hash verisi tutan demo uygulamasıdır. PBKDF2 kullanımı tek başına sunucu tarafı kimlik doğrulama, MFA, OIDC veya tenant izolasyonu sağlamaz.
- Main UI kendisini hâlâ demo olarak tanımlar; gerçek Hermes/ödeme/sipariş/mesaj entegrasyonu olduğu varsayılmamalıdır.

## 3. İnceleme kapsamı

1. Ortak tabandan sonraki dört main commitinin tam diff'ini çıkar.
2. SaaS dalındaki aynı dosyalarla karşılaştır; özellikle:
   - `src/App.tsx`
   - `src/components/pages/*`
   - `src/store/DemoStore.tsx`
   - `src/index.css`
   - `src/components/auth/*`
   - `src/components/NotificationCenter.tsx`
   - `src/lib/*`
   - `business-center-api/*`
3. Main'de eklenen kimlik doğrulama, hesap değiştirme ve bildirim davranışlarının yalnızca demo/localStorage düzeyinde kaldığını kanıtla.
4. SaaS API, PDP/MAI-01, tenant izolasyonu ve müşteri veri sınırıyla çelişen bir UI davranışı olup olmadığını incele.
5. Her değişiklik için `KEEP_MAIN`, `KEEP_SAAS`, `MERGE_MANUALLY` veya `REJECT` kararı ve gerekçesi yaz.
6. Entegrasyon sırası, olası çatışmalar, test planı ve geri dönüş yolunu hazırla.

## 4. Kesin sınırlar

- `main` dalına doğrudan commit/push yapma.
- İki dalı otomatik birleştirme; force-push yapma.
- D-01 / D-01.1 dosyalarına dokunma.
- P0-H durumunu bağımsız inceleme tamamlanmadan kapatma.
- P1–P5 uygulamasını başlatma; kimlik, MFA veya tenant altyapısını demo koduyla üretim hazır ilan etme.
- Gerçek müşteri verisi, sır veya canlı sistem kullanma.
- Deployment yapma.
- Test silme, gevşetme veya başarısız sonucu gizleme.

## 5. Teslimatlar

- `docs/architecture/business-center-main-saas-branch-reconciliation-report.md`
- Dosya bazlı değişiklik/çatışma matrisi
- Önerilen entegrasyon dalı ve adımları
- Demo ile production davranışlarının açık ayrımı
- Test ve geri dönüş planı
- Açık blocker ve insan kararı listesi

## 6. Kabul kriterleri

- Dört main commitinin tamamı ve SaaS dalındaki karşılıkları incelenmiş olmalı.
- Dosya sayıları ve commit SHA'ları Git verisiyle doğrulanmalı.
- Kimlik doğrulamanın gerçek backend/OIDC/MFA olmadığı açıkça belgelenmeli.
- MAI-01 PDP tek politika otoritesi ve müşteri tarafı veri sınırı korunmalı.
- D-01 / D-01.1 değişmemiş olmalı.
- P0-H ve P1–P5 yetki kapıları korunmalı.
- Entegrasyon kararı kanıtlı olmalı; bu görev kapsamında merge veya deployment yapılmamalı.

**Başarı ölçütü:** Uygulama dalları birleştirilmeden önce güvenli, test edilebilir ve geri alınabilir tek bir entegrasyon planı sunulması.
