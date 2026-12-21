# İş Merkezi Kimlik Seçenekleri ve ADR Çözümlemesi

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION
**Tarih:** 2026-12-20 (rev. 2 — birleşik tutarlılık görevi, madde 3)
**Görev:** BC-SaaS-P0 Birleşik Tutarlılık Düzeltmesi — Madde 3 (P0-G)
**Repo:** `abektas/mobi-ai-business-center`
**Dal:** `feature/business-center-saas-product-plan`
**Uygulama izni:** YOK
**Karar statüsü:** `PROPOSED — HUMAN DECISION REQUIRED`

---

## 1. Amaç ve kapsam

İki kimlik alanı (müşteri çalışma alanı + Mobi AI personel konsolu) için üç mimari seçeneği karar verilebilir seviyeye getirir: akışlar, token semantiği, tehdit analizi, açık kararlar. Bu belge hiçbir ADR'yi ACCEPTED yapmaz; P1 kimlik uygulamasını başlatmaz.

Mevcut bağlayıcı karar (ADR-002): müşteri OIDC birincil, kontrollü yerel hesap yedek; Mobi AI şifre görmez. Bu belge bu kararı değiştirmez; onunla merkezi SaaS oturum ihtiyacı arasındaki ilişkiyi çözümler.

## 2. Sabit mimari girdiler

- G-1: Business Center çok kiracılı merkezi SaaS'tır; tüm müşteriler aynı uygulamaya kendi hesaplarıyla girer.
- G-2: Mobi AI personeli ile müşteri kullanıcıları aynı uygulamada ama ayrı kimlik/rol/oturum/API/veri alanında yaşar.
- G-3: Müşterinin kendi IdP'si (Azure AD, Google Workspace, Okta...) olabilir veya olmayabilir.
- G-4: Restricted müşteri verisi müşteri tarafında kalır; kimlik katmanı müşteri içeriği görmez.
- G-5: Danışman stop ve PDP kararları kimlik katmanından bağımsız çalışmalıdır (kimlik düşse de güvenlik durur).

## 3. Seçenekler

### Seçenek 1 — ADR-002 devam: müşteri OIDC birincil, merkezi oturum brokarı, yerel yedek

Müşteri IdP'si varsa: müşteri kullanıcıları kendi IdP'siyle OIDC authorization-code + PKCE ile giriş yapar. Business Center, IdP id_token/access_token'ını doğrular, kendi kısa ömürlü oturum çerezini (session broker) basar. IdP'si olmayan müşteriler için kontrollü yerel hesap (MFA zorunlu, davet tabanlı).

**Adım adım giriş akışı:**
1. Kullanıcı `bc.example.com/login?tenant=acme` → BC, tenant'ın kimlik yapılandırmasını çözer (OIDC vs local).
2. OIDC: BC, `state` + `nonce` üretir (ikisi de imzalı/şifreli, HttpOnly `state` cookie'sinde), IdP authorize URL'sine `client_id`, `redirect_uri`, `scope=openid profile email` ile yönlendirir.
3. Kullanıcı IdP'de kimliklenir (MFA IdP'nin sorumluluğunda).
4. IdP callback → BC `code` + `state` doğrular → token endpoint'e PKCE `code_verifier` ile exchange.
5. BC doğrular: imza (JWKS, `kid` rotasyonuna bağlı), `iss` beklenen IdP, `aud` = BC client_id, `nonce` eşleşmesi, `exp/iat/nbf` penceresi, `at_hash` (access token varsa).
6. **Account linking:** `sub` + `iss` → `identity_links` kaydında tenant üyeliğiyle eşleştirilir. Eşleşme yoksa: davet kaydı bekliyorsa bağlanır, değilse `PENDING_INVITE` → oturum açılmaz, tenant admin'e bildirim.
7. BC kendi `sid` oturumunu oluşturur: HttpOnly + Secure + SameSite=Lax cookie; `sid` sunucu tarafında `{user_id, tenant_id, role, auth_time, amr, idp_session_ref}` taşır.
8. Yetki her istekte BC tarafından tenant-scoped authorization ile kontrol edilir (token içinde rol taşınmaz).

