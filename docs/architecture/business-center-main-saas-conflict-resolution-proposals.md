# 10 İçerik Çatışması — Dosya Bazlı Çözüm Önerileri — BC-MAIN-SaaS-RECON-02

**Durum:** READY_FOR_REVIEW · öneriler only · **merge/rebase/cherry-pick uygulanmadı**  
**Görev ID:** BC-MAIN-SaaS-RECON-02  
**Tarih:** 2026-12-26  
**Teslim dalı:** `recon/BC-MAIN-SaaS-RECON-01`  
**Main:** `9277087169fb42bbeaf3ae1d65100facbbde7af8`  
**SaaS:** `cf15f2ffb29b02217bc304086b939aa44d033a5f` (task tabanı `6a520cf…`)  
**Ortak taban:** `6faaecc97c0cd78ced8b3b3f46157df386907a07`  
**Kaynak matris:** `business-center-main-saas-file-matrix.csv` (203 dosya)  
**Birleştirme kanıtı:** `git merge-tree` tree `149cd2ddc454b6b5d80313f9105cf5d56a24dcbb`; `merge-file` önizlemeleri

Bu rapor, RECON-01'de tespit edilen **10 içerik çatışması** için dosya bazında çözüm önerisi, gerekçe ve risk sunar. `package.json` ve `vite.config.ts` otomatik birleşti; ayrı bir “auto-merge inceleme” bölümü vardır, fakat 10 content conflict sayısına dahil değildir.

**Okuma yönü:** Aşağıda “main” = `main` (daha yeni UI), “SaaS” = `feature/business-center-saas-product-plan` (API/docs/mimari ve daha eski UI modülleri). Çatışma önizlemesinde `ours` main, `theirs` SaaS'tır.

---

## 1. Özet

| # | Dosya | Markers | Main ağırlıklı | SaaS ağırlıklı | Öneri | Ana risk |
|---|---|---|---:|---:|---|---|
| 1 | `src/App.tsx` | 8 | Yeni auth/notification/global search rotaları | Eski `SecurityPage`/`Workflow`/login modülleri | Tek rota tablosu; main yeni rotalar + SaaS eski modüllerinin uyarlanması | Rota çakışması/derin bağlantı kaybı |
| 2 | `src/components/pages/Approvals.tsx` | 5 | Yeniden tasarlanmış ledger/filtre/aksiyonlar | Eski başlık/kart ve risk etiketleri | Main UI korunur; SaaS risk/etiket/semantiği uygulanır | Aksiyon/regresyon kaybı |
| 3 | `src/components/pages/Chat.tsx` | 2 | `processUserCommand`, quick task, kalıcılık | Basit gönderim/yanıt akışı | Main sohbet UX korunur; SaaS yanıt şeması eşleştirilir | Mesaj tipi/çift yanıt/regresyon |
| 4 | `src/components/pages/Dashboard.tsx` | 3 | Yeni kart/seçim onayı | Worker sayıları (active/idle/done) | Main layout; SaaS metrikleri main veri katmanına eşlenir | Metrik tutarsızlığı |
| 5 | `src/components/pages/Reports.tsx` | 6 | Ölçekli collections/report mantığı | Worker sayıları + `SAMPLE_OPERATIONS` | Main rapor mantığı; SaaS sample/imports uygulanır | Çift sayma/ölçekleme hatası |
| 6 | `src/components/pages/Settings.tsx` | 1 | Şifre değiştirme kartı | Kullanıcılar/roller kartı | İki bölüm birleştirilir; demo/production ayrımı korunur | Yetki/oturum karışıklığı |
| 7 | `src/components/pages/Tasks.tsx` | 5 | Yörünge/3D ortam, modern detail | Klasik başlık/kart/detail | Main görünüm; SaaS detail/kart semantikleri korunur | Seçim durumu/performans |
| 8 | `src/components/pages/Workers.tsx` | 7 | `workerAvatars`, priority/status | Organizasyon rollerı/i konları, `useDemo` | Main grid/avatar; SaaS rol/security etiketleri | Eksik avatar/rol eşleşmesi |
| 9 | `src/data/demoData.ts` | 4 | Türkçe lowercase access ayrıntıları | Title-case access etiketleri/ek kayıtlar | Kanonik access şeması; main içerik + SaaS geçerli ekleri | Geçersiz access/filtre kaybı |
| 10 | `src/store/DemoStore.tsx` | 5 | `activityEvents`, `hydrateMemory`, `reopenApproval`, memo/task/approval aksiyonları | `advisorStop`, `auditLog`, stop/clear aksiyonları | Her iki durum/aksiyon birleşir; stop sırasında approve/reject engellenir; reset her ikisini temizler | State/reset/persist regresyonu |

