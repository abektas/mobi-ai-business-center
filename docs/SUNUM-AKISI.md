# 5 Dakikalık Müşteri Sunum Akışı

**Ortam:** `https://feature-p0-customer-demo.mobi-ai-business-center.pages.dev`
**Süre:** ~5 dakika · **Ortam:** masaüstü, 1440px genişlik önerilir
**Not:** Bu bir demo prototiptir. Gerçek backend, kimlik doğrulama, kalıcı veri ve Hermes
bağlantısı yoktur. Sunumda bunu söylemek iddiayı zayıflatmaz — güveni artırır.

---

## Hazırlık (sunumdan 2 dakika önce)

1. Tarayıcıda `https://feature-p0-customer-demo.mobi-ai-business-center.pages.dev` aç.
2. Sağ üstteki **Demoyu sıfırla**'ya bas — temiz durumdan başla.
3. Sekmeyi tam ekran yap. İnternet kesilirse sayfa yenilenmez; açık sayfa çalışmaya devam eder.
4. (Yedek) Aynı akış `dist/` klasörünü yerelde açarak da çalışır — tüm veri tarayıcıda.

---

## 0:00 — 0:40 · Açılış: "Bu nedir?"

**Ekran:** Başlangıç (varsayılan açılış ekranı)

**Söyle:**
> "Mobi AI bir sohbet botu değil. İşletmenizin gerçek iş akışlarına bakıp o işi yürütecek
> AI çalışanlarını kuruyoruz. Bu ekran, kurulum bittikten sonra sizin gördüğünüz yönetim
> paneli."

**Göster:** En üstteki dört sayı. Sonra tek cümle:
> "Buradaki her sayı bu ekrandaki kurgusal demo işletmesinin kayıtlarından hesaplanıyor —
> sabit yazılmış bir oran yok."

---

## 0:40 — 1:30 · "Nasıl çalışır?" — kurulum yaklaşımı

**Ekran:** Aynı sayfa, aşağı kaydır → **Nasıl çalışır?** üç kutusu

**Söyle:**
> "Üç aşama. Bir: işletmeyi ve süreçleri analiz ediyoruz — hangi işi kim yapıyor, hangi
> sistemde. İki: o işler için çalışan rollerini ve yetkilerini tasarlıyoruz; **siz planı
> onaylamadan kurulum başlamıyor**. Üç: sistem sizin sunucunuzda, diğer işletmelerden ayrı
> kuruluyor, test ediliyor ve yetkili kişinize devrediliyor."

