# Aşama 2 Teslim Raporu — Hedef Mimari ve Entegrasyon Sözleşmesi

**Aşama:** 2 · **Durum:** `PROPOSAL` — kullanıcı onayı bekliyor · **Tarih:** 2026-12-18  
**Depolar:** `mobi-ai-business-center` (branch `feature/mobi-ai-advisor-stop-flow`), `mobi-ai-workers` (branch `review/mobi-ai-current-state-update`)  
**Kod değişimi:** Yok (yalınca mimari dokümanları) · **Main/production:** Dokunulmadı

## 1. Nihai mimari diyagramı

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                   KATMAN 0 — MOBI AI KONTROL DÜZLEMİ (merkezi)              │
│  Müşteri kayıtları · lisans · sürüm · sağlık · destek erişimi · faturalama  │
│  ⛔ Müşteri içeriği YOK · ⛔ müşteri kimlik bilgisi YOK                    │
└─────────────────────────────┬───────────────────────────────────────────────┘
                              │ mTLS + imzalı komut (yalnızca meta işlem)
                              │ müşteri onaylı, süreli destek erişimi (ADR-010)
        ┌─────────────────────┴─────────────────────┐
        ▼                                           ▼
┌───────────────────────────────┐       ┌───────────────────────────────┐
│ KATMAN 1 — MÜŞTERİ A ORTAMI   │       │ KATMAN 1 — MÜŞTERİ B ORTAMi   │
│ (ayrı VPS / container)        │       │ (ayrı VPS / container)        │
│                               │       │                               │
│  Yönetim Paneli (web)         │       │  Yönetim Paneli (web)         │
│  + API (tenant-scoped)        │       │  + API (tenant-scoped)        │
│           │                   │       │           │                   │
│  ┌─────────▼─────────┐        │       │  ┌─────────▼─────────┐        │
│  │ Orkestratör       │        │       │  │ Orkestratör       │        │
│  │ (görev, onay, akış)│        │       │  │                   │        │
│  └─────────┬─────────┘        │       │  └─────────┬─────────┘        │
│           │ her eylem         │       │           │                   │
│  ┌─────────▼─────────┐        │       │  ┌─────────▼─────────┐        │
│  │ PDP (MAI-01)      │        │       │  │ PDP (MAI-01)      │        │
│  │ fail-closed       │        │       │  │ fail-closed       │        │
│  └─────────┬─────────┘        │       │  └─────────┬─────────┘        │
│           │ ALLOW/DENY        │       │           │                   │
│  ┌─────────▼─────────┐        │       │  ┌─────────▼─────────┐        │
│  │ Hermes Konnektörü │        │       │  │ Hermes Konnektörü │        │
│  │ dar REST, mTLS    │        │       │  │ dar REST, mTLS    │        │
│  └─────────┬─────────┘        │       │  └─────────┬─────────┘        │
│           │                   │       │           │                   │
│  ┌─────────▼─────────┐        │       │  ┌─────────▼─────────┐        │
│  │ Hermes Agent      │        │       │  │ Hermes Agent      │        │
│  │ ayrı container,   │        │       │  │ ayrı container,   │        │
│  │ ayrı kullanıcı    │        │       │  │ ayrı kullanıcı    │        │
│  └─────────┬─────────┘        │       │  └─────────┬─────────┘        │
│           │                   │       │           │                   │
│  ┌─────────▼─────────┐        │       │  ┌─────────▼─────────┐        │
│  │ Veri: DB + nesne  │        │       │  │ Veri: DB + nesne  │        │
│  │ depolama + vektör │        │       │  │ depolama + vektör │        │
│  └───────────────────┘        │       │  └───────────────────┘        │
└───────────────────────────────┘       └───────────────────────────────┘

