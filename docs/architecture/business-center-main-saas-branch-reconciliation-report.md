# Main / SaaS Dalı Uzlaştırma Denetimi — BC-MAIN-SaaS-RECON-01

**Durum:** RECON-01 raporu + RECON-02 çatışma önerileri · **READY_FOR_REVIEW** · merge/rebase/cherry-pick/deployment yok  
**Görev ID:** BC-MAIN-SaaS-RECON-01 (bu raporda RECON-02 teslimi eklenmiştir)  
**Öncelik:** P0 — entegrasyon öncesi zorunlu  
**Repo:** `abektas/mobi-ai-business-center`  
**Tarih:** 2026-12-26  
**Main:** `main` @ `9277087169fb42bbeaf3ae1d65100facbbde7af8`  
**SaaS:** `feature/business-center-saas-product-plan` @ `cf15f2ffb29b02217bc304086b939aa44d033a5f`  
**Görevde adı geçen SaaS tabanı:** `6a520cf684bd165151ad69dcaab1030ca0058550`  
**Ortak taban:** `6faaecc97c0cd78ced8b3b3f46157df386907a07`  
**Teslim dalı:** `recon/BC-MAIN-SaaS-RECON-01` (SaaS'tan türetildi; `main`'e doğrudan commit/push yok)

**RECON-02:** 10 içerik çatışması için dosya bazlı çözüm önerisi/gerekçe/risk `business-center-main-saas-conflict-resolution-proposals.md` dosyasında. Bu rapor birleştirme uygulamadı; öneriler READY_FOR_REVIEW'dir.

---

## 1. Sonuç özeti

1. `main`, ortak tabandan **4 commit** ileride; SaaS dalı **146 commit** ileride. Görevde adı geçen `6a520cf`, `cf15f2f`'in parent'ıdır; `cf15f2f` sadece bu göreve ilişkin dokümanı ekler. Yani görev yazılmadan önce SaaS **145** commit'dir.
2. İki dalın birleştiği dosya kümesi **203** farklı dizindir: **22 yalnız main**, **169 yalnız SaaS**, **12 ikisinde de değişti**.
3. 12 kesişmenin **10'u içerik çatışması**, **2'si (package.json, vite.config.ts) otomatik birleştirme** ile çözüldü. Otomatik birleştirme teknik olarak başarılı oldu, ancak inceleme/test gerektirir.
4. Öneri: entegrasyon dalı **SaaS'tan** başlatılıp `main`'in 4 UI commit'i oraya birleştirmek. Bu, SaaS'taki API/PDP/docs/test içeriğini korur ve `main`'in daha yeni arayüz katmanını ekler. Ters yön (`main`'e SaaS) daha risklidir: `main`'de yok olan script dosyalarına referans veren package.json ve daha eski UI sayfaları gelebilir.
5. Bu görev **birleştirme uygulamadı**. `git merge-tree` ile salt okunur bir birleştirme ağacı üretildi (`149cd2ddc454b6b5d80313f9105cf5d56a24dcbb`); bu bir plan/çatışma kanıtıdır, branch'e uygulanmadı.
6. `main` demo uygulamasıdır: kimlik `localStorage`/`sessionStorage` içinde, PBKDF2 ile istemci tarafı hash'lenir; sunucu tarafı kimlik, OIDC, MFA, tenant izolasyonu veya PDP yoktur. SaaS'taki PDP/tenant mimarisi bu demo davranışını production etkisi ilan etmez.
7. P0-H hâlâ `READY_FOR_HERMES`; P1–P5 blokeli; D-01/D-01.1 dosyalarına dokunulmadı. Bu rapor P0-H'yi kapatmaz.

---

## 2. Doğrulanmış Git durumu

### 2.1 Shallow/graft düzeltmesi

Başlangıçta local `main` shallow/graft'tı ve yalnız `9277087` görünüyordu; `git merge-base main SaaS` sonuç vermiyordu. Bu, "merge base yok" gibi bir sonuca kaymaması için `git fetch --unshallow origin main` yapıldı. Sonra:

