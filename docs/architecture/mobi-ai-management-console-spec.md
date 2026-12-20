# Mobi AI Yönetim Konsolu — İşlev ve Erişim Şartnamesi

**Durum:** PROPOSAL — insan onayı bekliyor  
**İlgili görev:** BC-SaaS-P0-E / P0-G

## 1. Ürün sınırı

Mobi AI Yönetim Konsolu, Business Center SaaS içindeki yalnızca Mobi AI yetkili personelinin ve izinli iç Hermes ajanlarının kullandığı ayrı çalışma alanıdır. Müşteri çalışma alanıyla aynı SaaS ürünü içinde bulunabilir; fakat kimlik, rol, oturum, API scope, sorgu ve veri görünürlüğü ayrıdır.

Bu konsol Hermes genel amaçlı yönetim paneli, terminal, shell, remote desktop, müşteri DB aracı veya keyfi komut yürütme arayüzü değildir.

## 2. Modüller

1. **SaaS Operasyon:** servis sağlığı, tenant bağlantı durumu, hata ve alarm.
2. **Tenant Envanteri:** onboarding, sözleşme/lisans durumu, kurulum modeli, müşteri ortamı referansı.
3. **Müşteri Runtime Envanteri:** Hermes/Workers/connector sürümü, manifest digest, health, son heartbeat.
4. **İç Hermes İş Merkezi:** ajan kimliği, görev, kuyruk, maliyet, performans ve hata.
5. **GitHub / CI / Release:** task dosyası, branch/commit, CI sonucu, review, rollout ve rollback kaydı.
6. **Müşteri İlişkileri / Servis:** müşteri talepleri, destek, SLA, geliştirme kuyruğu.
7. **Güvenlik ve Audit:** PDP karar özetleri, Danışman stop, insan onayları, erişim oturumları.
8. **Onay Merkezi:** kritik değişiklik, erişim, harcama, release ve müşteri iletişimi onayları.

## 3. Rol sınırları

- Mobi AI Owner: yönetim, ticari karar ve nihai onay.
- Mobi AI Operator: onboarding ve servis operasyonu; sınırlı tenant metadata.
- Product/Engineering: ürün repo ve CI verisi; müşteri restricted içeriği yok.
- Security/Advisor: audit ve stop yetkisi; kendi stop'unu kaldıramaz.
- Research/Business Development: izinli pazar/CRM verisi; müşteri çalışma verisi yok.
- İç Hermes: rolüne bağlı servis kimliği; insan rolü kazanmaz.

## 4. Veri erişimi

Merkezde tenant ID, lisans, kurulum/sürüm/health, izinli görev/ajan/onay/maliyet metadata'sı, servis taleplerinin sınırlı metadata'sı ve audit referansları bulunabilir. Restricted müşteri içeriği, ham prompt/yanıt, dosya, ticari sır, özel hafıza, token ve secret bulunmaz.

Personel konsolunda tenant bazlı veri erişimi varsayılan olarak daraltılmıştır; destek gerekçesiyle açılan her görünüm JIT, süreli, kapsamlı ve audit'li olmalıdır.

## 5. Güvenlik şartları

- Personel kimliği müşteri kimliğinden ayrı; MFA zorunlu öneri.
- Her API çağrısı server-side personel role/scope ve tenant scope kontrolünden geçer.
- UI'da alan gizlemek yetkilendirme sayılmaz.
- Cache/search/queue/log/export tenant ve role scope ile ayrıştırılır.
- Break-glass erişim gerekçeli, çift kontrol/insan onaylı, süreli ve audit'li.
- Shell/terminal/remote command, doğrudan müşteri DB ve dosya sistemi erişimi yok.
- Rollout/rollback yalnızca imzalı sürüm paketi ve onaylı deployment pipeline üzerinden; konsol keyfi komut göndermez.

## 6. Ekran haritası

Dashboard; Tenantlar; Runtime Sürümleri; İç Hermes; Görevler; Servis Talepleri; GitHub/CI; Onaylar; Güvenlik/Audit; Maliyet/ROI; Personel/Roller.

Müşteri kullanıcısı bu menüleri göremez ve API üzerinden de erişemez.
