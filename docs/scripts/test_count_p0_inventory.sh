#!/usr/bin/env bash
# BC-SaaS P0 envanter betiği test harnessi — izole Git fixture'larıyla gerçek üretim betiği testi
#
# Her test:
#   1. Geçici ve izole bir Git klonu/fixture deposu kurar
#   2. Gerçek üretim betiğini (count_p0_inventory.sh) çalıştırır
#   3. Gerçek çıkış kodunu ve hata metnini doğrular
#   4. Fixture'ı temizler
#
# Hiçbir testte üretim betiğinin mantığı kopyalanamaz; her testi gerçek betiğe
# dayanır. Mutasyon testlerinde sadece kopya üzerinde bozulma yapılır, ana
# üretim betiği değişmez.
#
# Kullanım: ./test_count_p0_inventory.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
COUNT_SCRIPT="$SCRIPT_DIR/count_p0_inventory.sh"
BASE="6003db3c1cb535e4f6df8551448bea2e4b59a00c"

PASS=0
FAIL=0
TOTAL=0
FIXTURES=()

cleanup() {
  for d in "${FIXTURES[@]:-}"; do
    [ -n "$d" ] && [ -d "$d" ] && rm -rf "$d" 2>/dev/null || true
  done
}
trap cleanup EXIT

# --- Yardımcılar -----------------------------------------------------------

make_fixture() {
  local name="$1"
  local d
  d="$(mktemp -d "/tmp/p0_fixture_${name}_XXXXXX")"
  FIXTURES+=("$d")
  git -C "$d" init -q >/dev/null 2>&1
  git -C "$d" config user.email "test@test.local" >/dev/null 2>&1
  git -C "$d" config user.name "Test" >/dev/null 2>&1
  echo "$d"
}

# Fixture içine belirtilen dosyaları yazar ve tek commit'te kaydeder.
commit_files() {
  local d="$1"
  local msg="$2"
  shift 2
  for f in "$@"; do
    mkdir -p "$d/$(dirname "$f")"
    printf 'fixture placeholder: %s\n' "$f" > "$d/$f"
  done
  git -C "$d" add -A >/dev/null 2>&1
  git -C "$d" commit -q -m "$msg" >/dev/null 2>&1
}

# Üretim betiğini fixture'a kopyalar ve belirtilen commit'te çalıştırır.
run_script_in_fixture() {
  local d="$1"
  local target_commit="$2"
  shift 2
  cp "$COUNT_SCRIPT" "$d/count_p0_inventory.sh"
  chmod +x "$d/count_p0_inventory.sh"
  (cd "$d" && bash count_p0_inventory.sh "$target_commit" "$@")
}

assert_exit() {
  local test_name="$1"
  local expected="$2"
  local actual="$3"
  TOTAL=$((TOTAL + 1))
  if [ "$actual" -eq "$expected" ]; then
    echo "PASS: $test_name (beklenen çıkış kodu $expected, gerçek $actual)"
    PASS=$((PASS + 1))
  else
    echo "FAIL: $test_name (beklenen çıkış kodu $expected, gerçek $actual)"
    FAIL=$((FAIL + 1))
  fi
}

assert_contains() {
  local test_name="$1"
  local haystack="$2"
  local needle="$3"
  TOTAL=$((TOTAL + 1))
  if printf '%s' "$haystack" | grep -qF -- "$needle"; then
    echo "PASS: $test_name"
    PASS=$((PASS + 1))
  else
    echo "FAIL: $test_name (içerik bulunamadı: $needle)"
    FAIL=$((FAIL + 1))
  fi
}

