# MAI-01 D-01.1 — CI tetikleme ve teslim raporu son düzeltmesi

**Durum:** READY_FOR_HERMES  
**Dal:** `feature/mai01-d01-approval-and-d011`  
**Öncelik:** D-01.1 bağımsız inceleme engellerini kapatmak  
**Bağlam:** Bağımsız incelemede `f9015b5` commit'i doğrulandı. Ancak commit için GitHub Actions push run ve commit status kaydı bulunamadı. Tamamlama raporunda tarih `2026-12-19`, commit `042f48c` olarak kalmış; doğrulanan rapor düzeltme commit'i `f9015b5` (tam SHA: `f9015b51b2ad37dcc8e882685cb712640adfa9da`).

## Görevler

1. **Workflow konumunu düzelt.** Mevcut CI dosyası `business-center-api/.github/workflows/ci.yml` altında. GitHub Actions workflow keşfi için workflow dosyası depo kökündeki `.github/workflows/` dizininde olmalıdır. Mevcut workflow'u kök `.github/workflows/mai01-d011-api-ci.yml` konumuna taşı veya eşdeğer bir kök workflow oluştur. Tüm komutlar `business-center-api/` çalışma dizininde çalışmalı. Nested dosyayı tek workflow kaynağı gibi bırakma; yinelenen/çakışan workflow oluşturma.
2. **Gerçek push CI kanıtı üret.** Aynı dalda workflow değişikliğini commit/push et. GitHub Actions'ta bu push için oluşan run URL'sini, run ID'sini, head SHA'yı ve her job'ın sonucunu raporla. Lint, typecheck, build, test, gitleaks, npm audit, Docker build ve mock-guard negatif testi ayrı ayrı kanıtlanmalı. Bir job yoksa PASS yazma; eksikliği açıkça belirt.
3. **Raporu düzelt.** `docs/tasks/mai01-d01-1-completion-report.md` içinde tarihi gerçek çalışma tarihiyle (2026-12-20), uygulama commit'ini `f9015b5` tam SHA'sıyla düzelt. Sonraki CI-workflow commit'ini ayrı “CI düzeltme commit'i” olarak yaz. Yerel doğrulama ile GitHub Actions doğrulamasını ayır. Gerçek workflow URL'lerini ve job sonuçlarını ekle. Önceki yanlış tarih/SHA ve “CI'de çalışır” gibi kanıtsız ifadeleri temizle.
4. **Bağımlılık kontrolü.** Zod 4 yükseltmesinin build/test sonuçlarını ve `npm audit` (tam audit ve production audit) gerçek çıktılarıyla raporla. Açık varsa sürüm/şiddet/advisory ve çözüm durumunu açıkla; audit'i bastırma veya gevşetme.

## Kabul ölçütleri

- GitHub Actions workflow depo kökünde keşfedilebilir.
- Bu dalın push'ı için gerçek GitHub Actions run kaydı mevcut ve ilgili tüm job'lar başarılı.
- Run'ın head SHA'sı raporda belirtilen CI düzeltme commit'iyle aynı.
- Tamamlama raporunda doğru tarih, uygulama SHA'sı, CI SHA'sı, workflow URL'si ve gerçek job sonuçları bulunuyor.
- Yerel ve CI kanıtları birbirine karıştırılmıyor.
- Çalışma ağacı temiz ve commit/push SHA doğrulanmış.

## Sınırlar

- Yalnızca `feature/mai01-d01-approval-and-d011` dalında çalış.
- Commit ve push serbest.
- `main`, PR, merge ve deployment yok.
- D-01.2 veya D-01.3…D-01.13 başlatma.
- D-02…D-08 başlatma.
- Frontend SPA, müşteri verisi, canlı servisler, Cloudflare veya production secret'larına dokunma.
- D-01.2 ancak D-01.1 bağımsız incelemesi ve ayrı insan kabulünden sonra başlayabilir.

## Teslim

Bu dosyayı ve `docs/tasks/mai01-d01-1-completion-report.md` dosyasını güncelle. Son commit SHA, workflow run URL, job sonuçları ve çalışma ağacı durumunu içeren kısa sonuç yaz.