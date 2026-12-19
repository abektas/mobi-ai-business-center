# MAI-01 Güvenlik Düzeltme Planı

**Durum:** Öneri — henüz hiçbir madde uygulanmadı
**Tarih:** 2026-12-19
**Kaynak:** `docs/tasks/mai01-guvenlik-yetkilendirme-denetim-raporu.md` (GÜV-01…GÜV-08)
**Kural:** Her madde ayrı bir `docs/tasks/` görevi olarak açılır; sıralama bağımlılığa göredir. Uygulama görevleri ancak yönetici o görev dosyasını onaylayınca başlar.

## Uygulama sırası (bağımlılık zinciri)

### D-01 — Güvenilir sunucu katmanı (önişlem, her şey buna bağlı)
- **Kapatır:** GÜV-07'nin "doğrulanamıyor" durumu; D-02/D-03/D-04'ün zemini.
- **İş:** Business Center'ın `src/lib/*.ts` sözleşmelerini gerçekten zorlayacak bir sunucu uygulama katmanı (Cloudflare Worker veya benzeri) + kalıcı depo (görev/onay/olay/audit/idempotency tabloları). Tenant/aktör bağlamı yalnızca oturumdan gelir.
- **Kabul:** Mevcut 73 birim testinin sözleşme testleri sunucu entegrasyon testlerine taşınır; `audit-negative.ts` senaryoları gerçek backend'e karşı çalışır.

### D-02 — Gerçek kimlik doğrulama ve oturum (GÜV-02) · Kritik
- **İş:** OIDC + HttpOnly oturum çerezi; `localStorage 'mobi-auth'` bayrağı kaldırılır; Login gerçek doğrulamaya bağlanır; süre aşımı, sona erdirme, rotate. Tenant seçimi oturum yetkisinden türetilir (açılır liste yetkili işletmelerle sınırlı).
- **Negatif test:** şifresiz/çerezsiz istek 401; B oturumuyla A kaynağı 403/404; süre aşımı sonrası 401.

### D-03 — PDP yanıt bütünlüğü ve çağrı kimliği (GÜV-01) · Kritik
- **İş:** PDP yanıtı imzalanır (JWS/HMAC; bağlam: request_id+decision+tenant+agent+action+resource+timestamp+nonce). Connector imzasız/yanlış bağlamlı yanıtı reddeder (fail-closed). İstemci→PDP çağrısı D-02 oturum token'ıyla gider; `X-Tenant-Id` header'ı otorite olmaktan çıkar.
- **Negatif test:** sahte ALLOW yanıtı reddedilir (bugün kabul ediliyor — test 2); imzasız yanıt → DENY.

### D-04 — Onay mekanizması sertleştirme (GÜV-03) · Yüksek
- **İş:** Oy kimliği oturumdan; iki-kişi kuralı moddan bağımsız varsayılan; onay = PDP `approval_reference` + aktör + tenant + işlem + kapsam + süre + tek kullanım (nonce). `simulationMode` onay zafiyetine yol açamaz.
- **Negatif test:** iki uydurma kimlikle onay geçmez; süresi geçmiş/replay onay reddedilir; aynı anda iki onay yarışı tek referansta birleşir.

### D-05 — Danışman durdurması PDP tarafına taşınır (GÜV-04) · Yüksek
- **İş:** Durdurma durumu PDP'de tutulur; her karar isteğinde R09/R10 değerlendirilir; kaldırma en az iki doğrulanmış rol (+ bekleme/korroboration politikası) ve yalnız denetlenebilir akışla. UI/`DemoStore.advisorStop` tek gösterge olur, otorite değil.
- **Negatif test:** manager tek başına kaldıramaz; durdurma açıkken create/cancel/harcama DENY; durdurma durumu istemciden sıfırlanamaz.

### D-06 — Olay imzası, tazelik, kalıcı idempotency (GÜV-05) · Orta
- **İş:** Kriptografik imza doğrulaması (payload+anahtar+algoritma+bağlam), ±tazelik penceresi, idempotency anahtarları kalıcı deponda.
- **Negatif test:** "x" imzası reddedilir; 2020 damgası reddedilir; süreç Restart sonrası aynı event_id tekrar işlenmez.

### D-07 — Kalıcı, bozulmaya dayanıklı denetim izi (GÜV-06) · Orta
- **İş:** Append-only sunucu logu (hash-chain), tenant + PDP audit_reference alanları; reddedilen denemeler ve EventApi reddi de kaydedilir; silme/yazma yetkisi ayrı.

### D-08 — Canlı bağlantı göreve açılışı (GÜV-08) · Yönetici onayı zorunlu
- **İş:** Gerçek cloudflared tüneli + Access + MAI-01 PDP uç noktası kurulumu; simülasyon bayrağının kapalı olduğu staging doğrulaması. Yalnız yönetici onayı ve gerçek kimlik bilgileriyle; FINAL.md §6 bilgileri ön koşul.

## Bağımlılık grafiği
```
D-01 ──┬─► D-02 ──┬─► D-03
       │          ├─► D-04 ──► D-05
       └──────────┴─► D-06 ──► D-07
                                D-08 (yönetici onayı, en son)
```

## Kabul kapısı (üretime çıkış)
D-01…D-07 kapalı + `audit-negative.ts` negatif testleri gerçek backend'e karşı GEÇER (sahte ALLOW reddi, tenant B→A erişimi yok, uydurma kimlikle onay yok, tek rolle durdurma kaldırmama, bozuk imza/taze olmayan olay reddi) + D-08 canlı doğrulaması → ancak o zaman GÜV-01..GÜV-04 "kapandı" sayılır.