- `main` logunda `c94060b`, `e204cc4`, `1d2be12`, `9277087` göründü.
- `git merge-base main SaaS` = `6faaecc` (ortak taban).
- `git rev-list --left-right --count main...SaaS` = **`4  146`**.
- `main` 4 commit, SaaS 146 commit ileride; `main`'e özgü 4 commit (`c94060b`, `e204cc4`, `1d2be12`, `9277087`), SaaS'a özgü 146 commit var.

Bu doğrulama sadece local repository metasına uygundu; remote branch/SHA'lar değişmedi.

### 2.2 Main commitleri

| Commit | Konu | Değişen dosya (commit) |
|---|---|---|
| `c94060b` | Dashboard/tasks/workers arayüz iyileştirmesi | 20 |
| `e204cc4` | Approvals sayfası ve DemoStore aksiyonları | 2 |
| `1d2be12` | Auth, hesap değiştirme, Chat/Memory iyileştirmeleri | 14 |
| `9277087` | NotificationCenter ve Chat iyileştirmesi | 5 |

Toplam commit dosya teması 41'dir; benzersiz `main` dosyası **34**'tür (birkaç dosya birden fazla commit'te değişti). `main` vs taban: **34 dosya, +10.864 / −932**.

Son commit `9277087` 5 dosya değişti: `App.tsx`, `NotificationCenter.tsx` (yeni), `Chat.tsx`, `index.css`, `DemoStore.tsx`. Görevin "son committe 5 dosya" ifadesi bu verilerle uyuşuyor.

### 2.3 SaaS commitleri ve alanlar

- `cf15f2f` → bu görev dosyasını ekler; parent `6a520cf`.
- `6a520cf` ve öncesi: P0/P1 dokümanları, MAI-01 mimarisi, `business-center-api`, testler, UI sayfaları, config.
- `6faaecc` vs SaaS: **181 dosya, +27.946 / −531**.
- Büyük alanlar: `business-center-api/` (8 dosya), `docs/` (122), `src/lib/*-api`/`pdp-connector`/`mai01-konnektor` testleri, `scripts/` (9), yeni `Studio`/`Workflow` sayfaları, `tsconfig`/`vite.config.tekdosya.ts` vb.
- SaaS'ta `src/components/auth/*`, `NotificationCenter.tsx`, `GlobalSearch.tsx`, `LiveActivityFeed.tsx`, agent avatar jpg'leri **yok**; bunlar main'e özgüdür.

---

## 3. Dosya bazlı matris

Komple matris: `docs/architecture/business-center-main-saas-file-matrix.csv`  
Satır: 203 dosya + başlık. Sütunlar: `path`, `main_change`, `saas_change`, `conflict`, `decision`, `notes`.

Karar dağılımı:

| Karar | Dosya sayısı | Anlam |
|---|---:|---|
| `KEEP_MAIN` | 22 | Yalnız main'de var; yeni UI/asset/notification olarak mainden entegre edilir |
| `KEEP_SAAS` | 169 | Yalnız SaaS'ta var; API/docs/test/mimari olarak SaaS dalında kalır, main'e port edilmez |
| `MERGE_MANUALLY` | 12 | İki taraf da değiştirdi; 10 içerik çatışması + 2 otomatik teknik birleştirme |

Kesişen 12 dosya:

| Dosya | Conflict | Karar | Not |
|---|---|---|---|
| `package.json` | auto | MERGE_MANUALLY | SaaS script'leri + main `dev` host/port birleşti; script dosyalarının varlığını doğrula |
| `src/App.tsx` | content | MERGE_MANUALLY | rotalar/main UI vs SaaS mimari değişikliği |
| `src/components/pages/Approvals.tsx` | content | MERGE_MANUALLY | approvals akışı/state |
| `src/components/pages/Chat.tsx` | content | MERGE_MANUALLY | chat/message davranışı |
| `src/components/pages/Dashboard.tsx` | content | MERGE_MANUALLY | dashboard veri/UI |
| `src/components/pages/Reports.tsx` | content | MERGE_MANUALLY | raporlar/veri |
| `src/components/pages/Settings.tsx` | content | MERGE_MANUALLY | ayarlar/session |
| `src/components/pages/Tasks.tsx` | content | MERGE_MANUALLY | görev akışı/state |
| `src/components/pages/Workers.tsx` | content | MERGE_MANUALLY | worker/ajan durumu |
| `src/data/demoData.ts` | content | MERGE_MANUALLY | seed verileri/uzlaşma |
| `src/store/DemoStore.tsx` | content | MERGE_MANUALLY | store aksiyonları/state |
| `vite.config.ts` | auto | MERGE_MANUALLY | main server/alias + SaaS `target: es2017` |

`git merge-tree --write-tree` bu 10 dosyada `CONFLICT (content)` verdi; `package.json` ve `vite.config.ts` otomatik birleşti. Çatışma işareti sayıları: App 8, Approvals 5, Chat 2, Dashboard 3, Reports 6, Settings 1, Tasks 5, Workers 7, demoData 4, DemoStore 5 (toplam 46 `<<<<<<<` başlangıç işareti).

### 3.1 Yalnız main (22)

- `index.html`
- `public/assets/aistudio/*.jpeg` (4)
- `src/...` altındaki 17 yeni/mutagen dosya: `GlobalSearch.tsx`, `LiveActivityFeed.tsx`, `NotificationCenter.tsx`, `auth/AccountSwitcherModal.tsx`, `auth/LoginPage.tsx`, 6 agent avatar jpg'si, `lib/workerAvatars.ts` ve benzeri yeni UI/asset dosyaları.

Bu dosyalar main'in yeni arayüz katmanını oluşturur; SaaS'ta karşılığı yoktur. Entegre edilirken SaaS'ta var olan API/docs katmanına dokunmadan eklenir.

### 3.2 Yalnız SaaS (169)

- `docs/`: 122 dosya (P0–P5 görevleri, MAI-01 mimarisi, raporlar, ADR, task register).
- `src/`: 23 dosya (API client'ları, `pdp-connector.ts`, `mai01-konnektor.ts`, testler, `Studio`/`Workflow` sayfaları, config).
- `scripts/`: 9 dosya (e2e, a11y, responsive, tek-dosya, P0 script'leri).
- `business-center-api/`: 8 dosya (API uygulaması, test, config, Dockerfile).
- Kök: 4 (`FINAL.md`, `tsconfig.json`, `vite.config.tekdosya.ts` ve benzeri).
- `dist-tek-dosya/`: 2; `.github/`: 1 (`mai01-d011-api-ci.yml`).

Bu dosyalar main'e port edilmemeli; entegrasyon dalı zaten SaaS'tan başladığı için yerlerinde kalır. `main`'e taşınması, API/docs katmanını UI dalına karıştırır ve yetki/tenant sınırlarını bulanıklaştırır.

---

## 4. Çatışma ve davranış analizi

### 4.1 Teknik birleştirme kanıtı

`git merge-tree --write-tree main SaaS` çıktısı:

- merge tree OID: `149cd2ddc454b6b5d80313f9105cf5d56a24dcbb`
- 10 dosyada content conflict;
- `package.json` ve `vite.config.ts` otomatik;
- `package.json` otomatik sonucu: SaaS script'leri (`build:tekdosya`, `test:e2e`, `test:a11y`, `test:responsive`, `test:unit`, `test`, `test:tekdosya`) + main'in `dev` host/port değişikliği;
- `vite.config.ts` otomatik sonucu: main'in `server`/`fileURLToPath` alias'ı + SaaS'ın `build.target: es2017` ayarı.

Bu sonuç **branch'e uygulanmadı**; sadece çatışma/plan kanıtıdır.

**Kritik not:** Otomatik birleşen `package.json`, script dosyalarını varsayar. Bu script'ler SaaS dalında var (`scripts/check-a11y-contrast.mjs`, `check-responsive.mjs`, `tek-dosya-yap.mjs`, `test-tek-dosya-tam.mjs`), `main`'de yok. Dolayısıyla entegrasyon dalı SaaS'tan başlatılmazsa `npm test`/`build` kırılabilir. Ters yön seçilirse bu script'ler ve test altyapısı ayrıca eklenmelidir.

### 4.2 Demo kimlik/auth

Kanıt:

- `main:src/store/AuthStore.tsx`: `USERS_KEY` `localStorage`, `SESSION_KEY` `sessionStorage`/`localStorage`; PBKDF2-SHA-256, 100.000 iterasyon; 5 hatalı denemede 15 sn kilit.
- `main` package.json yalnız `dev/build/preview`; sunucu/backend yok.
- `AuthStore` içinde `fetch`/API çağrısı yok; kullanıcı/şifre hash'i tarayıcıda tutulur; rol kontrolleri UI/client tarafında.
- SaaS docs (`mai01-trusted-server-and-data-architecture.md`): mevcut demo “tamamen istemci taraflı React SPA”; yetkilendirme, PDP, onay, tenant izolasyonu ve denetim tarayıcıda çalışır; GÜV-01…GÜV-04 üretim engelleri.
- `pdp-connector.ts`: Workers `mobi_platform/policy.py` kaynağına dayanır; bağlantı/hata/geçersiz yanıtta fail-closed `DENY`; demo'da gerçek bağlantı yoksa DENY.

Sonuç: main UI'sinin SaaS'a birleştirişimi sunucu kimlik doğrulaması üretmez. Entgrasyon, demo auth'u production auth sanmamalı; gerçek OIDC/MFA/tenant/PDP için ayrı ve onaylı çalışma gerekir.

### 4.3 MAI-01/PDP/tenant/veri sınırı

- `business-center-api/src/index.ts`: `MOCK_PDP`/`SIMULATION_MODE`/`VAULT_DEV_MODE` açıksa sunucu başlamaz (“refusing to start”); mock PDP üretimde sessizce fallback etmez.
- `docs/architecture/mai01-trusted-server-and-data-architecture.md`: PDP (`mobi_platform`) tek politika karar otoritesi; fail-closed; karar imzalı; tüm hassas işlem PDP'den geçer.
- Tenant izolasyonu: tenant başına ayrı PostgreSQL/instance; merkezi kontrol düzlemi tenant DB'ye doğrudan bağlanmaz/SQL çalıştırmaz; tenant-initiate outbound mTLS kanalı; `tenant_id` yalnız doğrulanmış oturum JWT'inden gelir (header/body/query reddedilir).
- Danışman durdurması: PDP state'te; kaldırma yalnız `human_authority` + MFA + PDP R09 doğrulamasıyla.
- Müşteri tarafı veri (dosya, hafıza, restricted içerik, prompt/output, sır/token) müşteri tarafında kalır; merkezî çalışma alanı ayrı kimlik/rol/oturum/API/veri izolasyonuna tabidir.

Bu bulgular, main'in demo UI'sının SaaS'ın PDP/tenant modeliyle **dosya/diff düzeyinde** çelişmediğini gösteriyor; ancak davranışsal/tenant testi bu görevin kapsamında değil. Entegrasyon, PDP'yi sunucu tarafında ve tek otorite olarak bırakmalı; UI'da lokal PDP kararı üretmemeli.

### 4.4 Sınırlamalar

Bu rapor Git diff, dosya envanteri ve belge düzeyindedir; uçtan uca tenant izolasyon saldırısı, PDP kararı senaryosu veya performans testi değildir. Çatışma çözümü için üç versiyon (base/main/SaaS) karşılaştırılmalı; `--ours`/`--theirs` ile kör seçim yapılmamalı.

---

## 5. Önerilen entegrasyon planı

### 5.1 Yön

**Öneri (varsayılan): SaaS'tan türetilen entegrasyon dalına `main`'i birleştirmek.**

Gerekçe:
- SaaS 146 commit/181 dosya ile API, PDP, tenant/docs/test altyapısını içerir.
- `main` 4 commit/34 dosya ile daha yeni arayüz katmanını içerir.
- `main`'i SaaS'a birleştirmek, SaaS'ın mevcut script/test dosyalarını korur; ters yönde `main`'de olmayan scriptlere referans riski vardır.
- `main` hâlâ default/çalışan demo dalı olarak kalabilir; birleştirme ayrı bir onaylı PR ile yapılır.

Alternatif: `main`'den türetip SaaS'ı birleştirmek. Daha fazla API/docs içerik gelir, ancak daha eski UI sayfalarıyla çatışma ve eksik script/test riski yüksektir; ayrı bir UI stratejisi ve script ekleme gerekir. Bu görevde önerilmez.

### 5.2 Adımlar (uygulanmadı, plan)

1. `git fetch origin --prune`
2. `git switch -c integrate/main-ui-into-saas origin/feature/business-center-saas-product-plan` (başlangıç: `cf15f2f`)
3. `git merge --no-ff main` — rebase/cherry-pick değil; geçmişi korur, 4 main commit'i görünür kalır.
4. 10 content conflict'ini üç versiyon üzerinden çöz: `6faaecc:path`, `main:path`, `SaaS:path`. SaaS'taki API/PDP/tenant import ve davranışını, main'in yeni UI davranışını koru; gereksiz eski UI kodunu at.
5. `package.json`: SaaS script'lerini koru (branch'te dosyalar var), main'in `dev` host/port'unu ekle; `test` hedeflerinin var olduğunu doğrula.
6. `vite.config.ts`: main'in `server`/alias'ı + SaaS'ın `build.target: es2017`'sini birleştir.
7. Kalan conflict yokken: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run test:e2e`, `npm run test:a11y`, `npm run test:responsive`.
8. Diff/stat ve dosya envanterini yeniden kontrol et; D-01/D-01.1 değişmedi, P0-H/P1–P5 kapıları korundu.
9. Integration branch'ine push + PR; bağımsız inceleme; ana dala/çıktıya merge öncesi insan onayı.
10. Deployment: bu görevde yetki yok; ayrı onay/plan.

### 5.3 Test planı

- Birim/entegre test: SaaS'taki `test:unit` (Node strip-types) ve mevcut test script'leri; main'deki Vitest altyapısı bu branch'te yok, taşınacaksa ayrı karar.
- E2E: `test:e2e` (gerçek Chrome); 60 kontrol sayısı branch'te doğrulanmalı.
- A11y/responsive: `test:a11y`, `test:responsive` (SaaS'ta script var).
- Build/typecheck/lint; `tsc` ve Vite build.
- Conflict dosyaları için hedefli test: onay akışı, görev/worker durumu, chat, session/account switch, demo data sayıları.
- D-01/D-01.1 ve P0-H/P1–P5 dosyalarında değişiklik yokluğu; `git diff --name-status 6a520cf..integration` ile doğrula.

### 5.4 Geri dönüş

- Integration branch only; `main` ve SaaS remote branch'lerine doğrudan push yok.
- Sorun olursa: `git reset --hard` veya branch silme; remote'da sadece entegrasyon dalı silinir.
- Yanlış merge commit yapılmışsa `git revert -m 1 <merge-sha>`; force-push kullanılmaz.
- Önceden tag/backup: `git tag backup/pre-integration-<tarih>` ve remote branch snapshot.

---

## 6. Açık blocker ve insan kararları

1. **Birleştirme yönü onayı:** Öneri `main → SaaS`; alternatif `SaaS → main`. Hangisi kabul ediliyor?
2. **Çatışma çözümü sahibi:** 10 content conflict için kod/UI/API sahipliği ve kabul imzası kimde?
3. **P0-H:** Bağımsız inceleme henüz tamamlanmadı; bu rapor P0-H'yi kapatmaz. P0-H kabul kapısı nasıl işaretleniyor?
4. **P1–P5:** Uygulama işleri hâlâ blokeli; kimlik/MFA/tenant/PDP altyapısı bu görevde üretilmedi.
5. **Auth demo → production:** main'in localStorage/PBKDF2 demo auth'u ile gerçek OIDC/MFA/tenant arabuluculuğu arasındaki geçiş ne zaman/with hangi onay? Bu rapor yalnız demo/production ayrımını belgeler.
6. **Test altyapısı parity:** main'de a11y/responsive/tek-dosya script'leri yok; entegrasyon branch'inde var. Ters yön seçilirse ekleme kararı gerekir.
7. **Deployment:** yetki yok; ayrı onay/plan.

---

## 7. Kabul kriterleri kontrolü

| Kriter | Durum | Kanıt |
|---|---|---|
| Dört main commit'in tamamı incelendi | ✅ | `c94060b`, `e204cc4`, `1d2be12`, `9277087`; file counts 20/2/14/5 |
| SaaS karşılıkları ve dosya sayıları Git verisiyle doğrulandı | ✅ | 181 dosya/+27.946/−531; 146 commit; 203 union |
| Dosya bazlı matris | ✅ | 203 satır CSV; 22 KEEP_MAIN / 169 KEEP_SAAS / 12 MERGE_MANUALLY |
| 10 content conflict + 2 auto identified | ✅ | `merge-tree` ve `merge-file` kanıtı; package/vite auto |
| Auth demo/localStorage olarak belgelendi | ✅ | `AuthStore.tsx` localStorage/PBKDF2; SaaS docs GÜV-01…04 |
| MAI-01 PDP tek otorite / tenant sınırı korunuyor | ✅ | `pdp-connector.ts`, `business-center-api`, trusted-server docs; entegrasyonda sunucu/PDP bırakılacak |
| D-01/D-01.1 değişmedi | ✅ | Bu rapor yalnız yeni dosya ekler; 38 D-01 dosyası SaaS'ta mevcut, değiştirilmedi |
| P0-H/P1–P5 kapıları korundu | ✅ | P0-H `READY_FOR_HERMES`; P1–P5 blokeli; kapatılmadı |
| Merge/deploy yok | ✅ | Yalnız `recon/...` dalında rapor/CSV; `main`/SaaS'a commit/push yok |
| Güvenli/test edilebilir/geri dönüşümlü tek plan | ✅ | Bölüm 5; branch, adım, test, rollback |

---

## 8. Kanıt dosyaları

- `docs/architecture/business-center-main-saas-file-matrix.csv` — 203 dosyalık tam matris.
- `docs/architecture/business-center-main-saas-conflict-resolution-proposals.md` — 10 content conflict için çözüm/gerekçe/risk (RECON-02).
- `docs/tasks/business-center-main-saas-branch-reconciliation-task.md` — görev tanımı (SaaS'ta).
- `docs/architecture/mai01-trusted-server-and-data-architecture.md` — PDP/tenant/demo sınırları.
- `src/lib/pdp-connector.ts`, `business-center-api/src/index.ts` — fail-closed/PDP guard kanıtı.
- `main:src/store/AuthStore.tsx` — localStorage/PBKDF2 demo auth kanıtı.

**Sonraki adım:** RECON-02 çatışma önerileri incelemeye sunuldu; birleştirme yönü/sahiplik/onay bekliyor. Uygulama PR'sinde `integrate/main-ui-into-saas` dalında planlı birleştirme/test/PR yürütülür. Bu kapsamda merge/deploy yapılmadı.