**Kabul önerisi:** Her dosya için üç versiyon (`6faaecc`, `main`, SaaS) karşılaştırılır, çözüm PR'de dosya yüzeyinde işaretlenir, hedefli testler ve e2e koşulur. `--ours`/`--theirs` ile kör seçim yok.

---

## 2. Dosya bazlı öneriler

### 2.1 `src/App.tsx` — 8 çatışma

**Gözlem:** Main, yeni `LoginPage`, `AccountSwitcherModal`, `GlobalSearch`, `NotificationCenter`/toast ve yeni rotalar için importları ekliyor. SaaS, eski `SecurityPage`, `Login` ve `WorkflowPage` modüllerini/rol selülelerini içeriyor. Çatışma ağırlıklı olarak import blokları ve rota/layout yapısı.

**Öneri:**
- Tek `App`/`routes` yapısı tut; main'in yeni route/marka yapısını koru.
- SaaS'tan `SecurityPage`, `WorkflowPage` ve eski login yolları yalnızca hâlâ kullanılacaksa sabit bir route alias/modül olarak ekle; gereksiz eski importları düş.
- `LoginPage` ile eski `pages/Login` arasında tek kaynak/redirect belirle; iki login ekranı bir arada kalsın.
- Tüm importlar projede bulunmalı; kullanılmayan import/route kalıntısı temizlenir.
- Derin bağlantı (`?page=...`, `?worker=...`) ve fallback davranışı korunur.

**Gerekçe:** Main yeni arayüzün tek güvenilir kaynağı; SaaS'taki eski modüller ürün tarihi olarak kalabilir ama aynı işi iki kez yapmamalı.

**Risk:** Rota çakışması, eski modülün eksik importları, derin bağlantının kaybolması, çift login/toast düzeni.

**Test:** Tüm rotalar/navigasyon, derin bağlantılar, build/lint; e2e dashboard/settings/chat; eksik import/route hatası yok.

---

### 2.2 `src/components/pages/Approvals.tsx` — 5 çatışma

**Gözlem:** Main, daha yeni ledger filtreleri, scope/limit etiketleri, notlu karar ve reopen akısını içeriyor. SaaS, eski başlık/kart düzeni ve `RISK_LABELS`/`STATUS_LABELS` gibi etiket/imports sunuyor.

**Öneri:**
- Main'in onay sayfası/aksiyonlarını (approve/reject/reopen/reset/not) temel al.
- SaaS'tan `RISK_LABELS`, status/scope etiketleri ve risk görsellerini yalnızca kullanılacak şekilde uygula; etiket anahtarlarını tek kaynakta birleştir.
- Onay durumları ve filtreler `demoData`/store ile tutarlı olsun; advisor stop aktifken karar engeli varsa korunur.
- Eskiden kalan kart/başlık düzeninin gereksiz parçalarını temizle.

**Gerekçe:** Main UX'ini korumak, SaaS'taki risk/etiket bilgiyi kaybetmemek için iki katman birleştirilmeli.

**Risk:** Aksiyon regresyonu, etiket anahtar uyuşmazlığı, filtre sonucu değişmesi, stop sırasında yanlış karar.

**Test:** Approve/reject/reopen/reset, filtreler, sayı/etiket tutarlılığı; unit store + e2e approvals.

---

### 2.3 `src/components/pages/Chat.tsx` — 2 çatışma