# --- Test 1: Geçerli fixture (exit 0, beklenen çıktı) ----------------------
echo "----- Test 1: Geçerli fixture (PASS bekleniyor) -----"
D1="$(make_fixture valid)"
commit_files "$D1" "head" \
  docs/tasks/bc-saas-p0-a-internal-org-task.md \
  docs/tasks/bc-saas-p0-b-crm-agent-task.md \
  docs/tasks/bc-saas-p0-c-two-zone-console-task.md \
  docs/tasks/bc-saas-p0-core-alignment-task.md \
  docs/tasks/bc-saas-p1-core-saas-1-identity-task.md \
  docs/tasks/bc-saas-p1-core-saas-2-tenant-isolation-test-task.md \
  docs/tasks/bc-saas-p1-core-saas-3-onboarding-task.md \
  docs/tasks/bc-saas-p1-core-saas-4-env-separation-task.md \
  docs/tasks/bc-saas-p1-core-saas-5-schema-test-task.md \
  docs/tasks/bc-saas-p2-customer-connection-1-enrollment-task.md \
  docs/tasks/bc-saas-p2-customer-connection-2-telemetry-task.md \
  docs/tasks/bc-saas-p2-customer-connection-3-task-events-task.md \
  docs/tasks/bc-saas-p2-customer-connection-4-reconnect-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-1-task-queue-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-2-cancel-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-3-workflow-view-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-4-approval-audit-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-5-cost-notifications-task.md \
  docs/tasks/bc-saas-p4-mobi-ai-operations-1-catalog-task.md \
  docs/tasks/bc-saas-p4-mobi-ai-operations-2-service-request-task.md \
  docs/tasks/bc-saas-p4-mobi-ai-operations-3-provisioning-task.md \
  docs/tasks/bc-saas-p4-mobi-ai-operations-4-reports-task.md \
  docs/tasks/bc-saas-p5-production-hardening-1-security-review-task.md \
  docs/tasks/bc-saas-p5-production-hardening-2-backup-dr-task.md \
  docs/tasks/bc-saas-p5-production-hardening-3-export-delete-task.md \
  docs/tasks/bc-saas-p5-production-hardening-4-accessibility-task.md \
  docs/tasks/business-center-saas-p0-d-mai01-workers-integration-task.md \
  docs/tasks/business-center-saas-p0-e-internal-hermes-operating-model-task.md \
  docs/tasks/business-center-saas-p0-f-customer-relations-agent-contract-task.md \
  docs/tasks/business-center-saas-p0-g-two-zone-saas-identity-and-adr-resolution-task.md \
  docs/tasks/business-center-saas-p0-h-integrated-readiness-and-independent-review-task.md \
  docs/tasks/tenant-office-digital-workforce-visual-task.md \
  docs/tasks/business-center-saas-plan-alignment-task.md \
  docs/tasks/business-center-saas-p0-gap-closure-hermes-task.md \
  docs/tasks/business-center-saas-p0-reconciliation-and-independent-review-task.md \
  docs/tasks/business-center-saas-task-register.md \
  docs/tasks/business-center-saas-p0-independent-review-request.md \
  docs/architecture/business-center-saas-product-plan.md \
  docs/architecture/business-center-saas-alignment-report.md \
  docs/architecture/business-center-saas-p0-integrated-readiness-review.md \
  docs/architecture/business-center-saas-p0-progress-report.md \
  docs/architecture/business-center-saas-p0-self-consistency-audit.md \
  docs/architecture/business-center-saas-file-inventory-reconciliation.md \
  docs/architecture/business-center-identity-and-session-model.md \
  docs/architecture/business-center-identity-options-and-adr-resolution.md \
  docs/architecture/business-center-two-zone-access-model.md \
  docs/architecture/customer-data-retention-and-communication-permissions.md \
  docs/architecture/customer-relations-agent-contract.md \
  docs/architecture/customer-relations-memory-and-data-boundary.md \
  docs/architecture/customer-request-lifecycle.md \
  docs/architecture/mai01-workers-business-center-integration.md \
  docs/architecture/mai01-workers-signed-command-and-approval-protocol.md \
  docs/architecture/mai01-workers-source-provenance-audit.md \
  docs/architecture/mobi-ai-internal-hermes-operating-model.md \
  docs/architecture/mobi-ai-internal-hermes-permission-and-operating-matrix.md \
  docs/architecture/mobi-ai-management-console-spec.md \
  docs/architecture/tenant-office-digital-workforce-visual-concept.md \
  docs/architecture/business-center-saas-p0-cross-audit-findings.md
