# MAI-01 Güvenlik ve Yetkilendirme Denetim Raporu

**Durum:** Tamamlandı
**Tarih:** 2026-12-19
**Denetlenen dal:** `feature/mai01-security-authorization-audit` @ `a97b10e` üstü
**Denetçi:** Hermes Agent (mobi-isci)
**Görev dosyası:** `docs/tasks/mai01-guvenlik-yetkilendirme-denetimi.md`
**Yöntem:** Salt okunur kod incelemesi + negatif/pozitif çalıştırmalı testler (`node --experimental-strip-types`), grep taramaları, npm audit. Uygulama kodunda değişiklik yapılmadı.

---

## 1. Yönetici özeti

Business Center şu an **istemci taraflı bir demo prototiptir**: React SPA içinde çalışan `PDPConnector`, `TaskApi`, `EventApi`, `HealthApi` sınıfları vardır ancak **güvenilir sunucu katmanı yoktur**. Tüm "yetkilendirme" kodu, saldırı altındaki tarafın (tarayıcının) tamamen kontrol ettiği bir süreçte çalışır. MAI-01 PDP ve Cloudflare bağlantısı **simülasyondur**; gerçek uç nokta yoktur.

Sonuç: **Üretime çıkış BLOKE.** Güvenlik sınırlarının gerçekten zorlanabilmesi için sunucu tarafı bir uygulamanın (API/workload) var olması zorunludur; mevcut kod bu uygulamaya sözleşme tanımlar, kendisi uygulama değildir.