**Gözlem:** Main, `processUserCommand`, hızlı görev oluşturma, görev/hafıza kartları, kalıcılık ve sıfırlama içeren zengin sohbet akışı sunuyor. SaaS, daha basit gönderim/yanıt/typing akışı sunuyor.

**Öneri:**
- Main'in sohbet UX'ini (komut işleme, quick task, kartlar, reset) temel al.
- SaaS'tan gereken canned reply/mesaj şeması/agent id davranışını eşleştir; çift yanıt üretimini önle.
- `addTask`/hafıza araması ile sohbet kartlarının bağlılığını koru; hızlı görev sonrası mesaj/state güncellemesi tutarlı olsun.
- Sohbet kalıcılık anahtarı ve sıfırlama davranışını tek kaynakta tut.

**Gerekçe:** Main'in işlevsel sohbetini korumak, SaaS'tan farkı yaratan yanıt mantığını silememek için.

**Risk:** Mesaj tipleri/agent id uyuşmazlığı, çift yanıt, quick task owner/hafıza hatası, kalıcılık bozulması.

**Test:** Mesaj gönderim, komut/quick task, görev oluşturma, sıfırlama, yenileme kalıcılığı; e2e chat.

---

### 2.4 `src/components/pages/Dashboard.tsx` — 3 çatışma

**Gözlem:** Main, yeni kart düzeni, seçim/onay bilgisi ve modern görsel dil sunuyor. SaaS, worker sayıları (active/idle/done tasks) ve daha eski `Card`/`Stat` düzenini içeriyor.

**Öneri:**
- Main dashboard layout/unıtsını koru.
- SaaS'taki worker/task sayım mantığını main'in veri kaynaklarına eşle; tek bir metrik kaynağı kullan.
- Seçim/onay odağı ve kart verileri aynı store/demo verisinden gelsin.
- Eski stat/kart bileşenlerinin çift kullanımını temizle.

**Gerekçe:** Metrikler aynı veriden gelmeli; main görünümü korunur.

**Risk:** Metrik farklı kaynaklardan gelirse tutarsızlık, stale sayaç, görsel/regresyon.

**Test:** Dashboard sayaçları/filtreleri, sayı tutarlılığı; e2e dashboard.

---

### 2.5 `src/components/pages/Reports.tsx` — 6 çatışma

**Gözlem:** Main, period/factor ile ölçeklenen collections/rapor mantığı ve modern kart kullanıyor. SaaS, worker sayıları ve `SAMPLE_OPERATIONS` ile eski kart düzenini içeriyor.

**Öneri:**
- Main'in rapor hesaplamasını/ölçeklemeyi temel al.
- SaaS'tan `SAMPLE_OPERATIONS`/sample veri ve gereken etiketleri uygula; çift veri kaynağı kullanma.
- Period/factor, toplamlar ve filtreler tek bir türetim fonksiyonundan gelsin.
- Rapor tutarlılık kontrolleri (toplam, açık/geciken) korunur.

**Gerekçe:** Raporların aynı veri/hesaplama üzerinden tutarlı olması.

**Risk:** Çift sayma, ölçekleme/faktor hatası, sample veri ile gerçek demo verisi karışması, toplam uyuşmazlığı.

**Test:** Rapor toplamları/filtreler/period; e2e reports; veri sayı kontrolleri.

---

### 2.6 `src/components/pages/Settings.tsx` — 1 çatışma

**Gözlem:** Main, aktif hesap için şifre değiştirme kartı sunuyor. SaaS, kullanıcılar/işletme rolleri için ayrı demo kartı sunuyor.

**Öneri:**
- İki kartı/bölümü birleştir; birini silmek yerine amaçları ayrı kalsın: (a) şifre/oturum, (b) demo kullanıcı/rol yönetimi.
- `currentUser`/account switch ve şifre değişimi akışı main'e göre tutarlı; kullanıcı listesi demo amacını açıkça belirtir.
- Gerçek kimlik/OIDC/MFA/tenant iddiası yok; demo etiketi korunur.
- Yetki/rol değişikliği sunucu tarafı olmadan production etkisi ilan edilmeyecek.