# 38 mai01-d01 dosyası ekle (D-01 sayım kontrolü için)
i=1
while [ $i -le 38 ]; do
  f="docs/tasks/mai01-d01-test-$i.md"
  mkdir -p "$D1/$(dirname "$f")"
  printf 'mai01-d01 placeholder %d\n' "$i" > "$D1/$f"
  i=$((i + 1))
done
git -C "$D1" add -A >/dev/null 2>&1
git -C "$D1" commit -q -m "add d01 files" >/dev/null 2>&1
COMMIT1="$(git -C "$D1" rev-parse HEAD)"
# BASE = HEAD (tek commit, diff boş, D-01 sayısı 38)
OUT1=$(P0_BASE="$COMMIT1" run_script_in_fixture "$D1" "$COMMIT1" 2>&1) || RC1=$?
RC1=${RC1:-0}
assert_exit "Test 1: geçerli fixture → çıkış kodu 0" 0 "$RC1"
assert_contains "Test 1: SONUC satırı" "$OUT1" "SONUC: A=32"
assert_contains "Test 1: toplam 58" "$OUT1" "Toplam 58 ile uyusuyor"
assert_contains "Test 1: D-01 degisiklik yok" "$OUT1" "degisiklik YOK"
assert_contains "Test 1: D-01 sayısı" "$OUT1" "D-01 dosya say"
echo ""

# --- Test 2: Geçersiz base ref (fail-closed, exit non-zero) -----------------
echo "----- Test 2: Geçersiz base ref (non-zero bekleniyor) -----"
OUT2=$(P0_BASE="invalid_base_sha" run_script_in_fixture "$D1" "$COMMIT1" 2>&1) || RC2=$?
RC2=${RC2:-0}
assert_exit "Test 2: geçersiz base → çıkış kodu 1" 1 "$RC2"
assert_contains "Test 2: geçersiz base hata" "$OUT2" "Geçersiz commit referansı"
echo ""

# --- Test 3: Geçersiz target ref (fail-closed, exit non-zero) ---------------
echo "----- Test 3: Geçersiz target ref (non-zero bekleniyor) -----"
OUT3=$(run_script_in_fixture "$D1" "invalid_target_sha" 2>&1) || RC3=$?
RC3=${RC3:-0}
assert_exit "Test 3: geçersiz target → çıkış kodu 1" 1 "$RC3"
assert_contains "Test 3: geçersiz target hata" "$OUT3" "Geçersiz commit referansı"
echo ""