İyi haber: sözleşme tasarımı (fail-closed, DENY önceliği, yol allowlist'i, payload filtreleme, idempotency) doğru yöndedir ve çalıştırılarak doğrulanmıştır.

## 2. Mimari ve güven sınırları (kod üzerinden çıkarılan)

```
Tarayıcı (tam saldırgan kontrolü)
 ├─ App.tsx ............ oturum = localStorage['mobi-auth']=='1'  (satır 89,117)
 ├─ Login.tsx .......... şifre doğrulaması YOK, yalnız boş değil (satır 21-25)
 ├─ DemoStore.tsx ...... approvals + advisorStop = React state (satır 20-31,53)
 └─ src/lib/*.ts ....... PDPConnector / TaskApi / EventApi / HealthApi
      │  fetch(baseUrl + '/v1/policy/decide', headers:{X-Tenant-Id, X-Agent-Id})
      ▼
 (YOK) Güvenilir sunucu / gerçek MAI-01 PDP / Cloudflare Tunnel
      — PDPConnector erişilemeyince fail-closed DENY döner (kanıtlandı, test 1)
      — cloudflare-tunnel.ts:128 gerçek modda bilinçli olarak hata fırlatır
```

Güven sınırı çizgisi: `src/lib/*.ts` içindeki her kontrol **tarayıcı tarafındadır**. TaskApi/EventApi store'ları instance-başına bellek içi `Map`'tir (task-api.ts:106, event-api.ts:170); kalıcı ya da sunucu taraflı depo yoktur.

## 3. Denetim matrisi (alan → durum)

| Alan | Durum | Özet kanıt |
|---|---|---|
| A. Kimlik doğrulama ve oturum | **Başarısız** | Şifre doğrulanmıyor (Login.tsx:21); oturum = localStorage bayrağı (App.tsx:89); süre/rotate/CSRF/XSS-çıkış yok. Demo etiketli (Login.tsx:91) ama gerçek uygulaması yok. |
| B. Tenant izolasyonu | **Doğrulanamadı** | tenantId yalnız format kontrolü (pdp-connector.ts:75-77); X-Tenant-Id istemcide (test 4). İzolasyon filtreleri var (task-api.ts:201,212,232; event-api.ts:189,269,283) ama paylaşılan sunucu deposu yok — test edilecek çok kiracılı backend mevcut değil (test 3'te hata "başka tenant" değil "görev bulunamadı": store'lar ayrı). |
| C. Sunucu tarafı PDP enforcement | **Başarısız** | Enforcement noktası sunucuda değil, tarayıcıda. PDP yanıtı imzasız/sözde kanıtsız kabul ediliyor (test 2). Fail-closed DENY ve DENY→işlem yok çalışıyor (test 1, 10). |
| D. Kritik işlemler ve insan onayı | **Başarısız** | Onaylayan kimliği doğrulanmamış düz dize; iki uydurma userId ile iki-kişi kuralı aşıldı (test 5). simulationMode=false'ta tek oy yeterli (test 6). Danışman durdurması istemci state'i; 'operator' VEYA 'manager' tek başına kaldırabiliyor (DemoStore.tsx:90-111) ve denetim kaydı bunu itiraf ediyor: "Gerçek yetki kontrolü yapılmadı." |
| E. API, olay ve imza güvenliği | **Kısmen doğrulandı / imza Başarısız** | ✓ Yol allowlist'i (cloudflare-tunnel.ts:53-66), ✓ payload allowlist (event-api.ts:81-97), ✓ idempotency süreç içi (test 8), ✓ hata mesajları sır/tenant sızdırmıyor. ✗ İmza yalnız "boş olmayan dize" (event-api.ts:104-106; test 7: "x" imzası kabul), ✗ occurred_at tazelik penceresi yok (2020 kabul edildi), ✗ kalıcı replay koruması yok (test 9), ✗ PDP isteğinde istemci kimlik doğrulaması yok. |
| F. Cloudflare ve bağlantı sınırı | **Doğrulandı (simülasyon olarak)** | Gerçek bağlantı yok ve dürüstçe öyle raporlanıyor: cloudflare-tunnel.ts:128; mai01-konnektor.ts:41-44,69 (`online:false, source:'simülasyon'`). "Access ≠ MAI-01 onayı" ilkesi koda yazılı (cloudflare-tunnel.ts:10-12). accessTokenPresent yalnız var/yok (satır 179-182, "şifre doğrulanmaz" notu dürüst). |
| G. Gizli bilgiler, girdi, tedarik zinciri | **Doğrulandı** | Kaynak + git geçmişi + dist + env secret taraması temiz; `.env` yok; `eval/new Function/innerHTML/dangerouslySetInnerHTML` yok; `npm audit --omit=dev`: 0 zafiyet. (Dev bağımlılıkları tarama kapsamı dışında.) |
| H. Denetim izi ve gözlemlenebilirlik | **Kısmen** | Kayıtlar var (DemoStore.auditLog, Task.auditLog, EventApi) ve DENY'ler kaydediliyor (task-api.ts:263-281). ✗ Hepsi bellek içi, `reset()`/`clearStore()` ile silinebilir (DemoStore.tsx:112), ✗ bozulmaya karşı dayanıksız (hash/imza yok), ✗ EventApi reddettiği olayları kaydetmiyor. |

## 4. Bulgular

### GÜV-01 — PDP kararları doğrulanamıyor: sahte ALLOW kabul ediliyor
- **Seviye:** Kritik · **Bloklayıcı**
- **Yer:** `src/lib/pdp-connector.ts:184-204` (isValidResponse yalnız şekil doğrular), `pdp-connector.ts:157-171` (Authorization/imzasız POST)
- **Etki:** `/v1/policy/decide` yanıtını ele geçiren/SAHTELENEN herhangi biri `decision:"ALLOW"` döndürerek her hassas işlemi geçirir. Kanıt: test 2 — sahte ALLOW `source:'pdp'` olarak kabul edildi. mTLS yalnız yorumda var, kodda yok.
- **Öneri:** PDP yanıtını imzalat (JWS/HMAC: decision+request_id+tenant+agent+action+resource+timestamp+nonce bağlamıyla) ve connector'da zorunlu doğrula; istemci→PDP isteğini erişim token'ıyla bağla. Doğrulama hatası → fail-closed.

### GÜV-02 — Kimlik doğrulama yok; tenant ve aktör kimliği kendini atar
- **Seviye:** Kritik · **Bloklayıcı**
- **Yer:** `Login.tsx:21-25` (boş olmayan her şifre geçer), `App.tsx:87-94,117-118` (oturum = `localStorage 'mobi-auth'='1'`), `pdp-connector.ts:75-84` (tenant/agent yalnız format), `task-api.ts:330-357` (approverUserId doğrulanmamış dize)
- **Etki:** Her visitor localStorage yazarak "giriş yapabilir", açılır listeden **herhangi bir işletmeyi seçebilir** ve X-Tenant-Id'yi taklit edebilir (test 4). Onay ekranlarındaki kimlikler sahtelenebilir → tüm izolasyon/onay iddiaları düşer.
- **Öneri:** Sunucu taraflı oturum (OIDC + HttpOnly cookie), tenant/aktör bağlamını oturumdan türet; istemci gövde/header kimliklerini ya reddet ya oturumla çapraz doğrula.

### GÜV-03 — Onay mekanizması iki yönden aşılabilir
- **Seviye:** Yüksek · **Bloklayıcı**
- **Yer:** `task-api.ts:355-384`
- **Etki:** (a) İki-kişi kuralı doğrulanmamış `approverUserId` dizelerine bakar; aynı saldırgan iki uydurma kimlikle onayı geçirir (test 5). (b) `simulationMode=false` (yani "gerçek" mod) tek oyla `approved` verir — kural **üretim yolunda simülasyondan zayıf** (test 6; FINAL.md §5.3 de bu riski not etmiş).
- **Öneri:** Oy veren kimliği oturumdan al; iki-kişi kuralını moddan bağımsız, varsayılan zorunlu yap; onayı aktör+tenant+işlem+kapsam+süre ile PDP onay referansına bağla, tek kullanım (nonce) zorunlu.

### GÜV-04 — Danışman durdurması istemci tarafı ve tek rolle kalkıyor (R09/R10)
- **Seviye:** Yüksek · **Bloklayıcı**
- **Yer:** `DemoStore.tsx:20-31,53,90-111`; `Approvals.tsx` (UI disable); `Security.tsx:86`
- **Etki:** `advisorStop` React state'idir; tarayıcıda sıfırlanabilir. `clearAdvisorStop` **operator ya da manager** tek başına kaldırıyor; denetim satırı "Gerçek yetki kontrolü yapılmadı" der. TaskApi iptal/oluşturma akışları durdurma durumunu PDP isteğine hiç taşımıyor — R09 zorlaması yalnız PDP'nin kendi kararına kalmış (test 10'da PDP R09 DERSE görev oluşmuyor: sözleşme doğru, zorlama yok).
- **Etki özeti:** Görevin "Yönetici tek başına kaldıramaz" şartı karşılanmıyor.
- **Öneri:** Durdurma durumu PDP'de tutulsun ve her karar isteğinde bağlam olarak değerlendirilsin; kaldırma en az iki doğrulanmış rol + bekleme süresi; UI yalnız yansıma olsun.

### GÜV-05 — Olay imzası ve tazelik doğrulaması sembolik
- **Seviye:** Orta · **Bloklayıcı değil** (gerçek PDP gelene kadar anlamlı değil, ama sözleşme şu haliyle yanıltıcı)
- **Yer:** `event-api.ts:104-106` (imza = boş olmayan dize), `event-api.ts:111-161` (occurred_at tazelik yok; retryQueue retry'da occurred_at/yeniden-imza politikası yok)
- **Kanıt:** test 7: `signature:"x"`, `occurred_at:2020` kabul; test 9: store sıfırlanınca aynı event_id yeniden kabul (kalıcı idempotency yok).
- **Öneri:** İmzayı payload+key+algoritma+tenant+zaman ile kriptografik doğrula; ±tazelik penceresi; idempotency anahtarlarını kalıcı depona yaz.

### GÜV-06 — Denetim izi kalıcı ve bozulmaya dayanıklı değil
- **Seviye:** Orta · **Bloklayıcı değil**
- **Yer:** `DemoStore.tsx:75-85,98-109,112`; `task-api.ts` auditLog; `event-api.ts` (reddedilen olaylar kaydedilmiyor)
- **Öneri:** Append-only sunucu log (hash-chain veya WORM), tenant alanı, PDP audit_reference bağı; reddedilen/engellenen denemeler de kaydedilsin.

### GÜV-07 — (Bilgi) Tenant izolasyon filtreleri mevcut ama doğrulanamıyor
- **Seviye:** Bilgi · **Bloklayıcı değil** (GÜV-02 çözülünceye kadar anlamsız)
- Filtreler doğru yazılmış (task-api.ts:201,212,232,340; event-api.ts:189,269,283; health-api tenant kontrolü) ve birim testleri geçiyor; ancak paylaşılan backend olmadığı için gerçek kiracılar-arası saldırı yüzeyi test edilemedi (test 3'ün hata metni "başka tenant" değil "görev bulunamadı"). Sunucu katmanı kurulunca aynı negatif testler oraya taşınmalı.

### GÜV-08 — (Bilgi) Cloudflare/MAI-01 canlı bağlantısı YOK — dürüstçe simülasyon
- **Seviye:** Bilgi · **Bloklayıcı** (üretim için zorunlu bileşen)
- Kanıt: `cloudflare-tunnel.ts:128` (gerçek modda throw), `mai01-konnektor.ts:69` (`online:false`), FINAL.md §1. Simülasyon başarılı entegrasyon gibi sunulmamış — görev maddesi F'nin "dürüst raporla" şartı karşılandı.

## 5. Test kanıtları

### 5.1 Negatif/pozitif güvenlik testleri (bu denetimde yazıldı, güncel ortamda çalıştırıldı)
Komut: `node --experimental-strip-types <audit-negative.ts>` — 10/10 beklendiği gibi:

```
PASS  1. PDP erişilemez → DENY (fail-closed) — decision=DENY source=fail-closed
PASS  2. Şekle uygun SAHTE ALLOW imzasız kabul ediliyor (BULGU GÜV-01)
PASS  3. Başka tenant TaskApi örneği A görevini okuyamaz/iptal edemez (store başına izolasyon; not GÜV-07)
PASS  4. Tenant kimliği oturuma bağlı değil: X-Tenant-Id=tenant-A taklit edilebilir (BULGU GÜV-02)
PASS  5. İki-kişi kuralı iki uydurma userId ile aşıldı → approved (BULGU GÜV-03a)
PASS  6. simulationMode=false tek oyla onaylar (BULGU GÜV-03b)
PASS  7. Olay imzası "x" + 2020 zaman damgası kabul (BULGU GÜV-05)
PASS  8. Aynı event_id süreç içi tekrar işlenmiyor (idempotency çalışıyor)
PASS  9. Store sıfırlanınca aynı olay yeniden kabul — kalıcı replay koruması yok (BULGU GÜV-05)
PASS 10. PDP DENY(R09) → görev oluşturulmaz — MAI-01 RED: R09_advisor_stop
```
Script: `docs/tasks/audit-negative.ts` (bu rapora eşlik eden kanıt dosyası).

### 5.2 Mevcut otomatik testler (bağlam; güvenlik iddiası kanıtlamaz)
- `npm test`: 7 suite / 73 test, 0 fail — sözleşme/fail-closed birim testleri gerçek.
- e2e 126/126, a11y 14 sayfa 0 fail, responsive 0 taşma (önceki teslim).

### 5.3 Taramalar
- Secret taraması (kod+dist+git geçmişi `git log --all -p`): temiz; `.env` yok.
- Tehlikeli girdi kalıpları (`eval`, `new Function`, `innerHTML`, `dangerouslySetInnerHTML`): yok.
- `npm audit --omit=dev`: 0 zafiyet (prod bağımlılıkları).

## 6. Üretime çıkış kararının cevapları

1. **Gerçek kimlik doğrulama/oturum güvenliği doğrulandı mı?** → **Hayır.** Yalnız demo etiketli sahte giriş var (GÜV-02).
2. **Tenant izolasyonu sunucu tarafında kanıtlandı mı?** → **Hayır.** Sunucu yok; kimlik kendini atar; filtreler kodda var ama zorlanamıyor (GÜV-02/GÜV-07).
3. **PDP tüm hassas işlemlerde zorunlu mu?** → **Kısmen.** Sözleşme zorunlu kılıyor ve fail-closed çalışıyor (test 1/10), ancak karar imzasız/doğrulanamaz ve zorlama tarayıcıda (GÜV-01).
4. **Danışman durdurması ve insan onayı aşılamaz mı?** → **Hayır, aşılabilir.** Test 5/6 ve GÜV-04.
5. **API/imza/olay güvenliği kanıtlandı mı?** → **Kısmen.** Allowlist'ler ve idempotency kanıtlandı; imza/tazelik/kalıcı replay koruması kanıtlanamadı (GÜV-05).
6. **Canlı MAI-01 ve Cloudflare bağlantısı mevcut ve doğrulanmış mı?** → **Hayır.** Yalnızca simülasyon; kod bunu dürüstçe belirtiyor (GÜV-08).
7. **Hangi koşullarda üretime çıkabilir?** → Sunucu tarafı uygulama + gerçek PDP kurulup GÜV-01..GÜV-04 kapatıldıktan ve negatif testler gerçek backend'e karşı yeniden çalıştırıldıktan sonra. **Bloklayıcılar: GÜV-01, GÜV-02, GÜV-03, GÜV-04 (+GÜV-08 canlı bağlantı).**

## 7. Onay sınırları
Bu denetimde: `main` değiştirilmedi, merge yok, üretim dağıtımı yok, gerçek Cloudflare/MAI-01 bağlantısı kurulmadı, uygulama kodunda düzeltme yapılmadı, gerçek kimlik/müşteri verisi kullanılmadı (yalnız sentetik tenant/actor).