**Dur, sor:** "Sizin işletmede bu üç aşamadan hangisi en çok zaman alıyor sizce?"
*(Cevap ne olursa olsun devam: "Genelde ikinci aşama. Çünkü yetki sınırlarını netleştirmek
asıl iş.")*

---

## 1:30 — 2:20 · Yönlendirmeli demo turu

**Ekran:** Aynı sayfada **6 adımlık demoyu başlat** butonu

**Söyle:**
> "İsterseniz 6 adımlık kısa bir tur var, sizi ekran ekran gezdiriyor. İsterseniz ben
> anlatarak gideyim."

**Turu başlat → 2. adıma kadar ilerle, sonra kapat** (süreyi korumak için).

Tur açıkken söylenecek tek cümle:
> "Her adımda ekranın ne gösterdiğini yazıyor. Dilediğiniz an kapatabilirsiniz."

---

## 2:20 — 3:05 · AI Çalışanlar — organizasyon

**Ekran:** Menü → **AI Çalışanlar**

**Söyle:**
> "Bu bir personel listesi değil, organizasyon. Üç rol var. **Yönetici** işi planlar ve
> dağıtır. **Danışman** ondan bağımsız çalışır ve riskli işlemi durdurabilir — Yönetici bu
> durdurmayı tek başına kaldıramaz. **Uzmanlar** tek bir alanda çalışır."

**Göster:** Bir uzman kartı aç (ör. Satış). Şu iki kutuya işaret et:
> "Her çalışanın bir **yetki sınırı** var — neyi yapamayacağı yazılı. Ve **insana devrettiği
> nokta** — hangi karar bana geliyor."

**Kritik cümle:**
> "Teknik olarak erişebiliyor olması, o işlemi yapmaya yetkili olduğu anlamına gelmiyor.
> Bu ürünün tamamı bu ayrım üzerine kurulu."

**Dürüstlük notu (söyle):**
> "Bu roller örnek yapılandırma. Gerçek kurulumda sizin süreç analizinize göre yazılır."

---

## 3:05 — 3:50 · Görev ve Onay — kontrol nerede?

**Ekran:** **Görev Merkezi**

**Söyle:**
> "Her görevin sorumlusu, aşaması ve **bir sonraki adımı** görünüyor. 'Onay gerekir'
> rozeti olan işler, sonuçlanmadan önce size geliyor."

**Ekran:** **Onay Merkezi** → bekleyen bir kaydı göster

**Söyle:**
> "Bir teklif gönderimi geldi. Dört şey yazıyor: **neden** onayımıza geldi, **risk seviyesi**,
> **Danışman'ın değerlendirmesi**, ve **kararımın sonucu** — onaylarsam ne olur, reddedersem
> ne olur."

**Onayla'ya bas, sonra söyle:**
> "Bu bir demo kaydı — gerçek ödeme veya mesaj gitmiyor. Ama gerçek kurulumda bu buton
> gerçek yetkilendirmeye bağlı; onay yalnızca yazdığı işlem ve tutar için geçerli."

**Sıfırla** (sağ üst) — sonraki adıma temiz geçmek için.

---

## 3:50 — 4:25 · Güvenlik ve Kontrol

**Ekran:** **Güvenlik ve Kontrol**

**Söyle:**
> "En çok sorulan soru: 'Verim nerede duruyor?'"
> "Her işletme ayrı ortamda çalışır. İşletmeler arasında veri, dosya veya kimlik bilgisi
> paylaşımı yok. Merkezi tarafımız yalnızca kurulum bilgisi, sürüm ve sistem sağlığı görür —
> müşteri içeriğini değil."

**Göster:** rozetleri işaret et.
> "Dikkat edin: her madde ya **kural tanımlı** ya **tasarım kararı** olarak işaretli. Bugün
> hangi parçanın gerçekten çalıştığını burada açıkça yazıyoruz."

**Söyle:**
> "Destek gerekirse erişim sizin onayınızla, süreli ve kapsamı sınırlı açılır. Kalıcı ve
> sınırsız bir yönetici erişimimiz yok."

---

## 4:25 — 5:00 · Kapanış

**Ekran:** **Raporlar** (kısaca) → **Başlangıç**

**Söyle:**
> "Raporlarda görev yükü, tamamlanma oranı ve çalışan performansı kayıtlardan **hesaplanır** —
> her kartın üstünde 'kayıtlardan hesaplandı' yazar. Teklif, tahsilat, üretim ve stok kartları
> ise ayrı **örnek işletme verisidir**; onların üstünde de bu yazar. Zaman tasarrufu tahmin
> olarak işaretli. Hangisinin ne olduğunu kartın kendisi söylüyor."

**Göster:** Bir "kayıtlardan hesaplandı" etiketine, sonra bir "örnek işletme verisi" etiketine işaret et.

**Kapanış cümlesi:**
> "Özet: işi yapan bir ekip kuruyoruz, karar sizde kalıyor, her işlem kayda geçiyor. İlk adım
> bir süreç analizi — sizin işletmenizde hangi işler en çok zaman alıyor, birlikte bakalım."

---

## Sunum sırasında sık gelen 5 soru

| Soru | Cevap |
|---|---|
| "Bu gerçek verimizle mi çalışıyor?" | Hayır — bu bir demo prototip. Gerçek kurulumda sizin sistemlerinize bağlanır. |
| "AI kendi başına ödeme yapabilir mi?" | Hayır. Ödeme, sipariş, dış iletişim tanımlı limit üstünde insan onayında. |
| "Verimiz yurt dışına çıkar mı?" | Hassas veri yerel modelde çalışır. Bulut kullanımı veri sınıfına ve sizin onayınıza bağlı. |
| "Bir çalışan yanlış yaparsa?" | Danışman durdurur. Durdurmayı Yönetici kaldıramaz; yetkili insan kaldırır. Her adım kayıtta. |
| "Kaç günde kurulur?" | Süre süreç analizinin kapsamına bağlı; uydurma süre vermiyoruz. Analiz sonrası plan çıkar. |

---

## Sunumda SÖYLENMEYECEK şeyler

- "Şu an çalışıyor" (backend yok)
- "Şu sisteminize bağlı" (entegrasyon yok)
- "Şu kadar tasarruf sağlar" (ölçüm yok)
- "Şu kadar müşteride çalışıyor" (referans verisi yok)
- Herhangi bir oran/yüzde (demo verisi dışında)

---

## Teknik aksaklık planı

| Durum | Yapılacak |
|---|---|
| İnternet kesildi | Açık sekme çalışmaya devam eder; yenileme yapma |
| Sayfa bozuldu | Yerel `dist/` klasörünü aç (sunum öncesi hazır tut) |
| Demo verisi karıştı | Sağ üst → **Demoyu sıfırla** |
| Tur takıldı | **X** veya **Esc** |
