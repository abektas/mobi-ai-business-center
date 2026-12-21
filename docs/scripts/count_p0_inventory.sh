#!/usr/bin/env bash
set -euo pipefail
# BC-SaaS P0 envanter sayımı — fail-closed, tekrarlanabilir, kapsam açık
# Kullanım: ./count_p0_inventory.sh [commit]
# Yeri: repo’nun herhangi bir alt dizininden calistirilir; REPO_DIR otomatik cozulur.
COMMIT="${1:-HEAD}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
cd "$REPO_DIR"

BASE="${P0_BASE:-6003db3c1cb535e4f6df8551448bea2e4b59a00c}"
EXPECT_A=32
EXPECT_B=5
EXPECT_C=21
EXPECT_D01=38
EXPECT_TOTAL=$((EXPECT_A + EXPECT_B + EXPECT_C))

echo "============================================================"
echo "BC-SaaS P0 Envanter Sayımı — commit: $COMMIT"
echo "Repo: $REPO_DIR"
echo "Base (D-01 koruma): $BASE"
echo "============================================================"
echo ""

# --- 2. Commit referanslarını doğrula (fail-closed) ---
validate_ref() {
  local ref="$1"
  if ! git cat-file -e "${ref}^{commit}" 2>/dev/null; then
    echo "HATA: Geçersiz commit referansı: $ref" >&2
    exit 1
  fi
}
validate_ref "$BASE"
validate_ref "$COMMIT"

# =====================================================================
# KAPSAM A — P0–P5 is gorev dosyalari (32)
# =====================================================================
echo "----- Scope A: P0-P5 is gorev dosyalari ($EXPECT_A) -----"
SCOPE_A=$(cat <<'EOF'
docs/tasks/bc-saas-p0-a-internal-org-task.md
docs/tasks/bc-saas-p0-b-crm-agent-task.md
docs/tasks/bc-saas-p0-c-two-zone-console-task.md
docs/tasks/bc-saas-p0-core-alignment-task.md
docs/tasks/bc-saas-p1-core-saas-1-identity-task.md
docs/tasks/bc-saas-p1-core-saas-2-tenant-isolation-test-task.md
docs/tasks/bc-saas-p1-core-saas-3-onboarding-task.md
docs/tasks/bc-saas-p1-core-saas-4-env-separation-task.md
docs/tasks/bc-saas-p1-core-saas-5-schema-test-task.md
docs/tasks/bc-saas-p2-customer-connection-1-enrollment-task.md
docs/tasks/bc-saas-p2-customer-connection-2-telemetry-task.md
docs/tasks/bc-saas-p2-customer-connection-3-task-events-task.md
docs/tasks/bc-saas-p2-customer-connection-4-reconnect-task.md
docs/tasks/bc-saas-p3-customer-workspace-1-task-queue-task.md
docs/tasks/bc-saas-p3-customer-workspace-2-cancel-task.md
docs/tasks/bc-saas-p3-customer-workspace-3-workflow-view-task.md
docs/tasks/bc-saas-p3-customer-workspace-4-approval-audit-task.md
docs/tasks/bc-saas-p3-customer-workspace-5-cost-notifications-task.md
docs/tasks/bc-saas-p4-mobi-ai-operations-1-catalog-task.md
docs/tasks/bc-saas-p4-mobi-ai-operations-2-service-request-task.md
docs/tasks/bc-saas-p4-mobi-ai-operations-3-provisioning-task.md
docs/tasks/bc-saas-p4-mobi-ai-operations-4-reports-task.md
docs/tasks/bc-saas-p5-production-hardening-1-security-review-task.md
docs/tasks/bc-saas-p5-production-hardening-2-backup-dr-task.md
docs/tasks/bc-saas-p5-production-hardening-3-export-delete-task.md
docs/tasks/bc-saas-p5-production-hardening-4-accessibility-task.md
docs/tasks/business-center-saas-p0-d-mai01-workers-integration-task.md
docs/tasks/business-center-saas-p0-e-internal-hermes-operating-model-task.md
docs/tasks/business-center-saas-p0-f-customer-relations-agent-contract-task.md
docs/tasks/business-center-saas-p0-g-two-zone-saas-identity-and-adr-resolution-task.md
docs/tasks/business-center-saas-p0-h-integrated-readiness-and-independent-review-task.md
docs/tasks/tenant-office-digital-workforce-visual-task.md
EOF
)

# --- 5. Yinelenen yol taramasi (hiçbir listede tekrar yok) ---
check_duplicates() {
  local name="$1"
  local list="$2"
  local dups
  dups=$(echo "$list" | sort | uniq -d)
  if [ -n "$dups" ]; then
    echo "HATA: $name listesinde yinelenen yol(lar):" >&2
    echo "$dups" >&2
    exit 1
  fi
}
check_duplicates "Scope A" "$SCOPE_A"

