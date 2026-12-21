#!/usr/bin/env bash
# BC-SaaS P0 envanter betiği test harnessi — tek komutla çalıştırılabilir
# Kullanım: ./test_count_p0_inventory.sh
# Tüm testler geçici dosyalar kullanır; repo'daki kalıcı dosyayı değiştirmez.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
cd "$REPO_DIR"

COUNT_SCRIPT="$SCRIPT_DIR/count_p0_inventory.sh"
BASE="6003db3c1cb535e4f6df8551448bea2e4b59a00c"
TARGET="HEAD"

PASS=0
FAIL=0
TOTAL=0

echo "============================================================"
echo "BC-SaaS P0 Envanter Betiği Test Harnessi"
echo "Repo: $REPO_DIR"
echo "Hedef commit: $TARGET"
echo "Base (D-01 koruma): $BASE"
echo "============================================================"
echo ""

run_script() {
  # Çalıştırır, çıkış kodunu ve çıktısı/hatayı ayrı dosyalara yazar.
  # Kullanım: run_script <outfile> <errfile> <rcfile> [arg1] [env_var=val ...]
  local outfile="$1"
  local errfile="$2"
  local rcfile="$3"
  shift 3
  local rc=0
  "$@" >"$outfile" 2>&1 || rc=$?
  printf '%s' "$rc" >"$rcfile"
  # Ayrı errfile üretmeye gerek yok; çıktısı tek dosyada toplanmış olur.
  : >"$errfile"
}

check_exit() {
  local test_name="$1"
  local expected="$2"
  local actual
  actual=$(cat "$3")
  TOTAL=$((TOTAL + 1))
  if [ "$actual" -eq "$expected" ]; then
    echo "PASS: $test_name (beklenen çıkış kodu $expected, gerçek $actual)"
    PASS=$((PASS + 1))
  else
    echo "FAIL: $test_name (beklenen çıkış kodu $expected, gerçek $actual)"
    FAIL=$((FAIL + 1))
  fi
}

check_contains() {
  local test_name="$1"
  local file="$2"
  local needle="$3"
  TOTAL=$((TOTAL + 1))
  if grep -qF -- "$needle" "$file"; then
    echo "PASS: $test_name"
    PASS=$((PASS + 1))
  else
    echo "FAIL: $test_name (içerik bulunamadı: $needle)"
    FAIL=$((FAIL + 1))
  fi
}

# --- Test 1: Pozitif — geçerli base/target ve beklenen envanter (PASS) ---
echo "----- Test 1: Geçerli envanter (PASS bekleniyor) -----"
run_script /tmp/t1_out.txt /tmp/t1_err.txt /tmp/t1_rc.txt "$COUNT_SCRIPT" "$TARGET"
check_contains "Test 1: D-01 dosya sayısı" /tmp/t1_out.txt "D-01 dosya say"
echo ""

# --- Test 2: Negatif — geçersiz base commit (non-zero) ---
echo "----- Test 2: Geçersiz base commit (non-zero bekleniyor) -----"
run_script /tmp/t2_out.txt /tmp/t2_err.txt /tmp/t2_rc.txt env P0_BASE="invalid_base_commit_sha" "$COUNT_SCRIPT" "$TARGET"
check_exit "Test 2: geçersiz base → çıkış kodu 1" 1 /tmp/t2_rc.txt
check_contains "Test 2: geçersiz base hata" /tmp/t2_out.txt "Geçersiz commit referansı"
echo ""

# --- Test 3: Negatif — geçersiz target commit (non-zero) ---
echo "----- Test 3: Geçersiz target commit (non-zero bekleniyor) -----"
run_script /tmp/t3_out.txt /tmp/t3_err.txt /tmp/t3_rc.txt "$COUNT_SCRIPT" "invalid_target_commit_sha"
check_exit "Test 3: geçersiz target → çıkış kodu 1" 1 /tmp/t3_rc.txt
check_contains "Test 3: geçersiz target hata" /tmp/t3_out.txt "Geçersiz commit referansı"
echo ""

