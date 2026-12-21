#!/usr/bin/env bash
set -euo pipefail
# BC-SaaS P0 envanter sayımı — tekrarlanabilir, kapsam açık, dosya listesi bazlı
# Kullanım: ./count_p0_inventory.sh [commit]
# Yeri: repo’nun herhangi bir alt dizininden calistirilir; REPO_DIR otomatik cozulur.
COMMIT="${1:-HEAD}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
cd "$REPO_DIR"

echo "============================================================"
echo "BC-SaaS P0 Envanter Sayımı — commit: $COMMIT"
echo "Repo: $REPO_DIR"
echo "Yöntem: açık dosya listeleri (regex dosya sayısı değil)"
echo "============================================================"
echo ""

EXPECT_A=32
EXPECT_B=5
EXPECT_C=21
EXPECT_D01=38

# =====================================================================
# KAPSAM A — P0–P5 is gorev dosyalari (32)
# Gercek is gorevleri; koordinasyon dosyalari HARIC.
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

echo "$SCOPE_A"
COUNT_A=0
for f in $SCOPE_A; do
  if git cat-file -e "$COMMIT:$f" 2>/dev/null; then
    COUNT_A=$((COUNT_A + 1))
  else
    echo "HATA: Scope A dosyasi yok commit'te: $f" >&2
    exit 1
  fi
done
if [ "$COUNT_A" -ne "$EXPECT_A" ]; then
  echo "HATA: Scope A=$COUNT_A, bekleniyor $EXPECT_A" >&2
  exit 1
fi
echo ""
echo "Scope A sayisi: $COUNT_A (OK)"
echo ""

# =====================================================================
# KAPSAM B — koordinasyon dosyalari (5)
# Ayni yollarla listelenir; isim kalipiyla sayilmaz.
# final-evidence-verification-task.md bu dogrulama aracidir, envantere dahil degil.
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

echo "$SCOPE_B"
COUNT_B=0
for f in $SCOPE_B; do
  if git cat-file -e "$COMMIT:$f" 2>/dev/null; then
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

echo "$SCOPE_C"
COUNT_C=0
for f in $SCOPE_C; do
  if git cat-file -e "$COMMIT:$f" 2>/dev/null; then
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

# =====================================================================
# TOPLAM
# =====================================================================
TOTAL=$((COUNT_A + COUNT_B + COUNT_C))
EXPECT_TOTAL=$((EXPECT_A + EXPECT_B + EXPECT_C))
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
# 35 REGEX ACIKLAMASI
# =====================================================================
echo "----- '35 regex' ifadesinin aciklamasi -----"
echo "Kullanilan regex: bc-saas-p[0-5]|business-center-saas-p[0-5]-|tenant-office-digital-workforce-visual-task"
echo ""
echo "Bu regex Scope A'daki $EXPECT_A gorev dosyasina EK olarak, isiminde 'p0-'"
echo "veya 'p1-'... 'p5-' iceren koordinasyon dosyalari da yakalar."
REGEX_A=$(git ls-tree -r --name-only "$COMMIT" docs/tasks/ \
  | grep -E "bc-saas-p[0-5]|business-center-saas-p[0-5]-|tenant-office-digital-workforce-visual-task" \
  | sort)
REGEX_COUNT=$(echo "$REGEX_A" | wc -l)
echo "Regex eslesme sayisi: $REGEX_COUNT"
echo ""
echo "Regex'in Scope B'ye sizdirkan dosyalari yakaladigi icin buyuk:"
echo "  1. business-center-saas-p0-gap-closure-hermes-task.md            (koordinasyon)"
echo "  2. business-center-saas-p0-reconciliation-and-independent-review-task.md  (koordinasyon)"
echo "  3. business-center-saas-p0-independent-review-request.md          (koordinasyon)"
echo "  4. business-center-saas-p0-final-evidence-verification-task.md   (bu dogrulama aracı)"
echo ""
echo "Islem: $REGEX_COUNT regex - 4 koordinasyon dosyasi = $((REGEX_COUNT - 4)) = Scope A ($EXPECT_A)"
echo ""
echo "Onceki '35' (commit 24170b1): final-evidence-verification-task.md"
echo "henuz yoktu, bu yuzden regex 32 + 3 koordinasyon = 35 verebildi."
echo "Su anki HEAD'de o dosya eklendigi icin regex 36 olur."
echo ""
echo "Sonuc: '35 = 32 A + 3 B' ifadesi commit 24170b1'de dogrudur ama;"
echo "       'B' ifadesi yanliddir (regex 3 Scope B dosyasini yakaladi, 5'ini degil)."
echo "       Dogru sayim: acik liste A=$EXPECT_A, B=$EXPECT_B, C=$EXPECT_C, toplam $EXPECT_TOTAL."
echo ""

# =====================================================================
# D-01 / D-01.1 diff kontrolu: 6003db3..COMMIT
# =====================================================================
BASE="6003db3c1cb535e4f6df8551448bea2e4b59a00c"
echo "============================================================"
echo "D-01 / D-01.1 diff kontrolu: $BASE..$COMMIT"
echo "============================================================"
DIFF_D01=$(git diff --name-only "$BASE" "$COMMIT" | grep -E "mai01-d01" || true)
if [ -z "$DIFF_D01" ]; then
  echo "SONUC: bos — $BASE..$COMMIT araliginda D-01/D-01.1 degisiklik YOK."
else
  echo "UYARI: D-01 degisiklik var: $DIFF_D01" >&2
  exit 1
fi

DIFF_ALL=$(git diff --name-only "$BASE" "$COMMIT")
echo ""
echo "$BASE..$COMMIT degisen tum yollar:"
echo "$DIFF_ALL"
echo ""

D01_TOTAL=$(git ls-tree -r --name-only "$COMMIT" | grep -c "mai01-d01" || true)
if [ "$D01_TOTAL" -ne "$EXPECT_D01" ]; then
  echo "HATA: D-01 dosya sayisi $D01_TOTAL, bekleniyor $EXPECT_D01" >&2
  exit 1
fi
echo "D-01 dosya sayisi HEAD'te: $D01_TOTAL (OK, degismedi)"

echo ""
echo "============================================================"
echo "DOGRULAMA TAMAMLANDI."
echo "============================================================"
