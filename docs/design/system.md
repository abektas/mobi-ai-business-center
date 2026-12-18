# Tasarım Sistemi — Mobi AI İşletme Merkezi

## Yönetici özeti

Tek-kaynak tasarım jetonları: renk, tipografi, boşluk, kenar yuvarlama, gölge, z-index, hareket. Tüm ekranlar web ve mobilde rahat kullanılmalı (390px ve 1440px testli). Şifre girişi ile işletme (tenant) seçimi, ardından müşterinin kendi Hermes özel ajanlarını yönetmesi, sonuçlarını takip etmesi, onay verme ve gelen kutusu kontrol etmesi akışları desteklenir.

## 1. Renk paleti (tek kaynak)

Tüm renkler `:root` / `tailwind.tokens.js` üzerinden. Literal renk yok.

| Token | Anlam | Kullanım |
|---|---|---|
| `mobi-primary` | Marka ana (mavi-600) | Başlık, primary buton, aktif state |
| `mobi-primary-hover` | Primary hover | mavi-700 |
| `mobi-secondary` | İkincil (slate-600) | İkincil buton, alt metin |
| `mobi-destructive` | Kırmızı (red-600) | Sil, durdur, iptal, onay kilidi |
| `mobi-success` | Yeşil (emerald-600) | Onaylandı, tamamlandı |
| `mobi-warning` | Turuncu (amber-500) | Beklemede, uyarı |
| `mobi-background` | Arkaplan (slate-50) | Sayfa arka planı |
| `mobi-card` | Kart arka planı (beyaz) | Kart, panel |
| `mobi-foreground` | Ana metin (slate-900) | Başlık, gövde metin |
| `mobi-muted-foreground` | İkincil metin (slate-500) | Açıklama, etiket |
| `mobi-border` | Kenar (slate-200) | Kart kenarı, input |
| `mobi-input` | Input arka planı (beyaz) | Giriş alanı |
| `mobi-ring` | Odak halkası (mavi-500) | Klavye odak |

## 2. Tipografi

- Aile: Plus Jakarta Sans (yerel font, dış istek yok)
- Başlık h1: 24px / font-semibold / slate-900
- Başlık h2: 20px / font-semibold / slate-900
- Başlık h3: 16px / font-medium / slate-900
- Gövde: 16px / font-normal / slate-800 (mobilde okunabilir)
- Küçük: 14px / slate-500
- Etiket: 12px / font-medium / tracking-wide / slate-500

## 3. Boşluk (spacing scale)

| Token | Değer | Kullanım |
|---|---|---|
| `mobi-space-1` | 4px | İçteki ayrım |
| `mobi-space-2` | 8px | Buton iç padding yatay |
| `mobi-space-3` | 12px | Kart iç padding |
| `mobi-space-4` | 16px | Section arası |
| `mobi-space-6` | 24px | Büyük section arası |
| `mobi-space-8` | 32px | Sayfa kenar boşluğu |

## 4. Kenar yuvarlama (border radius)

| Token | Değer | Kullanım |
|---|---|---|
| `mobi-radius-sm` | 6px | Buton, badge, input |
| `mobi-radius-md` | 10px | Kart |
| `mobi-radius-lg` | 16px | Modal, büyük kart |

## 5. Gölge

| Token | Değer | Kullanım |
|---|---|---|
| `mobi-shadow-sm` | 0 1 2px rgba(0,0,0,0.05) | Input, buton |
| `mobi-shadow-md` | 0 4 6px rgba(0,0,0,0.07) | Kart, hover |
| `mobi-shadow-lg` | 0 10 15px rgba(0,0,0,0.10) | Modal, açılır menü |

## 6. z-index katmanları

| Katman | Değer | Kullanım |
|---|---|---|
| `mobi-z-base` | 0 | İçerik |
| `mobi-z-docked` | 10 | Sabit üst bar |
| `mobi-z-drawer` | 40 | Sol gezinme (mobil) |
| `mobi-z-modal` | 50 | Modal, açılır |
| `mobi-z-toast` | 60 | Bildirim |

## 7. Hareket (motion)

Geçişler sadece `opacity` ve `transform` üzerinde. `width`/`height`/`top`/`left` animasyonu yok. `transition: all` yok.

| Token | Değer | Kullanım |
|---|---|---|
| `mobi-motion-fast` | 150ms ease-out | Buton hover, açıp kapanan menü |
| `mobi-motion-normal` | 250ms ease-out | Modal açılış, sayfa geçiş |
| `prefers-reduced-motion` | `reduce` → hareket yok | Erişilebilirlik |

## 8. Bileşen standartları

| Bileşen | Renk | Yuvarlama | Gölge | Durumlar |
|---|---|---|---|---|
| Primary buton | `mobi-primary` / beyaz metin | `mobi-radius-sm` | `mobi-shadow-sm` | default, hover, disabled, focus-visible |
| İkincil buton | `mobi-secondary` / slate-900 metin | `mobi-radius-sm` | none | default, hover, disabled |
| Tehlikeli buton | `mobi-destructive` / beyaz metin | `mobi-radius-sm` | none | default, hover, disabled |
| Input | `mobi-input` / `mobi-border` | `mobi-radius-sm` | `mobi-shadow-sm` | default, focus (mobi-ring), disabled, error |
| Kart | `mobi-card` / `mobi-border` | `mobi-radius-md` | `mobi-shadow-sm` | default |
| Badge | `mobi-muted-foreground` arka plan | `mobi-radius-sm` | none | default, success, warning, destructive |
| Modal | `mobi-card` arka plan | `mobi-radius-lg` | `mobi-shadow-lg` | açık/kapalı |

## 9. Layout kuralları

- Container: `max-w-[1400px] mx-auto`, masaüstünde kenar boşlukları genişler, içeriği sabit tutar.
- Mobil (390px): tek sütun, sol drawer menü, üst bar sticky.
- Tablet (820px) ve masaüstü (1440px): yan menü açık, içerik sağda.
- `overflow-x: clip` her zaman `html` ve `body` üzerinde. `100vw` yok.
- Tüm interaktif element `:focus-visible` ile anında görünür.

## 10. Erişilebilirlik (a11y)

- Her buton/girdi erişilebilir isim sahibi (`aria-label` veya görünür metin).
- Tek `h1` sayfa başı.
- Kontrast ≥ 4.5:1 (WCAG AA).
- Klavye ile tüm akış geçilebilir (Tab sırası mantıklı).
- Mobil dokunma hedefleri ≥ 40px.

## 11. Multi-tenant (işletme izolasyonu) notu

Her işletme kendi Hermes özel ajanlarını görür. İşletmeler arasında veri paylaşımı yok. Şifre girişi sonrası işletme seçimi (veya kayıtlı oturumla doğrudan işletme paneli). Arayüzde "işletme izolasyonu etkin" ibaresi görünür.

## 12. Açık sorular

- Dark mode eklenecek mi? (Şimdilik açık tema, tek renk paleti)
- Tailwind sürümü: 3.4 (projede zaten)
- Şifre girişi: demo/statik mi, gerçek kimlik doğrulama mı? (Şu an demo: şifre alanı var, gerçek doğrulama yok — "demo" etiketli)

## 13. Tailwind entegrasyonu

Jotonlar `tailwind.tokens.js` içinde `mobiTokens` ve `mobiTheme` olarak tanımlanır. `tailwind.config.js` `theme.extend` ile bağlanır. Özel sınıflar `customClasses` (`mobi-app`, `mobi-card`, `mobi-button-sm`, spacing yardımcıları) ile sağlanır.