# --- Test 4: Eksik envanter dosyası (fail-closed) ---------------------------
echo "----- Test 4: Eksik envanter dosyası (non-zero bekleniyor) -----"
D4="$(make_fixture missing_path)"
commit_files "$D4" "head" \
  docs/tasks/bc-saas-p0-b-crm-agent-task.md \
  docs/tasks/bc-saas-p0-c-two-zone-console-task.md \
  docs/tasks/bc-saas-p0-core-alignment-task.md \
  docs/tasks/bc-saas-p1-core-saas-1-identity-task.md \
  docs/tasks/bc-saas-p1-core-saas-2-tenant-isolation-test-task.md \
  docs/tasks/bc-saas-p1-core-saas-3-onboarding-task.md \
  docs/tasks/bc-saas-p1-core-saas-4-env-separation-task.md \
  docs/tasks/bc-saas-p1-core-saas-5-schema-test-task.md \
  docs/tasks/bc-saas-p2-customer-connection-1-enrollment-task.md \
  docs/tasks/bc-saas-p2-customer-connection-2-telemetry-task.md \
  docs/tasks/bc-saas-p2-customer-connection-3-task-events-task.md \
  docs/tasks/bc-saas-p2-customer-connection-4-reconnect-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-1-task-queue-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-2-cancel-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-3-workflow-view-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-4-approval-audit-task.md \
  docs/tasks/bc-saas-p3-customer-workspace-5-cost-notifications-task.md \
  docs/tasks/bc-saas-p4-mobi-ai-operations-1-catalog-task.md \
  docs/tasks/bc-saas-p4-mobi-ai-operations-2-service-request-task.md \
  docs/tasks/bc-saas-p4-mobi-ai-operations-3-provisioning-task.md \
  docs/tasks/bc-saas-p4-mobi-ai-operations-4-reports-task.md \
  docs/tasks/bc-saas-p5-production-hardening-1-security-review-task.md \
  docs/tasks/bc-saas-p5-production-hardening-2-backup-dr-task.md \
  docs/tasks/bc-saas-p5-production-hardening-3-export-delete-task.md \
  docs/tasks/bc-saas-p5-production-hardening-4-accessibility-task.md \
  docs/tasks/business-center-saas-p0-d-mai01-workers-integration-task.md \
  docs/tasks/business-center-saas-p0-e-internal-hermes-operating-model-task.md \
  docs/tasks/business-center-saas-p0-f-customer-relations-agent-contract-task.md \
  docs/tasks/business-center-saas-p0-g-two-zone-saas-identity-and-adr-resolution-task.md \
  docs/tasks/business-center-saas-p0-h-integrated-readiness-and-independent-review-task.md \
  docs/tasks/tenant-office-digital-workforce-visual-task.md \
  docs/tasks/business-center-saas-plan-alignment-task.md \
  docs/tasks/business-center-saas-p0-gap-closure-hermes-task.md \
  docs/tasks/business-center-saas-p0-reconciliation-and-independent-review-task.md \
  docs/tasks/business-center-saas-task-register.md \
  docs/tasks/business-center-saas-p0-independent-review-request.md \
  docs/architecture/business-center-saas-alignment-report.md \
  docs/architecture/business-center-saas-p0-integrated-readiness-review.md \
  docs/architecture/business-center-saas-p0-progress-report.md \
  docs/architecture/business-center-saas-p0-self-consistency-audit.md \
  docs/architecture/business-center-saas-file-inventory-reconciliation.md \
  docs/architecture/business-center-identity-and-session-model.md \
  docs/architecture/business-center-identity-options-and-adr-resolution.md \
  docs/architecture/business-center-two-zone-access-model.md \
  docs/architecture/customer-data-retention-and-communication-permissions.md \
  docs/architecture/customer-relations-agent-contract.md \
  docs/architecture/customer-relations-memory-and-data-boundary.md \
  docs/architecture/customer-request-lifecycle.md \
  docs/architecture/mai01-workers-business-center-integration.md \
  docs/architecture/mai01-workers-signed-command-and-approval-protocol.md \
  docs/architecture/mai01-workers-source-provenance-audit.md \
  docs/architecture/mobi-ai-internal-hermes-operating-model.md \
  docs/architecture/mobi-ai-internal-hermes-permission-and-operating-matrix.md \
  docs/architecture/mobi-ai-management-console-spec.md \
  docs/architecture/tenant-office-digital-workforce-visual-concept.md \
  docs/architecture/business-center-saas-p0-cross-audit-findings.md
COMMIT4="$(git -C "$D4" rev-parse HEAD)"
OUT4=$(P0_BASE="$COMMIT4" run_script_in_fixture "$D4" "$COMMIT4" 2>&1) || RC4=$?
RC4=${RC4:-0}
assert_exit "Test 4: eksik dosya → çıkış kodu 1" 1 "$RC4"
assert_contains "Test 4: eksik dosya hata" "$OUT4" "eksik dosya(lar) commit'te"
echo ""