**Mobi AI personeli:** ayrı realm/area (`staff.bc.example.com` veya ayrı audience), ayrı IdP (Mobi AI internal), ayrı cookie scope'u. Personel oturumu müşteri cookie alanını okuyamaz; API scope'ları ayrıdır (`staff:*` vs `tenant:*`).

**Oturum ömürleri (öneri, karar bekliyor):**

| Alan | Değer | Not |
|---|---|---|
| BC session cookie | idle 8 saat, absolute 24 saat | karar bekliyor |
| Access token (BC→kendi API) | 10 dk, RS256/EdDSA, `aud=bc-api` | |
| Refresh | rotation + reuse detection | |
| IdP oturum referansı | her 60 dk soft-check; IdP `sid` değiştiyse/iptal edildiyse → BC oturumu düşer | back-channel logout desteği olan IdP'lerde zorunlu |
| Staff oturum | idle 2 saat, absolute 8 saat; step-up 15 dk | karar bekliyor |

**Logout / revoke:**
- BC logout: BC oturumu silinir; IdP'ye `post_logout_redirect` (RP-initiated logout) yönlendirilir — IdP oturumu IdP politikasına kalmıştır (karar Q-2: single-logout zorunlu mu?).
- Global revoke / tenant'tan çıkarma: kullanıcı tenant üyeliği silindiğinde veya `identity_links` iptalinde BC ilgili tüm `sid` kayıtlarını anında düşürür; müşteri runtime/PDP oturumlarını etkilemez (kimlik ≠ müşteri runtime, G-5).
- Refresh token reuse tespitinde aile iptali (rotasyon zinciri komple geçersiz).

**Hesap kurtarma / break-glass / yerel yedek:**
- Yerel yedek hesap: yalnızca davet + e-posta doğrulama + TOTP/passkey MFA; SMS kurtarma varsayılan kapalı (karar Q-4).
- Kurtarma: tenant admin daveti yeniden tetikler; admin yoksa BC iç onay akışı (iki-personel kuralı) — süreç karar bekliyor.
- Break-glass: acil personel erişimi yalnızca önceden yetkilendirilmiş kişi listesi + zorunlu audit + süre sınırı + otomatik kapanma; Danışman stop'u atlayamaz (karar Q-5: liste sahibi?).
- OIDC IdP çökerse: yerel yedek hesap yalnızca önceden tanımlı acil senaryoda, tenant admin onayıyla devreye girer; tüm girişler `auth_mode=fallback` etiketiyle auditlenir (karar Q-6).

**Tehditler ve azaltımlar (Seçenek 1):**

| Tehdit | Azaltım |
|---|---|
| Token çalınması (XSS/MITM) | HttpOnly+Secure cookie, CSP, HSTS, PKCE, kısa access token |
| Open redirect / callback manipülasyonu | Tam `redirect_uri` exact-match kaydı, `state` doğrulama |
| `alg=none` / algoritma karıştırma | İzin verilen `alg` allowlist (RS256/ES256/EdDSA), `kid` zorunlu |
| JWKS cache poisoning / rotasyon | `kid` tabanlı cache, TTL, rotasyonda çift-anhtar penceresi |
| Replay | `nonce` + `state` + tek kullanımlık `code` |
| Sahte tenant linking | Linking yalnızca davet + e-posta kanıtı veya domain-verified `email` claim; admin onayı (karar Q-7) |
| Session fixation | Girişte yeni `sid`, eski oturum düşürülür |
| Tenant izolasyon ihlali | Her authz'da server-side tenant scoping; cookie'de tenant id imzalı, payload'dan bağımsız doğrulanır |
| Yetki yükseltme (client-side rol) | Rol yalnızca sunucu tarafında; token claim'leri yetki kaynağı değildir |

### Seçenek 2 — Merkezi SaaS kimlik sağlayıcısı / broker

Business Center kendi IdP'si olur (veya ticari bir IdP). Müşteri IdP'leri BC IdP'sine federate edilir (upstream OIDC/SAML). Tüm oturum, MFA, lifecycle merkezde.

Akış farkı: kullanıcı → BC IdP → (varsa) müşteri upstream IdP → BC IdP kendi token'larını basar → BC uygulaması yalnızca BC IdP token'ını doğrular. Yerel hesap doğal seçenek; kurtarma/break-glass merkezde standart. MFA merkezde tutarlı zorlanır.

