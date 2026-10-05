#!/usr/bin/env bash
# Builds LuLearn.aab (Google Play) and LuLearn.apk (install on a phone) WITHOUT the Android SDK.
# Needs: Java 17+ (javac, jarsigner), curl, zip, unzip.
# Downloads: android.jar (API 34), bundletool (contains aapt2) and D8 (R8).
#
# Signing: create keystore.properties in the project root:
#   storeFile=/path/to/lulearn-upload.jks
#   storePassword=...
#   keyAlias=lulearn
#   keyPassword=...
# If it is missing, a throwaway debug key is generated (fine for testing, not for Google Play).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${OUT:-$ROOT/build/manual}"
TOOLS="${TOOLS:-$ROOT/build/tools}"
SRC="$ROOT/app/src/main"
# The aapt2 shipped inside bundletool cannot read the API 35 framework resources, so we compile
# against API 34 while still targeting API 35 (the target is what Google Play checks).
COMPILE_API=34
TARGET_API=35
MIN_SDK=24
BUNDLETOOL_VER=1.17.2
R8_VER=8.5.35

VERSION_CODE="$(sed -n 's/.*versionCode *= *\([0-9]*\).*/\1/p' "$ROOT/app/build.gradle.kts" | head -1)"
VERSION_NAME="$(sed -n 's/.*versionName *= *"\([^"]*\)".*/\1/p' "$ROOT/app/build.gradle.kts" | head -1)"
PACKAGE="$(sed -n 's/.*applicationId *= *"\([^"]*\)".*/\1/p' "$ROOT/app/build.gradle.kts" | head -1)"

mkdir -p "$TOOLS" "$OUT"
fetch() { [ -s "$2" ] || curl -fsSL --retry 3 -o "$2" "$1"; }
fetch "https://raw.githubusercontent.com/Sable/android-platforms/master/android-$COMPILE_API/android.jar" "$TOOLS/android-$COMPILE_API.jar"
fetch "https://github.com/google/bundletool/releases/download/$BUNDLETOOL_VER/bundletool-all-$BUNDLETOOL_VER.jar" "$TOOLS/bundletool.jar"
fetch "https://storage.googleapis.com/r8-releases/raw/$R8_VER/r8lib.jar" "$TOOLS/r8.jar"
if [ ! -x "$TOOLS/aapt2" ]; then
  case "$(uname -s)" in Darwin) A=macos/aapt2 ;; *) A=linux/aapt2 ;; esac
  unzip -o -q -j "$TOOLS/bundletool.jar" "$A" -d "$TOOLS" && chmod +x "$TOOLS/aapt2"
fi
ANDROID_JAR="$TOOLS/android-$COMPILE_API.jar"
AAPT2="$TOOLS/aapt2"
BT="java -jar $TOOLS/bundletool.jar"

# ---- signing key ----
if [ -f "$ROOT/keystore.properties" ]; then
  prop() { sed -n "s/^$1=//p" "$ROOT/keystore.properties" | tr -d '\r'; }
  KS="$(prop storeFile)"; KS_PASS="$(prop storePassword)"; KEY_ALIAS="$(prop keyAlias)"; KEY_PASS="$(prop keyPassword)"
  case "$KS" in /*) ;; *) KS="$ROOT/$KS" ;; esac
else
  echo "!! keystore.properties not found - signing with a temporary debug key"
  KS="$TOOLS/debug.jks"; KS_PASS=android; KEY_ALIAS=androiddebugkey; KEY_PASS=android
  [ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -storepass android -keypass android -alias androiddebugkey \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null 2>&1
fi

rm -rf "$OUT/tmp"; mkdir -p "$OUT/tmp"
T="$OUT/tmp"

# ---- 1. manifest with package + sdk versions (what Gradle's manifest merger would add) ----
sed "s|<manifest xmlns:android=\"http://schemas.android.com/apk/res/android\">|<manifest xmlns:android=\"http://schemas.android.com/apk/res/android\" package=\"$PACKAGE\">|" \
  "$SRC/AndroidManifest.xml" > "$T/AndroidManifest.xml"

# ---- 2. resources ----
"$AAPT2" compile --dir "$SRC/res" -o "$T/res.zip"
mkdir -p "$T/gen"
"$AAPT2" link --proto-format -o "$T/base.apk" -I "$ANDROID_JAR" --manifest "$T/AndroidManifest.xml" \
  --min-sdk-version $MIN_SDK --target-sdk-version $TARGET_API --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  --java "$T/gen" -A "$SRC/assets" --auto-add-overlay "$T/res.zip"

# ---- 3. java -> dex ----
mkdir -p "$T/classes" "$T/dex"
find "$SRC/java" "$T/gen" -name '*.java' > "$T/sources.txt"
javac -nowarn -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath "$ANDROID_JAR" -d "$T/classes" @"$T/sources.txt"
java -cp "$TOOLS/r8.jar" com.android.tools.r8.D8 --release --min-api $MIN_SDK --lib "$ANDROID_JAR" --output "$T/dex" \
  $(find "$T/classes" -name '*.class')

# ---- 4. app bundle module ----
mkdir -p "$T/module"
(cd "$T/module" && unzip -q "$T/base.apk" && mkdir -p manifest dex && mv AndroidManifest.xml manifest/ && cp "$T/dex/classes.dex" dex/)
(cd "$T/module" && zip -q -r -X "$T/base.zip" .)

rm -f "$OUT/LuLearn.aab" "$OUT/LuLearn.apk" "$T/LuLearn.apks"
$BT build-bundle --modules="$T/base.zip" --output="$OUT/LuLearn.aab"
jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$KS" -storepass "$KS_PASS" -keypass "$KEY_PASS" \
  "$OUT/LuLearn.aab" "$KEY_ALIAS" >/dev/null

# ---- 5. installable universal APK ----
$BT build-apks --bundle="$OUT/LuLearn.aab" --output="$T/LuLearn.apks" --mode=universal \
  --ks="$KS" --ks-pass="pass:$KS_PASS" --ks-key-alias="$KEY_ALIAS" --key-pass="pass:$KEY_PASS"
unzip -q -o "$T/LuLearn.apks" universal.apk -d "$T"
mv "$T/universal.apk" "$OUT/LuLearn.apk"

$BT validate --bundle="$OUT/LuLearn.aab" >/dev/null
echo "Built:"
ls -la "$OUT/LuLearn.aab" "$OUT/LuLearn.apk"