# --- Test 5: Scope A içinde tekrar (fail-closed) ----------------------------
echo "----- Test 5: Scope A tekrar (non-zero bekleniyor) -----"
D5="$(make_fixture dup_scope_a)"
commit_files "$D5" "head" \
  docs/tasks/bc-saas-p0-a-internal-org-task.md \
  docs/tasks/bc-saas-p0-b-crm-agent-task.md \
  docs/tasks/bc-saas-p0-core-alignment-task.md \
  docs/tasks/bc-saas-plan-alignment-task.md \
  docs/tasks/business-center-saas-task-register.md \
  docs/architecture/business-center-saas-product-plan.md \
  docs/architecture/business-center-saas-alignment-report.md
COMMIT5="$(git -C "$D5" rev-parse HEAD)"
D5_SCRIPT="$D5/count_p0_inventory.sh"
cp "$COUNT_SCRIPT" "$D5_SCRIPT"
chmod +x "$D5_SCRIPT"
sed -i '/docs\/tasks\/bc-saas-p0-a-internal-org-task.md/a docs/tasks/bc-saas-p0-a-internal-org-task.md' "$D5_SCRIPT"
OUT5=$(P0_BASE="$COMMIT5" bash "$D5_SCRIPT" "$COMMIT5" 2>&1) || RC5=$?
RC5=${RC5:-0}
assert_exit "Test 5: Scope A tekrar → çıkış kodu 1" 1 "$RC5"
assert_contains "Test 5: tekrar hata" "$OUT5" "yinelenen yol(lar)"
echo ""

# --- Test 6: Scope A/B/C arasında tekrar (cross-scope) ----------------------
echo "----- Test 6: Cross-scope tekrar (non-zero bekleniyor) -----"
# D1 fixture'ta tüm scope dosyaları mevcut; script kopyasıyla çapraz-scope tekrarı oluştur
D6="$D1"
COMMIT6="$COMMIT1"
D6_SCRIPT="$D6/count_p0_inventory_test6.sh"
cp "$COUNT_SCRIPT" "$D6_SCRIPT"
chmod +x "$D6_SCRIPT"
# Scope B'ye Scope A'deki bir dosyayı ekle (cross-scope tekrar)
sed -i '/docs\/tasks\/business-center-saas-plan-alignment-task.md/i docs/tasks/bc-saas-p0-a-internal-org-task.md' "$D6_SCRIPT"
# EXPECT_B=5 → 6 çünkü Scope B listeinde artık 6 dosya var (tekrarlı olan dahil)
sed -i 's/EXPECT_B=5/EXPECT_B=6/' "$D6_SCRIPT"
OUT6=$(P0_BASE="$COMMIT1" bash "$D6_SCRIPT" "$COMMIT6" 2>&1) || RC6=$?
RC6=${RC6:-0}
assert_exit "Test 6: cross-scope tekrar → çıkış kodu 1" 1 "$RC6"
assert_contains "Test 6: cross-scope tekrar hata" "$OUT6" "Kapsamlar arasi"
echo ""

# --- Test 7: Yanlış beklenen sayı (fail-closed) -----------------------------
echo "----- Test 7: Yanlış beklenen sayı (non-zero bekleniyor) -----"
# D1 fixture'ta tüm scope dosyaları mevcut; script kopyasıyla EXPECT_A=999
D7="$D1"
COMMIT7="$COMMIT1"
D7_SCRIPT="$D7/count_p0_inventory_test7.sh"
cp "$COUNT_SCRIPT" "$D7_SCRIPT"
chmod +x "$D7_SCRIPT"
sed -i 's/EXPECT_A=32/EXPECT_A=999/' "$D7_SCRIPT"
OUT7=$(P0_BASE="$COMMIT1" bash "$D7_SCRIPT" "$COMMIT7" 2>&1) || RC7=$?
RC7=${RC7:-0}
assert_exit "Test 7: yanlış beklenen sayı → çıkış kodu 1" 1 "$RC7"
assert_contains "Test 7: sayı uyuşmazlığı hata" "$OUT7" "Scope A=32, bekleniyor"
echo ""

