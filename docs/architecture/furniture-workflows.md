# Mobilya Sektörü — AI Çalışan Şablonları ve İş Akışları

**Aşama:** 2 · **Durum:** `PROPOSAL` · **Tarih:** 2026-12-15

> Bu paket **modüler sektör paketidir**, çekirdeğe gömülü kural değil (ADR-007 notu).
> Paket kapalıysa platform genel amaçlı çalışır; açıldığında mobilya şablonları görünür.
> Her şablon: görev · girdi · çıktı · araç · yetki · onay · performans ölçütü.

---

## 1. Çalışan şablonları (15)

| # | Kod | Ad | Girdi | Çıktı | Kritik onay |
|---|---|---|---|---|---|
| 1 | `satis` | Satış ve Müşteri Sorumlusu | Talep, müşteri kartı, fiyat listesi | Teklif taslağı, takip notu | Teklif gönderimi |
| 2 | `teknik_ofis` | Ürün ve Teknik Ofis Sorumlusu | Teknik çizim, ölçü, malzeme | Ürün ağacı, revizyon notu | Çizim yayınlama |
| 3 | `maliyet` | Maliyet ve Teklif Sorumlusu | BOM, işçilik, fire oranı | Birim maliyet, teklif fiyatı | Fiyat onayı |
| 4 | `satin_alma` | Satın Alma Sorumlusu | Stok seviyesi, tedarik süresi | Satın alma talebi | Sipariş oluşturma |
| 5 | `stok` | Stok ve Depo Sorumlusu | Malzeme hareketi, sayım | Stok durumu, eksik listesi | Sayım düzeltmesi |
| 6 | `uretim_planlama` | Üretim Planlama Sorumlusu | Sipariş, kapasite, termin | Üretim planı, makine yüklemesi | Plan değişikliği |
| 7 | `uretim_takip` | Üretim Takip Sorumlusu | İstasyon raporu, barkod | İlerleme, gecikme uyarısı | — |
| 8 | `kalite` | Kalite Sorumlusu | Ölçüm, fotoğraf, kusur tanımı | NCR, DÖF önerisi | DÖF kapatma |
| 9 | `bakim` | Makine ve Bakım Sorumlusu | Arıza bildirimi, bakım planı | İş emri, duruş kaydı | Parça siparişi |
| 10 | `sevkiyat` | Paketleme ve Sevkiyat Sorumlusu | Paket listesi, araç planı | Sevk irsaliyesi, konteyner planı | Sevk onayı |
| 11 | `finans` | Finans Sorumlusu | Fatura, vade, tahsilat | Nakit akışı, gecikme listesi | Ödeme talimatı |
| 12 | `ihracat` | İhracat Sorumlusu | Sipariş, gümrük verisi | Belge seti (fatura, çeki listesi, menşe) | Belge gönderimi |
| 13 | `pazarlama` | Pazarlama ve Dijital Kanal Sorumlusu | Ürün, hedef kitle | İçerik taslağı, kampanya planı | Yayınlama |
| 14 | `ik` | İnsan Kaynakları Sorumlusu | Kadro, devam, başvuru | İlan metni, değerlendirme notu | İşe alım kararı |
| 15 | `satis_sonrasi` | Müşteri Sonrası Hizmet Sorumlusu | Şikâyet, garanti kaydı | Çözüm önerisi, garanti kararı | Garanti kapsamı kararı |

**Ortak yetki sınırı:** hiçbir şablon varsayılan olarak `write` yetkisiyle gelmez.
Yayın öncesinde `owner`, her şablon için hangi kaynağa `write` verileceğini tek tek onaylar.

**Performans ölçütü (her şablon için ortak çatı):**

| Ölçüt | Kaynak |
|---|---|
| Tamamlanan görev / toplam | `task` |
| Ortalama işlem süresi | `task_event` |
| İnsan düzeltme oranı | `task_event` (geri dönen görev) |
| Onay bekleme süresi | `approval_request` |
| Görev başına maliyet | `model_usage` |

---

## 2. İş akışı 1 — Müşteri teklif talebi

```
[Müşteri talebi]
      │
      ▼
┌──────────────┐  talep, ürün kodu, ölçü, adet
│ satis        │──────────────────────────────┐
└──────┬───────┘                              │
       │ teklif isteği                        │ eksik bilgi
       ▼                                      ▼
┌──────────────┐  teknik uygunluk      ┌─────────────┐
│ teknik_ofis  │───────────────────    │ satis:      │
└──────┬───────┘                      │ müşteriden  │
       │ BOM + malzeme                │ bilgi iste  │
       ▼                              └─────────────┘
┌──────────────┐  birim maliyet
│ maliyet      │──────────────┐
└──────┬───────┘              │
       │ teklif fiyatı        │
       ▼                      ▼
┌────────────────────────────────────┐
│ GATE — Teklif onayı (insan)        │  limit üstü ise owner
│ risk: müşteri, tutar, marj         │
└──────────────┬─────────────────────┘
               │ onaylandı
               ▼
        [Teklif gönderilir]  ← satis, dış iletişim
               │
               ▼
        [Sonuç kaydı + hafıza (deneyim)]
```

**Adım sahipleri ve kabul kriterleri:**