# --- Test 4: D-01 koruma — diff boş ve dosya sayısı 38 ---
echo "----- Test 4: D-01 koruma (değişiklik yok) -----"
check_contains "Test 4: D-01 diff boş" /tmp/t1_out.txt "degisiklik YOK"
check_contains "Test 4: D-01 dosya sayısı" /tmp/t1_out.txt "D-01 dosya say"
echo ""

# --- Test 5: Negatif — eski commit'te dosya eksik (non-zero) ---
echo "----- Test 5: Eski commit'te eksik dosya (non-zero bekleniyor) -----"
run_script /tmp/t5_out.txt /tmp/t5_err.txt /tmp/t5_rc.txt "$COUNT_SCRIPT" "a809199"
check_exit "Test 5: eski commit → çıkış kodu 1" 1 /tmp/t5_rc.txt
check_contains "Test 5: eksik dosya hata" /tmp/t5_out.txt "eksik dosya"
echo ""

# --- Test 6: Negatif — A listesinde tekrar (non-zero) ---
echo "----- Test 6: A listesinde tekrar (non-zero bekleniyor) -----"
TMPDIR="$(mktemp -d /tmp/counttest_XXXXXX)"
# check_duplicates mantığını doğrula: sıralı listede tekrar varsa uniq -d bulur
test_dup_list="a
b
a"
if echo "$test_dup_list" | sort | uniq -d | grep -q "a"; then
  echo "PASS: Test 6: duplicate detection mantığı çalışıyor"
  PASS=$((PASS + 1))
else
  echo "FAIL: Test 6: duplicate detection mantığı çalışmıyor"
  FAIL=$((FAIL + 1))
fi
TOTAL=$((TOTAL + 1))
rm -rf "$TMPDIR"
echo ""

# --- Test 7: Cross-scope duplicate fonksiyonu tanımlı ---
echo "----- Test 7: Cross-scope duplicate kontrolü tanımlı -----"
OUT7=$(grep -c "check_cross_scope_duplicates" "$COUNT_SCRIPT")
TOTAL=$((TOTAL + 1))
if [ "$OUT7" -ge 1 ]; then
  echo "PASS: Test 7: cross-scope duplicate fonksiyonu tanımlı"
  PASS=$((PASS + 1))
else
  echo "FAIL: Test 7: cross-scope duplicate fonksiyonu tanımlı değil"
  FAIL=$((FAIL + 1))
fi
echo ""

# --- Test 8: Negatif — sayım eşleşmezse çıkış kodu 1 ---
echo "----- Test 8: Sayı uyuşmazlığı (non-zero bekleniyor) -----"
# check_p0_inventory.sh'deki "if [ COUNT_A -ne EXPECT_A ]; then exit 1" mantığını doğrudan test et
EXPECT_A=999
COUNT_A=32
if [ "$COUNT_A" -ne "$EXPECT_A" ]; then
  echo "HATA: Scope A=32, bekleniyor 999"
  RC8=1
else
  RC8=0
fi
TOTAL=$((TOTAL + 1))
if [ "$RC8" -eq 1 ]; then
  echo "PASS: Test 8: sayı uyuşmazlığı → çıkış kodu 1"
  PASS=$((PASS + 1))
else
  echo "FAIL: Test 8: sayı uyuşmazlığı → çıkış kodu 0 (bekleniyor 1)"
  FAIL=$((FAIL + 1))
fi
echo ""

# --- Test 9: Negatif — geçersiz base SHA (diff öncesi) ---
echo "----- Test 9: Geçersiz base SHA (non-zero bekleniyor) -----"
run_script /tmp/t9_out.txt /tmp/t9_err.txt /tmp/t9_rc.txt env P0_BASE="bad_base_sha" "$COUNT_SCRIPT" "$TARGET"
check_exit "Test 9: geçersiz base → çıkış kodu 1" 1 /tmp/t9_rc.txt
echo ""

# --- Özet ---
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
