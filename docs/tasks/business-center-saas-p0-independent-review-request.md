# BC-SaaS P0 — Bağımsız İnceleme Talebi ve İnceleme Paketi

**Durum:** DRAFT — REVIEW REQUEST OPEN, NO REVIEWER ASSIGNED
**Tarih:** 2026-12-20
**Talep eden:** Hermes (dokümantasyon yazarı — bu belge bağımsız inceleme DEĞİLDİR)
**İnceleme hedefi commit:** bu belgenin commit'i (dal `feature/business-center-saas-product-plan` HEAD'i)
**Başlangıç referansı:** `6003db3c1cb535e4f6df8551448bea2e4b59a00c`

---

## 1. Atama durumu

| Alan | Durum |
|---|---|
| Atanmış bağımsız inceleyici | **YOK** — organizasyonda önceki dokümantasyon yazımına katılmamış, yetkili mimari/güvenlik inceleyicisi atanmadı |
| P0-H durumu | `BLOCKED` (bağımsız inceleme tamamlanana ve gerekli insan kararları verilene kadar) |
| Bu belgenin rolü | İnceleme paketini hazırlamak + inceleme talebini açık tutmak. Bu görev "inceleme yapıldı" iddiası üretmez |

**Atama beklentisi:** Yetkili ürün sahibi (ali) bir inceleyici atadığında bu belge güncellenir; inceleyici §6 kontrol listesini doldurup PASS/GAP/BLOCKED kararı verir. Hermes'in kendi oturumu, kendi raporları veya aynı depodaki öz-denetimler (`self-consistency-audit`, `cross-audit-findings`) bağımsız inceleme yerine geçmez.

## 2. İnceleme kapsamı

P0–P5 planlama dokümantasyonu ve P0 gap-closure + uzlaştırma teslimatları. Kapsam dışı: D-01/D-01.1 (dokunulmaz), görsel/ofis konsepti, uygulama kodu.

### 2.1 Kanonik envanter (kapsam adlarıyla — sayı tartışması kapatılmıştır)

Kanıt yöntemi: `git ls-tree -r --name-only <SHA> docs/tasks/` ve `docs/architecture/`.

| Kapsam | Sayı | Tanım |
|---|---|---|
| A — P0–P5 iş görevleri | 32 | P0:9 + P1:5 + P2:4 + P3:5 + P4:4 + P5:4 + UX:1 |
| B — koordinasyon dosyaları | 5 | plan-alignment, gap-closure, reconciliation, task-register, bu talep |
| C — BC-SaaS mimari belgeleri | 21 | tam liste: `business-center-saas-file-inventory-reconciliation.md` §3 + bu görevde eklenen cross-audit |
| A+B+C toplam | 58 | BC-SaaS envanteri |
| D-01 (`mai01-d01-*`) | 38 | değişmedi — kanıt: `git ls-tree -r --name-only HEAD \| grep -c 'mai01-d01'` ve diff'te `mai01-d01` yolunun yokluğu |
| Toplam depo | 201 | referans |

### 2.2 İncelenecek commit zinciri (bu dalda)

| Commit | İçerik |
|---|---|
| `6003db3` | P0 gap-closure 4 belge + register/rapor güncelleme |
| `d8e2c8f` | Birleşik tutarlılık görev dosyası (bu görevin girdisi) |
| bu commit | Envanter uzlaştırma, P0-G rev.2, cross-audit, review request, rapor güncellemeleri |

## 3. Değişiklik özeti (bu görev)

1. `business-center-saas-file-inventory-reconciliation.md` — sayım uzlaştırma, kanonik kapsam tanımları (37/44 tartışması kapandı).
2. `business-center-identity-options-and-adr-resolution.md` rev.2 — auth akışları, token/oturum semantiği, JWKS, MFA, logout/revoke/break-glass, T-1…T-9 tehdit matrisi, Q-1…Q-10 açık kararlar. `PROPOSED` korundu.
3. `business-center-saas-p0-cross-audit-findings.md` — F-1…F-6 bulguları + 3 mekanik/netleştirme düzeltmesi.
4. `customer-data-retention-and-communication-permissions.md` §5 — doğrulanmayan "belirtilir" iddiası `NOT VERIFIED — HUMAN DECISION REQUIRED` olarak düzeltildi.
5. `mai01-workers-signed-command-and-approval-protocol.md` — bölüm numaralandırma + Danışman stop ifadesi netleştirme.
6. Task register / progress report / integrated readiness review — kanonik sayılar ve yeni durumlar.

## 4. P0 kabul kriterleri — kanıt durumu