Güven sınırı 1: Panel ⇄ Orkestratör (oturum tokenı, rol)
Güven sınırı 2: Orkestratör ⇄ PDP (her eylemden önce karar)
Güven sınırı 3: PDP ⇄ Konnektör (ALLOW/DENY + rule_id)
Güven sınırı 4: Konnektör ⇄ Hermes (mTLS, 6 uç, komut imzası)
Güven sınırı 5: Hermes ⇄ dış dünya (araç izin listesi, egress allow-list, kasa)
```

## 2. Business Center, Workers ve Hermes görev sınırları

| Sorumluluk | Business Center | Workers (MAI-01) | Hermes |
|---|---|---|---|
| Müşteri yönetimi | ✅ | ❌ | ❌ |
| Dijital çalışanların görsel ve operasyonel yönetimi | ✅ | ❌ | ❌ |
| İş akışları ve görev izleme | ✅ | ❌ | yürütme (isteğe bağlı) |
| Onay merkezi | ✅ (görünüm) | kararlı kural | istek başlatır |
| Yönetici kontrol paneli | ✅ | ❌ | ❌ |
| Güvenlik ve denetim görünümü | ✅ (rapor) | denetim kaydı kaydı | ❌ |
| Performans ve maliyet raporları | ✅ (telemetri) | ❌ | kaynak (model_usage) |
| Ajan kimliği doğrulama | ❌ | ✅ | istek gönderir |
| Yetki ve politika denetimi | ❌ | ✅ (PDP) | sorgular |
| Riskli işlem kontrolü | ❌ | ✅ | durdurur |
| İnsan onayı gerekliliğinin belirlenmesi | ❌ | ✅ | bekletir / iletir |
| Harcama ve bütçe sınırları | ❌ | ✅ (R16) | ❌ |
| Fail-closed davranışı | ❌ | ✅ | rispett eder |
| Güvenlik ve denetim kayıtları | görünüm | yazar (sadece INSERT) | ❌ yazar |
| Şirket hafızası yönetimi | ❌ | ❌ | ✅ (müşteri ortamında) |
| Uzman ajan koordinasyonu | ❌ | ❌ | ✅ |
| İş akışlarının yürütülmesi | tanımlar | ❌ | yürütür |
| MAI-01 kontrollerine uyum | gösterir | uygulamalıdır | ister |

Kural: Business Center, müşterinin ajanlarının çalıştığı **merkezi yürütme ortamı değildir**.

## 3. Müşteri başına izolasyon modeli

Her müşteri kendi şunlara sahiptir: Hermes çalışma ortamı, veritabanı, token ve kimlik bilgileri, MCP bağlantıları, skill ve araç izinleri, şirket hafızası, dosya ve kayıt alanı.

Öncelikli model: müşteri başına ayrı Docker/VPS veya eşdeğer güçlü izolasyon (container başına ayrı kullanıcı, `no-new-privileges`, salt-okunur kök dosya sistemi, `cap_drop: ALL`).

**Kanıt (Aşama 1, doğrulanmış):** Hermes v0.23.1'de tek ve paylaşılan `state.db`, tek `mcp-tokens` dizini, tüm sessionlar `profile_name='default'`, tüm profiller tek OS kullanıcısı (`selam`) altında, 13 profil ancak sadece yapılandırma ayrımı, veri izolasyonu yok. Profil ayrımı müşteri izolasyonu kabul edilmez.

## 4. Hermes'in mevcut profil mimarisinin neden yeterli olmadığı

- `state.db` tek ve paylaşımlı; tüm müşteri verileri aynı veritabanında.
- `mcp-tokens` tek dizin; tüm profillerce erişilebilir.
- `kanban.db` tek dosya; tüm profiller aynı tahtayı görür.
- Tüm profiller aynı OS kullanıcısı (`selam`, uid 1000) altında çalışır; dosya sistemi izolasyonu yok.
- Container/VM ayrımı yok (Docker kurulu ama profil başına otomatik izolasyon yok).
- Per-tenant skill/MCP kısıtlama yok; per-tenant hafıza yok.
- Sistem promptu ve araç katmanı davranışsal/teknik sınır sağlar ancak işletim sistemi seviyesinde izolasyon yok.

Sonuç: Profil sistemi yalnızca yapılandırma ayrımı sağlar; veri, hafıza, MCP, dosya sistemi izolasyonu sağlamaz. Üretimde müşteri başına ayrı Hermes örneği gerekir.

## 5. Veri sınırları ve telemetri modeli

Müşterinin özel dosyaları, şirket hafızası, ticari sırları ve özel konuşmaları kendi altyapısında kalır. Business Center'a yalnızca izleme ve yönetim için gerekli asgari telemetri gönderilir.

Her telemetri alanı için tanımlanan özellikler: amaç, veri hassasiyeti, saklama süresi, erişim yetkisi, müşteri onayı gereksinimi (dokümanda `data-boundary.md` tablosu).

Sınıflar: `restricted` (müşteri altyapısında kalır, merkeze gitmez), `internal`, `telemetry` (asgari, merkeze gider), `control` (merkezi, müşteri içeriği yok).

Kontrol düzlemi (`control`) ve veri düzlemi (`tenant`) şemaları ayrı; aynı veritabanı sunucusunda bile durmaz.

Hukuki not: bu belge hukuki görüş değildir — KVKK gibi konularda **avukat görüşü gerekir**.

## 6. MAI-01 entegrasyon sözleşmesi

Hermes ile Workers arasındaki politika denetimi sözleşmesi. Denetim isteği asgari alanları:

- `request_id`, `tenant_id`, `agent_id`, `action`, `resource`, `requested_at`, `policy_version`
- Çıkış: `decision` (`allow | deny | human_approval | security_review`), `reason_code`, `approval_required`, `approval_reference`, `audit_reference`

Karar davranışları:
- `allow` → yürütülür, denetim kaydı
- `deny` → durdurulur, neden gösterilir
- `human_approval` → bekletilir, onay ekranına yönlendirilir, `approval_reference` zorunlu
- `security_review` → Danışman incelemesine gönderilir

Fail-closed: politika motoru yanıt vermeme, yetki doğrulama hatası, kimlik doğrulama hatası, onay kaydı doğrulama hatası, politika sürümü belirsizliği → işlem yürütülmez.

Bütünlük: `tenant_id` sunucu tarafında doğrulanır; `request_id` idempotency (tekrar oynatma koruması); manifest `checksum` (sha256) ile kurcalama koruması; `audit_reference` ile denetim kaydına bağlama.

## 7. Danışman durdurma yetkisinin teknik uygulanışı

MAI-01 kararları korunur:

- Danışman bağımsız güvenlik kontrolörüdür; yetkisiz veya riskli faaliyeti durdurabilir.
- Yönetici tek başına Danışman'ın durdurma kararını **kaldıramaz**.
- Durdurmanın kaldırılması yalnızca önceden yetkilendirilmiş insan (definied kapsamda) ile mümkün.
- Önceden tanımlanmış acil zarar önleme istisnaları dışında insan onayı olmadan riskli işlem yürütülemez.

Teknik uygulama (platform mimarisi §4.2):
1. Danışman `stop.apply` çağırır → PDP **R08** ihlalı kural, görev kimliği, kapsam kanıtı ister.
2. PDP **R09** kaynağın manifest'te tanımlı bir danışman olduğunu doğrular; kendi kendini inceleme reddedilir (K42).
3. Karar `ALLOW` ise `state.advisor_stop_active = true` yazılır; her sonraki eylem PDP'den geçtiği için otomatik `DENY` alır.
4. Kaldırma: `owner` rolündeki insan tanımlı kapsamda onay kaydı üretir; PDP insan onayını doğrular. Yönetici (agent) tek başına kaldıramaz.
5. Her iki işlem değiştirilemez denetim kaydına yazılır (`audit_log`).

Business Center'da bu durum kırmızı banner olarak gösterilir; Onay Merkezi'nde Onayla/Reddet devre dışı bırakılır ve uyarı görünür (zaten prototipte uygulandı, `SecurityPage` + `ApprovalsPage`).

## 8. Güvenlik tehditleri ve önlemler

Tam tablo: `security-threat-model.md`. En kritik beş:

| ID | Tehdit | Önem | Kontrol |
|---|---|---|---|
| T-01 | Müşteriler arası veri sızıntısı | Kritik | Ayrı dağıtım, ayrı DB, ayrı kova, ayrı token dizini |
| T-02 | Yönetici işçinin Danışman durdurmasını kaldırması | Kritik | PDP R09 + insan onayı zorunlu |
| T-03 | Onayın kapsam genişletilerek yeniden kullanımı | Kritik | R14, tek kullanımlık `approval_record` |
| T-04 | RAG/belge içeriğinden prompt injection | Yüksek | `untrusted_context` ayrımı, araç izin listesi |
| T-05 | Delegasyonla yetki genişletme | Yüksek | R12, delegasyon yalnızca daraltır |

PDP'nin doğrulayamadığı beş durum (durdukça güven sınırının dışında): danışman kimliği gerçekliği, insan kimliği, manifest-insan onayı, model içeriği doğruluğu, araç çağrısı kaynağı. Bunlar diğer katmanda (kimlik sağlayıcı, onay kaydı, ağ politikası) kontrol edilir.

## 9. Güncellenen ve oluşturulan dokümanlar

**Yeni:**
- `docs/architecture/tenant-isolation.md` — müşteri başına izolasyon modeli
- `docs/architecture/mai01-integration.md` — Hermes–Workers entegrasyon sözleşmesi
- `docs/architecture/data-boundary.md` — veri sınırları ve telemetri modeli

**Güncellenen:**
- `docs/architecture/platform-architecture.md` — Hermes sürümü v1.0.3 → v0.23.1; §2.2 Aşama 1 bulgularıyla yeniden yazıldı
- `docs/architecture/adr.md` — ADR-004 Hermes v1.0.3 → v0.23.1

**Değişiklik gerekmedi (zaten uyumlu):**
- `docs/architecture/data-model.md` — kontrol/veri düzlemi ayrımı zaten tanımlı
- `docs/architecture/security-threat-model.md` — ayrı dağıtım ve fail-closed zaten kapsıyor
- `docs/architecture/roadmap.md` — Aşama 3–7 zaten bu mimariye dayanıyor
- `docs/architecture/README.md` — dosya listesi zaten doğru

## 10. Açık mimari kararlar ve riskler

| Karar | Durum | Risk |
|---|---|---|
| Müşteri başına ayrı dağıtım (container/VPS) | Kabul | Kurulum maliyeti yüksek; otomasyon zorunlu (Aşama 5) |
| Kimlik: müşteri OIDC birincil, yerel hesap yedek | Kabul | IdP kurmayan müşteri için yedek akış şartı |
| PDP tek noktada (`mobi_platform`) | Kabul | PDP erişilemezse işlem durur (fail-closed, kabul edilebilir) |
| Konnektör + CLI/webhook (Hermes REST API yok) | Kabul | Konnektör bakımı gerekir; altı uç test edilmeli |
| Model yönlendirme: yerel varsayılan, sınıf tabanlı | Kabul | Donanımı yetersiz müşteride `restricted` sınıfı için donanım veya bulut onayı gerekir |
| Merkezi erişim: süreli destek erişimi (break-glass) | Kabul | 4 saat / kapsam sınırlı, müşteri onaylı, oturum kayıtlı |
| `owner` iki kişi kuralı | Açık soru | KOBİ'de uygulanabilirliği henüz belirsiz |
| Yerel model donanım eşiği | Açık soru | Küçük atölye için `restricted` sınıfı işleme |

Açık sorular, ürün politikası kararı gerektirir; teknik uygulama onay ayrıdır.

## 11. Aşama 3 için önerilen uygulama sırası

Öncelik sırası (roadmap.md § Önceliklendirme):

1. Kimlik + rol + oturum (kimlik yoksa yetki kuralı anlamlı değil)
2. PDP'yi execution path'e bağla (ürünün asıl değeri; motor hazır, bağlanmamış)
3. Görev yaşam döngüsü + onay motoru (operasyonun çekirdeği)
4. Denetim kaydı (sonradan eklenmesi imkânsız)
5. Danışman durdurma arayüzü (güvenlik freni görünür olmalı — prototikte zaten var, `SecurityPage` + `ApprovalsPage`)
6. Hafıza + bilgi bankası (işçilerin işe yaraması için gerekli)
7. Hermes konnektörü (gerçek iş yapma başlar)
8. Sektör paketi (satış hikâcesi; çekirdek olgunlaşmadan erken)

Her aşama önceki birinin kabul kriteridir; aşama atlanmaz. Süre tahmini verilmez (doğrulanamayan tahmin yazılmaz).

---

**Not:** Bu rapor bir teknik mimari teslimatıdır. Üretimde değişiklik yetkisi vermez; her dağıtım için kullanıcı onayı ayrıca alınır. Bağımsız Danışman incelemeye hazır.