**Gerekçe:** Kullanıcı hem şifre hem kullanıcı yönetimi görmeli; demo/proteksiyon sınırı net kalmalı.

**Risk:** Oturum/hesap karışıklığı, rol etiketi uyuşmazlığı, demo yönetiminin production sanılması.

**Test:** Şifre değiştirme, account switch, kullanıcı/rol listesi, signOut; e2e settings/auth.

---

### 2.7 `src/components/pages/Tasks.tsx` — 5 çatışma

**Gözlem:** Main, yörünge/3D etkileşimli arayüz, modern detail ve hızlı aksiyonlar sunuyor. SaaS, klasik başlık/kart/detail ve daha eski düzeni içeriyor.

**Öneri:**
- Main yörünge/ görünümünü ve genel düzeni koru.
- SaaS'tan task detail/kart semantiklerini, durum/owner etiketlerini ve gereken geçişleri uygula.
- Seçim durumu, filtre/ara ve durum güncellemesi tek akışta olsun; çift detail/listen kaynakları temizle.
- Performans için ağır yörünge efektlerini test/performance ile sınırla.

**Gerekçe:** Main deneyimini koruyup SaaS'taki görev mantığını kaybetmemek.

**Risk:** Seçim/regresyon, DOM/performance, durum güncellemesi tutarsızlığı.

**Test:** Filtre/ara/detail/create/update status, sayı/ID tutarlılığı; e2e tasks.

---

### 2.8 `src/components/pages/Workers.tsx` — 7 çatışma

**Gözlem:** Main, `workerAvatars`/priority/status ve yeni grid sunuyor. SaaS, organizasyon rolü/i konları, `useDemo` ve daha eski düzeni içeriyor.

**Öneri:**
- Main worker grid/avatar/görsel dilini koru.
- SaaS'tan organizasyon rolü/security etiketlerini ve gereken ikonları uygula; rol/status eşleşmelerini `demoData` ile tek kaynakta tut.
- Worker profili/link ve durumu main akışına bağla; kullanılan importlar eksik olmasın.

**Gerekçe:** Avatar/rol bilgisi tek kaynaklı olmalı; main görünümü korunmalı.

**Risk:** Eksik avatar/visual, rol etiketi uyuşmazlığı, profil/regresyon.

**Test:** Worker grid/filtre/profile, rol/status etiketleri; e2e workers.

---

### 2.9 `src/data/demoData.ts` — 4 çatışma

**Gözlem:** Main, Türkçe lowercase `access` değerleri (`satın-alma, yonetici` vb.) ve ayrıntılı içerik kullanıyor. SaaS, title-case etiketler (`Satın Alma, Yönetici`) ve ek kayıt/alanlar içeriyor.

**Öneri:**
- `access` için kanonik anahtar/etiket eşlemesi tanımla; veri anahtarlarını kanonik değerlerde tut, etiketleri UI'da üret.
- Main'in ayrıntılı içeriğini temel al; SaaS'tan ek kayıt/alanları yalnızca geçerli anahtarlarla/tekrar olmayan ID'lerle ekle.
- Tüm kayıtlar `WORKERS`, `PRIORITY_LABELS`, `STATUS_LABELS`, kategori/access map'leriyle doğrulsun; sayaç/ID tekrar kontrolü.
- Eski title-case değerler varsa normalize et; filtre/arama sonucu değişirse test et.

**Gerekçe:** Veri ve UI etiketleri uyuşmalı; çift/kayıp kayıt önlenmeli.

**Risk:** Geçersiz access/filtre kaybı, ID tekrarı, kayıt kaybı, etiket/anahtar karışıklığı.

**Test:** Veri bütünlüğü (sayı, benzersiz ID, access/etiket), UI filtre/ara; unit `demoData` testi.

---

### 2.10 `src/store/DemoStore.tsx` — 5 çatışma

**Gözlem:** Main, `activityEvents`, `hydrateMemory`, `reopenApproval`, `pushEvent`, notlu approve/reject, memory/task/approval aksiyonları ve reset sunuyor. SaaS, `advisorStop`, `auditLog`, `startAdvisorStop`, `clearAdvisorStop` ve stop sırasında karar engelleme ekliyor.