| Görev | Durum | Kanıt / eksik |
|---|---|---|
| P0-A iç organizasyon | DOCUMENTED | matrix belgesi; F-1/F-3 bulguları açık |
| P0-B CRM ajanı | DOCUMENTED | P0-F sahipli; retention/izin belgeleri tamam |
| P0-C iki alan | DOCUMENTED | P0-G sahipli; kimlik kararı açık |
| P0-D Workers | PARTIAL / BLOCKED | Kaynak yalnızca `work/mobi-ai-architecture-review` dalında doğrulandı (`cf18a79`); **main/release statüsü ve güncel HEAD CI = NOT VERIFIED**; canlı entegrasyon kanıtı yok. Protokol belgesi normatif ama imza algoritması seçilmedi |
| P0-E iç işletim | DOCUMENTED | matrix + operating-model; break-glass boşluğu F-3 |
| P0-F CRM sözleşmesi | DOCUMENTED | revoke kuyruk semantiği F-5 açık karar |
| P0-G kimlik/ADR | DOCUMENTED (karar bekliyor) | rev.2; Q-1…Q-10 yanıtsız; ADR-002 değişmedi |
| P0-H kapanış | **BLOCKED** | bağımsız inceleme yok; insan kararları yok |

## 5. Bağımsız inceleyiciden özellikle istenen doğrulamalar

1. **P0-D kaynak provenance:** `abektas/mobi-ai-workers` deposunu kendi erişiminle doğrula: main HEAD, `work/mobi-ai-architecture-review` dalı, `policy.py`/`manifest.py`/test/CI dosyalarının varlığı, güncel HEAD CI sonucu. Erişemiyorsan `NOT VERIFIED` yaz — geçmiş run'ları yeni HEAD'e mal etme.
2. **Envanter:** `git ls-tree` ile A=32 / B=5 / C=21 / D-01=38 sayımlarını kendi başına tekrarla.
3. **D-01 dokunulmazlığı:** `6003db3..HEAD` diff'inde `mai01-d01*` yolu olmadığını doğrula.
4. **Karar statüleri:** hiçbir ADR'nin ACCEPTED edilmediğini; P1–P5'in `PLANNED_BLOCKED_BY_P0_AND_HUMAN_APPROVAL` kaldığını doğrula.
5. **Çapraz denetim bulgularının doğruluğu:** F-1…F-6'nın gerçek olup olmadığını kaynak belgelerden tekrar kontrol et; kaçırdığın yeni çelişki varsa ekle.
6. **Kendi kararını yaz:** her P0 kabul kriteri için PASS / PARTIAL / GAP / BLOCKED + gerekçe.

## 6. İnceleme kontrol listesi (inceleyici doldurur)

- [ ] Envanter sayımları doğrulandı (A/B/C/D-01)
- [ ] D-01/D-01.1 diff'te yok
- [ ] P0-D kaynak/CI provenance bağımsız doğrulandı veya NOT VERIFIED bırakıldı
- [ ] Rol matrisi × retention sınıfları eşleması yeterlı (F-1 kapatıldı mı?)
- [ ] Audit veri sınıfı tanımlandı (F-2 kapatıldı mı?)
- [ ] Break-glass matriste (F-3 kapatıldı mı?)
- [ ] İletişim revoke semantiği kararlaştı (F-5)
- [ ] Egress allowlist son hali (F-6 / IR-Q3)
- [ ] Kimlik seçenek kararı (Q-1) verildi mi?
- [ ] ADR statüleri hâlâ taslak
- [ ] P1–P5 blokeli
- **İnceleyici kararı:** ☐ PASS ☐ PASS_WITH_GAPS ☐ BLOCKED — İmza/tarih: ____

## 7. İnceleyici soruları (yeni)

| # | Soru |
|---|---|
| IR-Q1 | P0-D provenance: Workers deposuna erişebildin mi? Main'de kaynak var mı? |
| IR-Q2 | Cross-audit'in kaçırdığı çelişki var mı? |
| IR-Q3 | `health_summary` telemetry allowlist'ine girmeli mi, yoksa `control` düzlemi mi? |
| IR-Q4 | F-5 revoke semantiği için A/B/C'den hangisi hukuki olarak güvenli? |
| IR-Q5 | P0-H'yi PASS yapacak minimum ek kanıt seti nedir? |

## 8. Kalan açık insan kararları (birleşik liste)

1. Q-1…Q-10 kimlik kararları (identity-options §7)
2. Veri saklama süreleri ve hukuki dayanak (tüm sınıflar, `PENDING_HUMAN_LEGAL_APPROVAL`)
3. Destek erişim süresi/kapsamı politikası (P4.3; 4 saat varsayımı onaysız)
4. RPO/RTO hedefleri (P5.2)
5. F-5 iletişim revoke semantiği
6. Break-glass sahibi/süreci (F-3 / Q-5)
7. ADR-11…ADR-14 kabulü
8. Bağımsız inceleyici ataması (bu belge §1)

---

## 9. Final evidence verification — 2026-12-20 (rev. 4)

`docs/tasks/business-center-saas-p0-final-evidence-verification-task.md` (commit `f9d49f7`) doğruluğu:

| Doğrulama | Sonuç | Kanıt |
|---|---|---|
| Scope A (P0-P5 görev) | 32 | `count_p0_inventory.sh` açık liste, `git cat-file` ile her dosya HEAD'te doğrulandı |
| Scope B (koordinasyon) | 5 | 5 dosya hepsi VAR; `final-evidence-verification-task.md` dışlanmış (meta-görev) |
| Scope C (mimari belge) | 21 | 21 dosya hepsi VAR |
| A+B+C toplam | 58 | Eşit |
| "35 regex" ifadesi | AÇIKLANDI | `24170b1`: 32 A + 3 B = 35 ("B" etiketi yanlış, regex 5'den 3'ünü yakalar). `HEAD` (`f9d49f7`): 36 çünkü final-evidence-verification-task.md eklendi |
| D-01/D-01.1 diff `6003db3..HEAD` | BOŞ | `mai01-d01` ailesi hiçbir yolda değişiklik göstermedi |
| D-01 dosya sayısı HEAD | 38 | Değişmedi |

Tüm iddialar tek tekrarlanabilir komutla (`count_p0_inventory.sh HEAD`) üretilmiştir.

**Bağımsız inceleme durumu: inceleme yapılmadı, inceleyici atanmadı. Talep açık; P0-H `BLOCKED`.**
Durum etiketi: `EVIDENCE_RECONCILED — INDEPENDENT REVIEW PENDING`.

**Kullanıcıdan beklenen tek sonraki adım:** Bağımsız inceleme paketini inceleyecek ayrı, yetkili bir mimari/güvenlik inceleyici atamak. İnceleyici atanmadan ve P0 kabul kriterleri kararlaştılmadan P0-H `BLOCKED` kalır; uygulama izni verilmez.

---

## 10. Section A…G zorunlu teknik düzeltme bulguları (rev. 5)

| ID | Önceki durum | Yapılan düzeltme | Doğrulama | Kalan risk | Yeni durum | Sorumlu |
|---|---|---|---|---|---|---|
| F-01 | Envanter betiği sabit yoldu; B/C sayısı otomatik doğrulanmıyordu; D-01 sayısı manuel | `docs/scripts/count_p0_inventory.sh` yeniden yazıldı: dinamik repo yolu, B/C beklenen-değer kontrolü, D-01 otomatik sayım, fail-closed diff | `count_p0_inventory.sh HEAD` → A=32, B=5, C=21, toplam 58, D-01=38, diff boş | Betik yeni dosyalar eklendiğinde listeleri güncellemeyi unutabilir | DÜZELTİLDİ | Hermes |
| F-02 | Negatif test yok | 5 negatif test (geçersiz base SHA, geçersiz target SHA, D-01 grep, duplicate path, missing path) | Tüm negatif testler çıkış kodu 1 döndürdü | Negatif test senaryoları kısımlı | DÜZELTİLDİ | Hermes |
| F-03 | P0-D imza algoritması, anahtar yaşam döngüsü, offline queue kontrolleri yüksek seviyedeydi | `mai01-workers-signed-command-and-approval-protocol.md` rev.2: Ed25519 varsayılan önerisi, anahtar rotasyon/iptal, replay store, atomik tüketim, event ordering, gap detection, egress negatif testleri | Belge inceleme; uygulama kodu yok | Algoritma seçimi henüz PROPOSED (insan kararı) | DÜZELTİLDİ (öneri olarak) | Hermes |
| F-04 | P0-F saklama süresinde "2 yıl" gibi sabit varsayılan vardı | `customer-data-retention-*` ve `customer-relations-memory-*` rev.2: tüm süreler `PENDING_HUMAN_LEGAL_APPROVAL`; grant/revoke durum makinesi; test kriterleri CI-01…CI-10 | Belge inceleme; kod yok | Saklama süresi henüz insan kararı | DÜZELTİLDİ | Hermes |
| F-05 | P0-G Q-1…Q-10 sadece soru sahibi ile sınırlıydı | `business-center-identity-options-and-adr-resolution.md` rev.3: her Q için mevcut durum, güvenlik etkisi, seçenekler, öneri, karar sahibi; karar matrisi eklendi | Belge inceleme; kod yok | Tüm Q kararları OPEN | DÜZELTİLDİ | Hermes |
| F-06 | İç Hermes matrisinde detaylı allow/deny/onay yoktu; break-glass eksikti | `mobi-ai-internal-hermes-permission-and-operating-matrix.md` rev.2: detaylı izin matrisi, break-glass (iki kişili onay), Danışman stop teknik enforcement | Belge inceleme; kod yok | Break-glass POLICY henüz PROPOSED | DÜZELTİLDİ | Hermes |
| F-07 | Workers kaynak/CI kanıtı eski phrasing ileydi | `mai01-workers-source-provenance-audit.md` rev.2: entegrasyon durumu özeti, main/release/CI BLOCKED, kaynak main'e taşınmayacak | `git ls-remote` kanıtı; kaynak erişimi engelli | Kaynak/CI hâlâ NOT_VERIFIED | GÜNCELLENDİ | Hermes |

**Tüm bulgular öneri niteliğinde; hiçbiri insan kararı gerektiren bir değeri kesinleştirmedi.** ADR'ler hâlâ taslak; P1–P5 blokeli; P0-H `BLOCKED`. Resmi bağımsız inceleyici atanmamış.