# --- Test 8: D-01 diff değişikliği (fail-closed) ----------------------------
echo "----- Test 8: D-01 değişikliği (non-zero bekleniyor) -----"
# D1 fixture'da tüm scope dosyaları mevcut; d01 değişikliği ekle
D8="$D1"
mkdir -p "$D8/docs/tasks"
printf 'mai01-d01-test\n' > "$D8/docs/tasks/mai01-d01-test-file.md"
git -C "$D8" add -A >/dev/null 2>&1
git -C "$D8" commit -q -m "add d01 file" >/dev/null 2>&1
COMMIT8_CHANGED="$(git -C "$D8" rev-parse HEAD)"
D8_SCRIPT="$D8/count_p0_inventory_test8.sh"
cp "$COUNT_SCRIPT" "$D8_SCRIPT"
chmod +x "$D8_SCRIPT"
OUT8=$(P0_BASE="$COMMIT1" bash "$D8_SCRIPT" "$COMMIT8_CHANGED" 2>&1) || RC8=$?
RC8=${RC8:-0}
assert_exit "Test 8: D-01 değişikliği → çıkış kodu 1" 1 "$RC8"
assert_contains "Test 8: D-01 değişiklik hata" "$OUT8" "D-01/D-01.1 degis"
echo ""

# --- Test 9: Repo kökü ve alt dizinden çağrı (iki de doğru repo kökünü bulur)-
echo "----- Test 9: Kök ve alt dizinden çağrı (iki de çıkış 0) -----"
OUT9A=$(P0_BASE="$COMMIT1" run_script_in_fixture "$D1" "$COMMIT1" 2>&1) || RC9A=$?
RC9A=${RC9A:-0}
D9_SUB="$D1/subdir"
mkdir -p "$D9_SUB"
cp "$COUNT_SCRIPT" "$D9_SUB/count_p0_inventory.sh"
chmod +x "$D9_SUB/count_p0_inventory.sh"
OUT9B=$(cd "$D9_SUB" && P0_BASE="$COMMIT1" bash count_p0_inventory.sh "$COMMIT1" 2>&1) || RC9B=$?
RC9B=${RC9B:-0}
assert_exit "Test 9a: kök dizinden çağrı → çıkış 0" 0 "$RC9A"
assert_exit "Test 9b: alt dizinden çağrı → çıkış 0" 0 "$RC9B"
echo ""

# --- Test 10: P0_BASE override geçersiz SHA (fail-closed) -------------------
echo "----- Test 10: P0_BASE geçersiz SHA (non-zero bekleniyor) -----"
OUT10=$(P0_BASE="invalid_base_sha" run_script_in_fixture "$D1" "$COMMIT1" 2>&1) || RC10=$?
RC10=${RC10:-0}
assert_exit "Test 10: P0_BASE geçersiz → çıkış kodu 1" 1 "$RC10"
assert_contains "Test 10: P0_BASE geçersiz hata" "$OUT10" "Geçersiz commit referansı"
echo ""

# --- Mutasyon testi 1: Tekrar kontrolünü devre dışı bırak ---------------------
echo "----- Mutasyon testi 1: Tekrar kontrolünü devre dışı bırak -----"
MUT1="$(make_fixture mut1)"
commit_files "$MUT1" "head" \
  docs/tasks/bc-saas-p0-a-internal-org-task.md \
  docs/tasks/bc-saas-plan-alignment-task.md \
  docs/architecture/business-center-saas-product-plan.md
COMMIT_MUT1="$(git -C "$MUT1" rev-parse HEAD)"
MUT1_SCRIPT="$MUT1/count_p0_inventory.sh"
cp "$COUNT_SCRIPT" "$MUT1_SCRIPT"
chmod +x "$MUT1_SCRIPT"
sed -i '/check_duplicates "/d' "$MUT1_SCRIPT"
sed -i '/docs\/tasks\/bc-saas-p0-a-internal-org-task.md/a docs/tasks/bc-saas-p0-a-internal-org-task.md' "$MUT1_SCRIPT"
OUT_MUT1=$(P0_BASE="$COMMIT_MUT1" bash "$MUT1_SCRIPT" "$COMMIT_MUT1" 2>&1) || RC_MUT1=$?
RC_MUT1=${RC_MUT1:-0}
TOTAL=$((TOTAL + 1))
if [ "$RC_MUT1" -ne 0 ]; then
  echo "PASS: Mutasyon 1 (tekrar kontrolü devre dışı) → betik FAIL verdi (kodu $RC_MUT1)"
  PASS=$((PASS + 1))
