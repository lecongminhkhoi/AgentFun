#!/bin/bash
# Đóng gói APK không cần Gradle. Cần JDK 21, Android platform và build-tools trong ../tools
#   tools/jdk          (thư mục Contents/Home của JDK)
#   tools/platform     (chứa android.jar)
#   tools/build-tools  (chứa aapt2, d8, zipalign, apksigner)
set -euo pipefail
cd "$(dirname "$0")"
TOOLS="$(cd .. && pwd)/tools"
export JAVA_HOME="${JAVA_HOME:-$TOOLS/jdk}"
export PATH="$JAVA_HOME/bin:$PATH"
JAR="$TOOLS/platform/android.jar"
BT="$TOOLS/build-tools"

for f in "$JAVA_HOME/bin/javac" "$JAR" "$BT/aapt2"; do
  [ -e "$f" ] || { echo "Thiếu công cụ: $f" >&2; exit 1; }
done

rm -rf out
mkdir -p out/classes out/dex

"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -A ../web -o out/unsigned.apk out/res.zip
javac -Xlint:-options -encoding utf-8 -source 11 -target 11 -classpath "$JAR" -d out/classes src/vn/rearpet/assistant/*.java
"$BT/d8" --release --lib "$JAR" --min-api 31 --output out/dex $(find out/classes -name '*.class')
(cd out/dex && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 out/unsigned.apk out/aligned.apk

# Khoá ký chỉ dùng để cài thử trên máy của bạn.
KEYSTORE="$TOOLS/debug.keystore"
[ -f "$KEYSTORE" ] || keytool -genkeypair -keystore "$KEYSTORE" -alias debug -keyalg RSA -keysize 2048 \
  -validity 10000 -storepass android -keypass android -dname "CN=Debug" >/dev/null 2>&1
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --out out/AgentFun.apk out/aligned.apk
"$BT/apksigner" verify out/AgentFun.apk
echo "Xong: $PWD/out/AgentFun.apk"
