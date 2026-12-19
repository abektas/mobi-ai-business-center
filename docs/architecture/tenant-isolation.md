# Müşteri Başına İzolasyon Modeli — Mobi AI İşletme Merkezi

**Aşama:** 2 · **Durum:** `PROPOSAL` · **Tarih:** 2026-12-18 · **Kaynak:** Aşama 1 gap analizi (gap: `/home/selam/roller/mobi-ai-workers/MOBI_AI_HERMES_TECHNICAL_CAPABILITY_AUDIT.md` ve `HERMES_PROFIL_COKLU_MUSTERI_IZOLASYONU.md`)

## Yönetici özeti

Hermes profil sistemi **yapılandırma** ayrımı sağlar; **veri izolasyonu sağlamaz**. Profil ayrımı müşteri izolasyonu olarak kabul edilmez. MAI-01 gereği her müşteri kendi izole Hermes çalışma ortamına, veritabanına, token/kimlik bilgisine, MCP bağlantısına, skill ve araç iznine, şirket hafızasına ve dosya/kayıt alanına sahip olmalı. Öncelikli model: müşteri başına ayrı Docker/VPS veya eşdeğer güçlü izolasyon (yöntem C, ADR-001).

## 1. Mevcut durum — Hermes v0.23.1 (kanıtlı)

Aşama 1'de kod ve yapılandırma üzerinden doğrulanmış bulgular:

| Bulgular | Değer | Kanıt |
|---|---|---|
| Veritabanı | Tek ve paylaşılan `state.db` | `/home/selam/.hermes/state.db` (1.1 GB), tüm profil ve session kaydı tek yerde |
| Oturum ismi | Tüm sessionlar `profile_name='default'` | `state.db` `system_prompts`/`sessions` tablosu |
| MCP kimlik bilgisi | Tek ve paylaşılan dizin | `~/.hermes/mcp-tokens/` — tüm profillerce erişilebilir |
| Görev tahtası | Tek ve paylaşılan `kanban.db` | `~/.hermes/kanban.db` — tüm profiller aynı tahtayı görür |
| İşletim sistemi kullanıcısı | Tek | Tüm profiller `selam` (uid 1000) altında koşar |
| Container / VM | Yok (varsayılan) | Docker kurulu ama profil başına otomatik izolasyon yok |
| Profil sayısı | 13 (ayrı `config.yaml`, `.env`, `skills/`) | `/home/selam/.hermes/profiles/` — ama sadece yapılandırma ayrımı, veri ayrımı yok |
| Dosya sistemi izolasyonu | Yok | Tüm profiller aynı OS kullanıcısı tarafından okunabilir |

Sonuç: Hermes profilleri oturum/memory ayrımı sağlar, **güvenlik sınırı sağlamaz**. Profil ayrımı müşteri izolasyonu değildir.

## 2. Hedef model — müşteri başına ayrı dağıtım

Her müşteri şunlara sahip olur:

| Bileşen | Müşteri izolasyonu | Yer | Not |
|---|---|---|---|
| Hermes çalışma ortamı | Ayrı | Müşteri VPS / kendi sunucu / ayrı container | Aynı image, farklı konfigürasyon |
| Veritabanı | Ayrı | Müşteri ortamında | `state.db` / `kanban.db` eşdeğeri ayrı |
| Token ve kimlik bilgileri | Ayrı | Müşteri `mcp-tokens` eşdeğeri | Başka müşterinin tokenı erişilemez |
| MCP bağlantıları | Ayrı | Müşteri skill/MCP yapılandırması | Per-tenant kısıtlama |
| Skill ve araç izinleri | Ayrı | Müşteri skill dizini | İzin verilen araç listesi müşteriye özgü |
| Şirket hafızası | Ayrı | Müşteri RAG/belge deposu | Başka müşterinin belgesi erişilemez |
| Dosya ve kayıt alanı | Ayrı | Müşteri dosya sistemi alanına | OS kullanıcı ayrımı ile |

## 3. Seçenek karşılaştırması

| Seçenek | İzolasyon | Maliyet | Operasyon | Karar |
|---|---|---|---|---|
| Ortak uygulama + `tenant_id` kolonu | Zayıf — tek sorgu hatası tüm müşterileri açar | En düşük | Tek kurulum | ❌ Reddedildi |
| Ortak uygulama + Hermes profilleri | Zayıf — paylaşımlı `kanban.db`, `mcp-tokens`, tek OS kullanıcısı | Düşük | Orta | ❌ Reddedildi |
| Müşteri başına ayrı dağıtım (container / ayrı OS kullanıcısı) | **Güçlü** — ayrı kullanıcı, ayrı DB, ayrı token dizini | Yüksek (kurulum/müşteri) | Orta (otomasyonla) | ✅ Kabul |
| Müşteri başına ayrı fiziksel sunucu | En güçlü | Çok yüksek | Yüksek | Yalnızca talep üzerine |

## 4. Uygulama biçimi (önerilen)

Müşteri ortamı tek bir `docker-compose` yığını olarak paketlenir:

| Servis | Görev | Ağ erişimi |
|---|---|---|
| panel | Yönetim paneli + tenant-scoped API | Yalnızca 443 (müşteri ağı / VPN) |
| orchestrator | Görev, onay, iş akışı, hafıza | İç ağ |
| pdp | Politika karar noktası (MAI-01) | İç ağ |
| hermes | Hermes Agent, ayrı container, ayrı kullanıcı | İç ağ + konnektör |
| postgres | Tenant veritabanı | İç ağ, dışa kapalı |
| minio | Belge / nesne depolama | İç ağ |
| qdrant | Vektör deposu (RAG) | İç ağ |
| vault | Kimlik bilgisi kasası | İç ağ, mühürlü |

Container başına ayrı kullanıcı (`uid` ayrık), `no-new-privileges`, salt-okunur kök dosya sistemi, `cap_drop: ALL`, servis başına ağ policy.

## 5. Profil sisteminin rolü (güncellenmiş anlama)

Profil sistemi yalnızca **yapılandırma** ayrımı için kullanılır: `config.yaml`, `.env`, `skills/`, `plugins/`, `cron/`, `memories/` profil başına ayrı. Bu, müşteri izolasyonu **değildir** — veri izolasyonu OS/container seviyesinde sağlanmalı.

## 6. Açık karar

Müşteri başına ayrı dağıtım (seçenek C) kabul edilir. D (ayrı fiziksel sunucu) yalnızca müşteri talep ederse. A ve B (ortak uygulama + `tenant_id` / Hermes profilleri) MAI-01 izolasyon gereksinimini karşılamaz, reddedilir.

## 7. Bağımlılıklar

- ADR-001 (müşteri başına ayrı dağıtım) — onay bekliyor
- ADR-003 (DB-per-tenant + kova-per-tenant) — onay bekliyor
- `data-boundary.md` — veri sınırları ve telemetri (bu belge)
- `mai01-integration.md` — Hermes–Workers entegrasyon sözleşmesi

## 8. Bağımsız inceleme için notlar

- Herhangi bir ortak veritabanı veya paylaşılan token dizini kalamaz.
- Container otomasyonu (kurulum, güncelleme, sürüm dağıtımı) Aşama 5 kapsamıdır, bu belge kapsamı dışı.
- Kod değişikliği yok; bu belge yalnızca mimari tanımlar.