**Öneri:**
- State: `workers`, `tasks`, `approvals`, `memory`, `activityEvents`, `advisorStop`, `auditLog` birleşsin; `INITIAL`/load hem seed activity hem stop/audit için temel alsın.
- Aksiyonlar: approve/reject (notlu), reopenApproval, startAdvisorStop, clearAdvisorStop, pushEvent, memory CRUD/pin, addTask/updateTaskStatus, addApproval; hepsi korunsun.
- `decide`: stop aktifken approve/reject/reopen engelleme; audit/activity kaydı doğru sırayla.
- `reset`: hem activityEvents hem advisorStop/auditLog'u seed'e döndürür; localStorage anahtarını/yeniden yazmayı doğrula.
- `loadDemoState`: eski/eksik alanlar için hydrate/güvenli fallback; activity ve audit için ayrı fallback.
- Oturum/kayıt anahtarı `mobi_ai_demo_state_v1`; şema sürümesi/gelecek uyumlu yükleme eklenebilir.

**Gerekçe:** İki dalın farkı özelliklerle birlikte karışmamalı; stop akışı ile aktivite/ denetim aynı state'te tutulmalı.

**Risk:** State/reset/persist regresyonu, stop sırasında karar, audit/activity sırası, eski localStorage şeması, aksiyon idrarları.

**Test:** Birim: approve/reject/reopen/stop/clear/reset/memory/task/approval; stop sırasında karar reddi; reset her iki alanı temizler; persist/yenileme. E2E: approvals/tasks/chat/settings entegrasyonu.

---

## 3. Otomatik birleşen dosyalar (10 content dışı)

### 3.1 `package.json` — auto

**Birleşme:** SaaS script'leri (`build:tekdosya`, `test:e2e`, `test:a11y`, `test:responsive`, `test:unit`, `test`, `test:tekdosya`) + main'in `dev` host/port değişikliği.

**Öneri:** Entegrasyon dalı SaaS'tan başlıyorsa script dosyaları orada vardır; `package.json`'da SaaS script'leri + main `dev` kalır. `test` hedeflerinin varlığını (`scripts/check-a11y-contrast.mjs`, `check-responsive.mjs`, `tek-dosya-yap.mjs`, `test-tek-dosya-tam.mjs`) ve `test:unit` komutunu doğrula. `main`'e ters yönde birleştirilirse bu script'ler eksiktir; ayrıca eklenmelidir.

**Risk:** Eksik script dosyası, `npm test`/build hatası, script yanlış hedef.

**Test:** `npm run lint`, `typecheck`, `test`, `build`; script hedefleri `--help`/dry-run gibi doğrulama.

### 3.2 `vite.config.ts` — auto

**Birleşme:** Main'in `server` (host/port/allowedHosts) ve `fileURLToPath` alias'ı + SaaS'ın `build.target: es2017`.

**Öneri:** İki ayarı birleştir; alias yolu/main server ayarları korunur. Build hedefi eskilere açıklık sağlar; test build'i doğrula.

**Risk:** Alias/server ayarı, build target uyumluluğu, preview davranışı.

**Test:** `npm run build`, preview, derin bağlantı/asset yolu; e2e.

---

## 4. Uygulama durumu ve sınırlar

- Bu raporda **hiçbir dosya değiştirilmedi**, merge/rebase/cherry-pick yapılmadı, `main`/SaaS remote değişmedi, deploy yok.
- Çözüm önerileri bir sonraki uygulama PR'si için planladır; uygulama öncesi yön/sahiplik/onay gerekir.
- D-01/D-01.1, P0-H ve P1–P5 kapsamı dışarıda; P0-H kapatılmadı, P1–P5 başlatılmadı.
- Her öneri, main/SaaS üç versiyonu ve hedefli testlerle doğrulanmadan uygulanmamalı.

**Sonraki adım:** Yön ve çatışma sahipliği onaylanınca, bu öneriler `integrate/main-ui-into-saas` üzerinde uygulanan bir PR'a dönüşür; her dosya için diff/test kanıtı bırakılır.