else
  echo "FAIL: Mutasyon 1 (tekrar kontrolü devre dışı) → betik BAŞARILI vermedi (kodu $RC_MUT1)"
  FAIL=$((FAIL + 1))
fi
echo ""

# --- Mutasyon testi 2: Kapsamlar arası tekrar kontrolünü devre dışı bırak -----
echo "----- Mutasyon testi 2: Kapsamlar arası tekrar kontrolünü devre dışı bırak -----"
MUT2="$(make_fixture mut2)"
commit_files "$MUT2" "head" \
  docs/tasks/bc-saas-p0-a-internal-org-task.md \
  docs/tasks/business-center-saas-task-register.md \
  docs/architecture/business-center-saas-product-plan.md
COMMIT_MUT2="$(git -C "$MUT2" rev-parse HEAD)"
MUT2_SCRIPT="$MUT2/count_p0_inventory.sh"
cp "$COUNT_SCRIPT" "$MUT2_SCRIPT"
chmod +x "$MUT2_SCRIPT"
sed -i '/check_cross_scope_duplicates "/d' "$MUT2_SCRIPT"
sed -i '/docs\/tasks\/business-center-saas-plan-alignment-task.md/i docs/tasks/bc-saas-p0-a-internal-org-task.md' "$MUT2_SCRIPT"
OUT_MUT2=$(P0_BASE="$COMMIT_MUT2" bash "$MUT2_SCRIPT" "$COMMIT_MUT2" 2>&1) || RC_MUT2=$?
RC_MUT2=${RC_MUT2:-0}
TOTAL=$((TOTAL + 1))
if [ "$RC_MUT2" -ne 0 ]; then
  echo "PASS: Mutasyon 2 (cross-scope tekrar kontrolü devre dışı) → betik FAIL verdi (kodu $RC_MUT2)"
  PASS=$((PASS + 1))
else
  echo "FAIL: Mutasyon 2 (cross-scope tekrar kontrolü devre dışı) → betik BAŞARILI vermedi (kodu $RC_MUT2)"
  FAIL=$((FAIL + 1))
fi
echo ""

# --- Mutasyon testi 3: Sayı kontrollerini devre dışı bırak --------------------
echo "----- Mutasyon testi 3: Sayı kontrollerini devre dışı bırak -----"
MUT3="$(make_fixture mut3)"
commit_files "$MUT3" "head" \
  docs/tasks/bc-saas-p0-a-internal-org-task.md \
  docs/tasks/bc-saas-plan-alignment-task.md \
  docs/architecture/business-center-saas-product-plan.md
COMMIT_MUT3="$(git -C "$MUT3" rev-parse HEAD)"
MUT3_SCRIPT="$MUT3/count_p0_inventory.sh"
cp "$COUNT_SCRIPT" "$MUT3_SCRIPT"
chmod +x "$MUT3_SCRIPT"
sed -i 's/EXPECT_A=32/EXPECT_A=999/' "$MUT3_SCRIPT"
OUT_MUT3=$(P0_BASE="$COMMIT_MUT3" bash "$MUT3_SCRIPT" "$COMMIT_MUT3" 2>&1) || RC_MUT3=$?
RC_MUT3=${RC_MUT3:-0}
TOTAL=$((TOTAL + 1))
if [ "$RC_MUT3" -ne 0 ]; then
  echo "PASS: Mutasyon 3 (sayı kontrolü devre dışı/yanlış) → betik FAIL verdi (kodu $RC_MUT3)"
  PASS=$((PASS + 1))