**Ek riskler:** merkezde tek nokta kırılması (tüm müşteriler giriş yapamaz); kimlik PII'si merkeze taşınır (e-posta, ad, sub → G-4 gerilimi, hukuki onay gerekir — karar Q-10); müşteri "verim bana ait, IdP'm benim" diyebilir; ADR-002 değişikliği gerekir.

### Seçenek 3 — Hibrit federasyon

Bazı tenant'lar kendi IdP'siyle doğru token alır (Seçenek 1 gibi), bazıları merkez IdP kullanır (Seçenek 2 gibi); routing tenant konfigürasyonuyla.

**Ek riskler:** iki doğrulama yolu, iki hata yüzeyi; "hangi tenant hangi yolda" sorusu her güvenlik kararında bağlam gerektirir; operasyonel karmaşıklık en yüksek; drift riski (iki yol farklı güvenlik seviyesinde kalabilir).

## 4. Karşılaştırma matrisi

| Kriter (ağırlık) | Seçenek 1 | Seçenek 2 | Seçenek 3 |
|---|---|---|---|
| Güvenlik — veri minimizasyonu (yüksek) | +++ (PII müşteri IdP'sinde kalır) | + (PII merkeze akar) | ++ (kısmi) |
| Güvenlik — saldırı yüzeyi (yüksek) | ++ (doğrulama + brokar) | + (IdP kendisi hedef) | + (iki yüzey) |
| ADR-002 uyumu (yüksek) | +++ (değişiklik yok) | − (ADR değişikliği şart) | − (kısmi değişiklik) |
| MFA tutarlılığı (orta) | + (IdP politikasına bağımlı) | +++ (merkez zorlar) | ++ |
| Operasyon — kesinti kapsamı (yüksek) | ++ (tenant bazlı; BC oturum brokarı yine SPOF) | − (tüm müşteriler) | − |
| Operasyon — karmaşıklık (orta) | ++ | ++ | − |
| Uyumluluk / veri yerelliği (yüksek) | +++ | + (veri aktarımı hukuki inceleme) | ++ |
| Geçiş maliyeti (orta) | +++ | − | + |
| Müşteri "kendi IdP'm" talebi (yüksek) | +++ | ++ (federasyonla) | +++ |

**Öneri (yalnızca PROPOSED):** Seçenek 1 — ADR-002'yi korur, en düşük geçiş maliyeti, en iyi veri minimizasyonu. Zayıf noktaları BC oturum brokarının tek kırılması ve IdP politikalarına bağımlı MFA; azaltımlar §3'te, kararlar §7'de.

## 5. Diğer seçeneklerin akış özetleri

**Seçenek 2 akışı:** login → BC IdP (merkez) → tenant'ın upstream IdP'sine yönlendirme (veya local hesap) → BC IdP kendi `sub`'unu üretir, token basar → BC app doğrular. Account linking merkezde tek yerde; lifecycle merkezde.

**Seçenek 3 akışı:** login → tenant routing tablosu → Yol A (Seçenek 1 gibi doğru OIDC + brokar) veya Yol B (Seçenek 2 gibi merkez IdP). Her API çağrısında `auth_path` bağlamı yetki kararına girer.

## 6. Tehdit / kötüye kullanım senaryoları (ortak)

| # | Senaryo | Etkilenen | Azaltım |
|---|---|---|---|
| T-1 | IdP kesintisinde müşteri kitlenir | S1, S3 | Yerel yedek hesap + fallback politikası (Q-6); kesinti SLA'ı müşteriyle paylaşılır |
| T-2 | Anahtar rotasyonu anında token doğrulama kırılması | S1, S3 | Çift-anhtar penceresi, `kid`-bilinçli cache, 24 saat overlap |
| T-3 | Başarısız giriş bombardımanı | S1, S2, S3 | IP + hesap + tenant bazlı rate limit, lockout, anomali alarmı; kilitleme tenant'ı rehin almamalı (admin ayrı yol) |
| T-4 | Çalınan BC oturum çereziyle tenant değiştirme | S1, S3 | Tenant switching her geçişte step-up; `sid` tenant-scoped; geçişler audit |
| T-5 | Personel hesabıyla müşteri verisi gezme | S1, S2, S3 | Staff token `aud`/scope ayrı; müşteri veri uçları staff scope'u reddeder; PDP müşteri tarafında ayrıca değerlendirir |
| T-6 | Destek erişiminin kalıcılaşması | S1, S2, S3 | Süreli, tenant-onaylı, tek kullanımlık destek grant'i (P4.3 politikası onay bekliyor); süre dolunca otomatik iptal |
| T-7 | Yetkili kişi ayrılınca hayalet üyelik | S1, S2, S3 | SCIM / günlük reconcile (IdP varsa); yerel hesap için periyodik erişim gözden geçirme zorunlu |
| T-8 | Merkezi IdP veri ihlali | S2, S3 | S1'de yok (PII merkezde değil); S2'de hukuki onaylı minimizasyon + şifreleme + breach prosedürü |
| T-9 | Oturum çereziyle Danışman stop baypası iddiası | tümü | Kimlik katmanı PDP/Danışman zincirinden bağımsız; BC çerezi müşteri runtime yetkisi vermez (G-5) |

**Audit olayları (tüm seçenekler):** `login_success/failure` (ip, ua, tenant, auth_path, amr), `mfa_challenge/failure`, `logout`, `token_revoke`, `session_revoke_tenant`, `invite_accept`, `link_created/broken`, `break_glass_used`, `fallback_mode_entered`, `rate_limited`, `anomaly_flagged`. Başarısız giriş eşikleri ve anomali yönetimi §3 tablosundaki sürelerle birlikte güvenlik incelemesinde kararlaştırılır.

## 7. Açık kararlar (insan kararı bekleyen sorular)

Her madde için: mevcut durum, güvenlik etkisi, uygulanabilir seçenekler, önerilen seçenek, insan kararı gerekip gerekmediği. Karar verilmediği sürece OPEN / PENDING_HUMAN_DECISION olarak kalır.

| # | Soru | Mevcut durum | Güvenlik etkisi | Uygulanabilir seçenekler | Önerilen seçenek | İnsan kararı gerekli | Karar sahibi |
|---|---|---|---|---|---|---|---|
| Q-1 | Seçenek 1/2/3'ten hangisi? | ADR-002 (müşteri OIDC birincil) zorunlu; merkezi oturum brokarı seçeneği açık | Yüksek — kimlik mimarisi tüm güvenlik kararlarını etkiler | Seçenek 1 (ADR-002 devam), Seçenek 2 (merkezi IdP), Seçenek 3 (hibrit) | Seçenek 1 (yalnızca PROPOSED) | Evet | Yetkili ürün sahibi |
| Q-2 | IdP oturumu düşerse BC oturumu da düşsün mü (single-logout)? | Belirsiz; RP-initiated logout varsayılan | Orta — oturum süresi determines saldırı yüzeyini | Evet (single-logout), Hayır (RP-initiated yeterli) | Hayır (daha basit, IdP'ye bağımlılık azaltır) | Evet | Ürün sahibi + güvenlik |
| Q-3 | BC session idle/absolute süreleri | idle 8 saat / absolute 24 saat (öneri) | Orta — uzun oturum = çalınan çerezin geçerlilik süresi | idle 2-8 saat / absolute 8-24 saat | idle 4 saat / absolute 12 saat | Evet | Ürün sahibi |
| Q-4 | Yerel yedek hesapta SMS kurtarma açık olacak mı? | SMS varsayılan kapalı | Yüksek — SMS SIM swap'a karşı zayıf | Evet, Hayır | Hayır (TOTP/passkey tercih) | Evet | Güvenlik inceleyicisi + ürün |
| Q-5 | Break-glass listesi sahibi ve onay mekanizması | Belirlenmemiş | Yüksek — break-glass en riskli erişim yolu | İki kişili onay, tek kişili onay, otomatik | İki kişili onay + zorunlu audit | Evet | Ürün sahibi |
| Q-6 | IdP fallback politikası: kim, koşul, süre | Belirlenmemiş | Yüksek — fallback, kimlik doğrulamayı atlatabilir | Belirtilen personel, tenant admin, otomatik | Belirtilen personel + tenant admin onayı | Evet | Güvenlik inceleyicisi |
| Q-7 | E-posta claim'i otomatik linking için güvenilir mi (domain-verified)? | Belirlenmemiş | Orta — sahte e-posta ile hesap bağlanabilir | Evet (domain-verified ile), Hayır (davet zorunlu) | Hayır (davet + domain-verified gerekli) | Evet | Güvenlik inceleyicisi |
| Q-8 | Müşteri IdP yoksa MFA yöntemi seti | Belirlenmemiş | Yüksek — MFA yöntemi saldırı yüzeyini belirler | TOTP, passkey, SMS, e-posta kodu | TOTP + passkey | Evet | Güvenlik inceleyicisi |
| Q-9 | Personel tarafında passkey zorunluluğu | Belirlenmemiş | Yüksek — personel erişimi yüksek risklidir | Evet, Hayır | Evet (personel için zorunlu) | Evet | Güvenlik inceleyicisi |
| Q-10 | Seçenek 2/3 seçilirse merkezi PII hukuki değerlendirmesi kimin sorumluluğunda? | Belirlenmemiş | Yüksek — merkezi PII, veri aktarım hukukunu tetikler | Hukuk departmanı, ürün sahibi, dış danışman | Hukuk departmanı | Evet | Hukuk + ürün |

Kararlar alınmadan ADR statüsü değişmez; P1.1 `PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL` kalır.

## 8. Kimlik / oturum karar matrisi

| Karar alanı | Seçenek 1 (ADR-002 devam) | Seçenek 2 (merkezi IdP) | Seçenek 3 (hibrit) | Karar durumu |
|---|---|---|---|---|
| Merkezi SaaS oturumu | BC kendi oturum brokarı (sid çerezi) | BC IdP yönetir oturumu | BC broker veya BC IdP tenant'a göre | OPEN |
| Müşteri OIDC | Birincil kimlik kaynağı | Upstream federasyon (BC IdP üzerinden) | Tenant'a göre seçilir | OPEN |
| Fallback (IdP çöküş) | Yerel yedek hesap + davet | BC IdP yerel hesap | Yol A'da yerel yedek, Yol B'da BC IdP | OPEN |
| Issuer / audience | Müşteri IdP Issuer | BC IdP Issuer | İkisi de (tenant'a göre) | OPEN |
| Tenant / session binding | `sid` = {user_id, tenant_id, ...} | `sid` = BC IdP sub + tenant | `auth_path` bağlamı ile | OPEN |
| Hesap bağlama (account linking) | `sub` + `iss` → identity_links | BC IdP iç linking | Yol A'da sub+iss, Yol B'da BC IdP | OPEN |
| MFA | IdP sorumluluğu (Seçenek 1) | Merkezi IdP zorlar | Yol/tenant'a göre | OPEN |
| Recovery / break-glass | Yerel yedek + iki kişili onay | Merkezi IdP kurtarma | Yol'a göre farklı | OPEN |
| Personel / müşteri ayrımı | Ayrı realm + ayrı cookie scope | Ayrı IdP/realm | Ayrı realm, ortak routing | OPEN |
| ADR-002 uyumu | Değişiklik yok | ADR revizyonu gerekir | Kısmi değişiklik | OPEN |

Karar durumu tüm alanlar için `OPEN / PENDING_HUMAN_DECISION` şeklinde kalır; hiçbiri `ACCEPTED` değildir.


## 8. Önceki sürümle fark

Rev. 1 yalnızca yüksek seviye karşılaştırma tablosu ve `PROPOSED` etiketi içeriyordu. Rev. 2 eklenenler: adım adım auth akışı, token/oturum semantiği, JWKS/rotasyon, MFA/step-up, logout/revoke/kurtarma/break-glass, tehdit matrisi (T-1…T-9), ağırlıklı karşılaştırma ve soru listesi (Q-1…Q-10). İçerik korunarak derinleştirildi; hiçbir karar `ACCEPTED` yapılmadı.

## 9. Değişmez sınırlar ve yasaklar

Değişmez sınırlar (MAI-01 PDP tek otorite; Danışman stop; tenant izolasyonu; restricted veri müşteri tarafında; asgari metadata egress; BC terminal değil; müşteri yapılandırma değiştiremez; P1–P5 kapalı) ve kesin yasaklar (kod/D-01/PR/merge yok; ADR ACCEPTED yok; self-review kapama yok) görev dosyası §6–§7'deki haliyle geçerlidir.