# --- 4. Her yolun committe oldugunu dogrula ---
verify_paths() {
  local name="$1"
  local list="$2"
  local count=0
  local missing=()
  while IFS= read -r f; do
    [ -z "$f" ] && continue
    if git cat-file -e "${COMMIT}:${f}" 2>/dev/null; then
      count=$((count + 1))
    else
      missing+=("$f")
    fi
  done <<< "$list"
  if [ ${#missing[@]} -gt 0 ]; then
    echo "HATA: $name listesinde eksik dosya(lar) commit'te:" >&2
    printf '  %s\n' "${missing[@]}" >&2
    exit 1
  fi
  echo "$count"
}

echo "$SCOPE_A"
COUNT_A=$(verify_paths "Scope A" "$SCOPE_A")
if [ "$COUNT_A" -ne "$EXPECT_A" ]; then
  echo "HATA: Scope A=$COUNT_A, bekleniyor $EXPECT_A" >&2
  exit 1
fi
echo ""
echo "Scope A sayisi: $COUNT_A (OK)"
echo ""

# =====================================================================
# KAPSAM B — koordinasyon dosyalari (5)
# =====================================================================
echo "----- Scope B: koordinasyon dosyalari ($EXPECT_B) -----"
SCOPE_B=$(cat <<'EOF'
docs/tasks/business-center-saas-plan-alignment-task.md
docs/tasks/business-center-saas-p0-gap-closure-hermes-task.md
docs/tasks/business-center-saas-p0-reconciliation-and-independent-review-task.md
docs/tasks/business-center-saas-task-register.md
docs/tasks/business-center-saas-p0-independent-review-request.md
EOF
)

check_duplicates "Scope B" "$SCOPE_B"

echo "$SCOPE_B"
COUNT_B=0
for f in $SCOPE_B; do
  if git cat-file -e "${COMMIT}:${f}" 2>/dev/null; then
    echo "VAR   $f"
    COUNT_B=$((COUNT_B + 1))
  else
    echo "YOK   $f"
  fi
done
if [ "$COUNT_B" -ne "$EXPECT_B" ]; then
  echo "HATA: Scope B=$COUNT_B, bekleniyor $EXPECT_B" >&2
  exit 1
fi
echo ""
echo "Scope B sayisi: $COUNT_B (OK)"
echo ""

# =====================================================================
# KAPSAM C — BC-SaaS mimari belgeleri (21)
# =====================================================================
echo "----- Scope C: BC-SaaS mimari belgeleri ($EXPECT_C) -----"
SCOPE_C=$(cat <<'EOF'
docs/architecture/business-center-saas-product-plan.md
docs/architecture/business-center-saas-alignment-report.md
docs/architecture/business-center-saas-p0-integrated-readiness-review.md
docs/architecture/business-center-saas-p0-progress-report.md
docs/architecture/business-center-saas-p0-self-consistency-audit.md
docs/architecture/business-center-saas-file-inventory-reconciliation.md
docs/architecture/business-center-identity-and-session-model.md
docs/architecture/business-center-identity-options-and-adr-resolution.md
docs/architecture/business-center-two-zone-access-model.md
docs/architecture/customer-data-retention-and-communication-permissions.md
docs/architecture/customer-relations-agent-contract.md
docs/architecture/customer-relations-memory-and-data-boundary.md
docs/architecture/customer-request-lifecycle.md
docs/architecture/mai01-workers-business-center-integration.md
docs/architecture/mai01-workers-signed-command-and-approval-protocol.md
docs/architecture/mai01-workers-source-provenance-audit.md
docs/architecture/mobi-ai-internal-hermes-operating-model.md
docs/architecture/mobi-ai-internal-hermes-permission-and-operating-matrix.md
docs/architecture/mobi-ai-management-console-spec.md
docs/architecture/tenant-office-digital-workforce-visual-concept.md
docs/architecture/business-center-saas-p0-cross-audit-findings.md
EOF
)

check_duplicates "Scope C" "$SCOPE_C"

# --- Cross-scope duplicate detection (A ∩ B, A ∩ C, B ∩ C must be empty) ---
check_cross_scope_duplicates() {
  local list1="$1"
  local list2="$2"
  local overlap
  overlap=$(comm -12 <(echo "$list1" | sort -u) <(echo "$list2" | sort -u))
  if [ -n "$overlap" ]; then
    echo "HATA: Kapsamlar arasi tekrarli yol(lar) (cift sayim riski):" >&2
    echo "$overlap" >&2
    exit 1
  fi
}
check_cross_scope_duplicates "$SCOPE_A" "$SCOPE_B"
check_cross_scope_duplicates "$SCOPE_A" "$SCOPE_C"
check_cross_scope_duplicates "$SCOPE_B" "$SCOPE_C"

echo "$SCOPE_C"
COUNT_C=0
for f in $SCOPE_C; do
  if git cat-file -e "${COMMIT}:${f}" 2>/dev/null; then
    echo "VAR   $f"
    COUNT_C=$((COUNT_C + 1))
  else
    echo "YOK   $f"
  fi
done
if [ "$COUNT_C" -ne "$EXPECT_C" ]; then
  echo "HATA: Scope C=$COUNT_C, bekleniyor $EXPECT_C" >&2
  exit 1
fi
echo ""
echo "Scope C sayisi: $COUNT_C (OK)"
echo ""

# --- 4b. Kapsam dışı dosyaları raporla (docs/tasks/ ve docs/architecture/) ---
echo "----- Kapsam dışı dosyalar (docs/tasks/ ve docs/architecture/) -----"
ALL_FILES=$(git ls-tree -r --name-only "$COMMIT" docs/tasks/ docs/architecture/ | sort -u)
IN_SCOPE=$(echo "$SCOPE_A $SCOPE_B $SCOPE_C" | tr ' ' '\n' | sort -u)
OUT_OF_SCOPE=$(comm -23 <(echo "$ALL_FILES") <(echo "$IN_SCOPE"))
if [ -z "$OUT_OF_SCOPE" ]; then
  echo "(yok — tum dosya kapsami icinde)"
else
  echo "$OUT_OF_SCOPE"
fi
echo ""

# --- Toplam ---
TOTAL=$((COUNT_A + COUNT_B + COUNT_C))
echo "============================================================"
echo "SONUC: A=$COUNT_A  B=$COUNT_B  C=$COUNT_C  A+B+C=$TOTAL"
echo "============================================================"
if [ "$TOTAL" -ne "$EXPECT_TOTAL" ]; then
  echo "HATA: toplam $TOTAL, bekleniyor $EXPECT_TOTAL" >&2
  exit 1
fi
echo "Toplam $EXPECT_TOTAL ile uyusuyor."
echo ""

# =====================================================================
# 6. Regex aciklamasi (dinamik, secilen committe hesaplanan)
# =====================================================================
echo "----- '35 regex' ifadesinin aciklamasi -----"
REGEX_PATTERN="bc-saas-p[0-5]|business-center-saas-p[0-5]-|tenant-office-digital-workforce-visual-task"
echo "Kullanilan regex: $REGEX_PATTERN"
echo ""
REGEX_A=$(git ls-tree -r --name-only "$COMMIT" docs/tasks/ \
  | grep -E "$REGEX_PATTERN" \
  | sort)
REGEX_COUNT=$(echo "$REGEX_A" | wc -l)
echo "Regex eslesme sayisi: $REGEX_COUNT"
echo ""
echo "Eslesen dosyalara dagilim:"
REGEX_IN_A=$(echo "$REGEX_A" | grep -Fxf <(echo "$SCOPE_A") | wc -l)
REGEX_IN_B=$(echo "$REGEX_A" | grep -E "p0-gap-closure|p0-reconciliation|p0-independent-review|p0-final-evidence|plan-alignment|task-register" | wc -l)
echo "  - Scope A (gorev dosyalari): $REGEX_IN_A"
echo "  - Scope B (koordinasyon dosyalari): $REGEX_IN_B"
echo "  - Kapsam disi: $((REGEX_COUNT - REGEX_IN_A - REGEX_IN_B))"
echo ""
echo "Sonuc: regex sayisi ana envanter sayimi icin KULLANILMAZ."
echo "       Regex $REGEX_COUNT = $REGEX_IN_A (A) + $REGEX_IN_B (B) + kapsam disi."
echo "       Dogru sayim: acik liste A=$EXPECT_A, B=$EXPECT_B, C=$EXPECT_C, toplam $EXPECT_TOTAL."
echo ""

# =====================================================================
# 7. D-01 / D-01.1 diff kontrolu (fail-closed, || true yok)
# =====================================================================
echo "============================================================"
echo "D-01 / D-01.1 diff kontrolu: $BASE..$COMMIT"
echo "============================================================"

# Diff cikisini once degiskene al; hata kodu masalanmaz (|| true yok)
DIFF_OUTPUT=$(git diff --name-only "$BASE" "$COMMIT" 2>&1) || {
  echo "HATA: git diff komutu basarisiz oldu: $BASE..$COMMIT" >&2
  exit 1
}

DIFF_D01=$(echo "$DIFF_OUTPUT" | grep -E "mai01-d01" || true)
if [ -n "$DIFF_D01" ]; then
  echo "HATA: D-01/D-01.1 degisiklik tespit edildi:" >&2
  echo "$DIFF_D01" >&2
  exit 1
fi
echo "SONUC: $BASE..$COMMIT araliginda D-01/D-01.1 degisiklik YOK."
echo ""

DIFF_ALL=$(echo "$DIFF_OUTPUT")
echo "Degisen tum yollar:"
echo "$DIFF_ALL"
echo ""

D01_TOTAL=$(git ls-tree -r --name-only "$COMMIT" | grep -c "mai01-d01" || true)
if [ "$D01_TOTAL" -ne "$EXPECT_D01" ]; then
  echo "HATA: D-01 dosya sayisi $D01_TOTAL, bekleniyor $EXPECT_D01" >&2
  exit 1
fi
echo "D-01 dosya sayisi: $D01_TOTAL (OK, degismedi)"

echo ""
echo "============================================================"
echo "DOGRULAMA TAMAMLANDI."
echo "============================================================"