else
  echo "FAIL: Mutasyon 3 (sayı kontrolü devre dışı) → betik BAŞARILI vermedi (kodu $RC_MUT3)"
  FAIL=$((FAIL + 1))
fi
echo ""

# --- Mutasyon testi 4: D-01 korumasını devre dışı bırak -----------------------
echo "----- Mutasyon testi 4: D-01 korumasını devre dışı bırak -----"
MUT4="$(make_fixture mut4)"
commit_files "$MUT4" "head" \
  docs/tasks/bc-saas-p0-a-internal-org-task.md \
  docs/architecture/business-center-saas-product-plan.md
COMMIT_MUT4="$(git -C "$MUT4" rev-parse HEAD)"
mkdir -p "$MUT4/docs/tasks"
printf 'mai01-d01-test\n' > "$MUT4/docs/tasks/mai01-d01-changed.md"
git -C "$MUT4" add -A >/dev/null 2>&1
git -C "$MUT4" commit -q -m "add d01 file" >/dev/null 2>&1
COMMIT_MUT4_CHANGED="$(git -C "$MUT4" rev-parse HEAD)"
MUT4_SCRIPT="$MUT4/count_p0_inventory.sh"
cp "$COUNT_SCRIPT" "$MUT4_SCRIPT"
chmod +x "$MUT4_SCRIPT"
sed -i '/DIFF_D01=\$(echo "$DIFF_OUTPUT" | grep -E "mai01-d01"/,/exit 1/d' "$MUT4_SCRIPT"
OUT_MUT4=$(P0_BASE="$COMMIT_MUT4" bash "$MUT4_SCRIPT" "$COMMIT_MUT4_CHANGED" 2>&1) || RC_MUT4=$?
RC_MUT4=${RC_MUT4:-0}
TOTAL=$((TOTAL + 1))
if [ "$RC_MUT4" -ne 0 ]; then
  echo "PASS: Mutasyon 4 (D-01 koruma devre dışı) → betik FAIL verdi (kodu $RC_MUT4)"
  PASS=$((PASS + 1))
else
  echo "FAIL: Mutasyon 4 (D-01 koruma devre dışı) → betik BAŞARILI vermedi (kodu $RC_MUT4)"
  FAIL=$((FAIL + 1))
fi
echo ""

# --- Mutasyon testi 5: Üretim betiğini boz (syntax error) ---------------------
echo "----- Mutasyon testi 5: Üretim betiğini boz (syntax error) -----"
MUT5="$(make_fixture mut5)"
cp "$COUNT_SCRIPT" "$MUT5/count_p0_inventory.sh"
chmod +x "$MUT5/count_p0_inventory.sh"
echo "this is not valid bash syntax !!!" >> "$MUT5/count_p0_inventory.sh"
OUT_MUT5=$(bash "$MUT5/count_p0_inventory.sh" HEAD 2>&1) || RC_MUT5=$?
RC_MUT5=${RC_MUT5:-0}
TOTAL=$((TOTAL + 1))
if [ "$RC_MUT5" -ne 0 ]; then
  echo "PASS: Mutasyon 5 (betik bozulmuş) → betik FAIL verdi (kodu $RC_MUT5)"
  PASS=$((PASS + 1))
else
  echo "FAIL: Mutasyon 5 (betik bozulmuş) → betik BAŞARILI vermedi (kodu $RC_MUT5)"
  FAIL=$((FAIL + 1))
fi
echo ""

# --- Özet -------------------------------------------------------------------
echo "============================================================"
echo "Test Harness Özeti"
echo "Toplam: $TOTAL  Başarılı: $PASS  Başarısız: $FAIL"
echo "============================================================"
if [ "$FAIL" -gt 0 ]; then
  echo "SONUC: BAŞARISIZ"
  exit 1
else
  echo "SONUC: TÜM TESTLER BAŞARILI"
  exit 0
fi
