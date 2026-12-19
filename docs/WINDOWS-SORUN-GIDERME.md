# Windows'ta Açma — Sorun Giderme

**Durum (2026-12-15 doğrulandı):** Site sunucu tarafında sorunsuz çalışıyor.
Üç URL de HTTP 200 dönüyor, HTML + JS + CSS üçü de yükleniyor.
Sorun Windows tarayıcı veya ağ tarafında.

---

## En sağlam yol: tek dosya (internet gerekmez)

`dist-tek-dosya/Mobi-AI-Demo.html`

1. Dosyayı Windows makineye kopyala (USB, e-posta, indirme).
2. **Çift tıkla.** Tarayıcıda açılır.
3. Hepsi bu — sunucu yok, internet yok, kurulum yok.

Dosyanın içinde CSS, JavaScript ve fontlar gömülüdür. Tek dosya, ~635 KB.
Chrome, Edge ve Firefox'ta çalışır (ES2015 hedefi — eski sürümler dâhil).

**Doğrulandı:** 32 kontrol, 0 başarısız — 10 sayfa, mobil taşma, 6 adımlı tur,
onayla, sıfırla, klavye odağı. Ağ tamamen kapatılıp tekrar denendi: çalışmaya devam etti.

Yeniden üretmek için:

```bash
npm run build:tekdosya
```

---

## Olası sebep 1 — `localhost` yanılgısı

`http://localhost:4173` **Windows'ta çalışmaz.** O adres Linux makinedeki geliştirme
sunucusudur; Windows'ta `localhost` Windows'un kendisidir.

Doğru adres:

```
https://feature-p0-customer-demo.mobi-ai-business-center.pages.dev
```

## Olası sebep 2 — Beyaz / boş sayfa

Sayfa açılıyor ama içerik yoksa, tarayıcı çok eski olabilir. Vite'ın varsayılan
çıktısı Chrome 87+ / Edge 88+ ister.

**Çözüm:** tek dosya sürümünü kullan (ES2015 hedefiyle derlendi) veya tarayıcıyı güncelle.
Kontrol: adres çubuğuna `edge://version` veya `chrome://version` yaz, sürüme bak.

## Olası sebep 3 — Site hiç açılmıyor (zaman aşımı / "bulunamadı")

Ağ veya DNS engeli. Sırayla dene:

1. **Telefon hotspot'una bağlan** — kurumsal ağ / antivirüs engelini eler.
2. **DNS değiştir:** Windows Ayarlar → Ağ → Bağdaştırıcı seçenekleri → IPv4 →
   DNS: `1.1.1.1` ve `8.8.8.8`.
3. **Doğrudan dağıtım adresi:** `https://427b5b1f.mobi-ai-business-center.pages.dev`
4. **Tek dosyayı kullan** — ağ hiç gerekmez.

Kontrol (Windows PowerShell):

```powershell
curl.exe -I https://feature-p0-customer-demo.mobi-ai-business-center.pages.dev
```

`HTTP/2 200` görüyorsan ağ sağlam, sorun tarayıcıda.

## Olası sebep 4 — URL yanlış yazılmış

Adreste **iki** ayrı yer var, karıştırmak kolay:

- Proje: `mobi-ai-business-center.pages.dev`
- Önizleme: `feature-p0-customer-demo.mobi-ai-business-center.pages.dev`

Kopyala-yapıştır kullan, elle yazma.

---

## Ziyaret öncesi 2 dakikalık hazırlık

1. `Mobi-AI-Demo.html` dosyasını masaüstüne kopyala (yedek olarak hazır dursun).
2. Önizleme adresini tarayıcıda aç, tam ekran yap.
3. Sağ üstteki **Demoyu sıfırla**'ya bas.
4. İnternet giderse: dosyaya çift tıkla, aynı yerden devam et.
5. Sunum sırası: `docs/SUNUM-AKISI.md`

---

## Neden iki sürüm var?

| Sürüm | Ne zaman | Nasıl |
|---|---|---|
| Önizleme URL'si | İnternet varsa, paylaşmak için | Tarayıcıda aç |
| Tek dosya | İnternet yoksa, ağ engelliyse, eski tarayıcı | Çift tıkla |

İkisi de aynı koddan üretilir; içerik birebir aynıdır.