| Adım | Sahip | Girdi doğrulaması | Çıktı kriteri |
|---|---|---|---|
| 1 Talep inceleme | `satis` | Ürün kodu katalogda var mı | Talep kaydı açıldı |
| 2 Teknik uygunluk | `teknik_ofis` | Ölçü/kumaş/kaplama geçerli mi | BOM üretildi, revizyon notu var |
| 3 Maliyet | `maliyet` | BOM tam mı, fire oranı tanımlı mı | Birim maliyet + marj hesaplandı |
| 4 Onay | insan (`approver`) | Marj eşiğin altında mı | Onay kaydı `approved`, kapsam yazılı |
| 5 Gönderim | `satis` | Onay geçerli ve tüketilmemiş | Teklif kimliği kaydedildi |
| 6 Kayıt | `satis` | — | Hafızaya `deneyim` girdisi |

**PDP kapıları:** adım 5'te **R14** (kritik onay), adım 3'te **R13** (fiyat listesi okuma kapsamı),
gönderim öncesi **R11** (araç çağrısı eylem/kaynak beyanı).

---

## 3. İş akışı 2 — Sipariş sonrası üretim ve sevkiyat

```
[Sipariş onaylı]
      │
      ▼
┌────────────────┐  BOM + termin
│ uretim_planlama│──────────────┐
└───────┬────────┘              │ kapasite yetersiz
        │ üretim emri           ▼
        │                 ┌──────────────┐
        │                 │ gate: termin │
        │                 │ revizyonu    │
        │                 └──────┬───────┘
        ▼                        │
┌────────────────┐               │
│ uretim_takip   │◄──────────────┘
└───────┬────────┘  istasyon ilerlemesi, barkod
        │
   ┌────┴─────┬───────────┬────────────┐
   ▼          ▼           ▼            ▼
┌──────┐  ┌──────┐   ┌──────┐    ┌──────────┐
│stok  │  │bakim │   │kalite│    │satin_alma│
│eksik │  │duruş │   │kusur │    │tedarik   │
└──┬───┘  └──┬───┘   └──┬───┘    └────┬─────┘
   │         │          │             │
   └─────────┴────┬─────┴─────────────┘
                  ▼
         ┌────────────────┐
         │ sevkiyat       │  paketleme, konteyner
         └───────┬────────┘
                 ▼
         [gate: sevk onayı] ──► [İrsaliye + izleme]
                 │
                 ▼
         [finans: fatura + vade]
```

**Mobilya'ya özgü kontrol noktaları:**

| Kontrol | Sahip | Kural |
|---|---|---|
| Panel kesim fire analizi | `uretim_planlama` | Fire oranı eşiği aşarsa uyarı (işlem değil) |
| Malzeme ikamesi | `teknik_ofis` | İkame önerisi mühendis onayı ister |
| Numune/prototip onayı | insan | Onaysız seri üretim başlamaz |
| Revizyon geçmişi | `teknik_ofis` | Aynı ürün kodunda eski revizyonla üretim engellenir |
| Atıl stok | `stok` | 90 gün hareketsiz malzeme raporu |

---

## 4. İş akışı 3 — Kalite kusuru ve düzeltici faaliyet

```
[Kusur tespiti — saha fotoğrafı / ölçüm]
      │
      ▼
┌──────────────┐  kusur tipi, adet, istasyon
│ kalite       │
└──────┬───────┘
       │ NCR açılır
       ▼
┌──────────────────────────────┐
│ kök neden önerisi            │   (RAG: geçmiş NCR'lar)
│ + DÖF taslağı                │
└──────────────┬───────────────┘
               │
               ▼
      [gate: DÖF kapatma — insan]
               │
      ┌────────┴────────┐
      ▼                 ▼
 [onaylandı]      [reddedildi]
      │                 │
      ▼                 ▼
 [hafıza: deneyim] [yeniden inceleme]
```

**Kural:** `kalite` işçisi üretim hattını **durdurma** yetkisine sahip değildir; yalnızca
Danışman (`advisor`) durabilir veya insan durdurur. Bu ayrım MAI-01'in uzman/danışman
ayrımının doğrudan sonucudur.

---

## 5. Proaktif uyarı örnekleri (işlem değil)

| Uyarı | Sahip | Tetik | Yetki |
|---|---|---|---|
| Termin riski | `uretim_planlama` | Planlanan bitiş > termin | Bildirim |
| Kritik stok | `stok` | Seviye < emniyet stoğu | Bildirim |
| Maliyet sapması | `maliyet` | Gerçekleşen > teklif marjı | Bildirim |
| Geciken tahsilat | `finans` | Vade + 15 gün | Bildirim |
| Makine duruşu | `bakim` | Duruş > eşik | Bildirim + iş emri **taslağı** |

Her satırda "bildirim" ile "işlem" ayrı yetkidir (görev metni §13). İş emri **taslağı**
üretmek işlem değildir; iş emrini açmak `write` yetkisi ve eşik üstünde onay ister.

---

## 6. Sektör paketinin çekirdekten ayrılması

| Katman | İçerik | Kim değiştirir |
|---|---|---|
| Çekirdek | Görev, onay, PDP, hafıza, denetim | Ürün ekibi |
| Sektör paketi | 15 şablon + 3 iş akışı + uyarı seti | Ürün ekibi, sürümlü |
| Müşteri özelleştirmesi | Şablon kopyası, kendi limitleri, kendi terminolojisi | Müşteri `admin` |

Kural: müşteri **çekirdek kuralı** değiştiremez; yalnızca kendi kopyasını ve limitlerini
değiştirir. Bu, gelecekte inşaat/metal/ticaret paketlerinin aynı çekirdeğe eklenmesini sağlar.
