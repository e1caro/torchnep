#!/usr/bin/env bash
# Builds the stand-in for WhatsApp, the home screen and the keyboard that the tests use:  double.sh <out.apk>   (same variables as ../build.sh)
set -euo pipefail
OUT=$(realpath -m "$1"); cd "$(dirname "$0")/double"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir "$T/c"
"$BUILD_TOOLS/aapt2" compile --dir res -o "$T/res.zip"
"$BUILD_TOOLS/aapt2" link "$T/res.zip" -o "$T/a.apk" -I "$ANDROID_JAR" --manifest AndroidManifest.xml --version-code 1 --version-name 1
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$ANDROID_JAR:$BUILD_TOOLS/core-lambda-stubs.jar" -d "$T/c" ./*.java
jar cf "$T/c.jar" -C "$T/c" .
"$BUILD_TOOLS/d8" --release --min-api 26 --lib "$ANDROID_JAR" --output "$T" "$T/c.jar"
(cd "$T" && zip -q a.apk classes.dex)
"$BUILD_TOOLS/zipalign" -f 4 "$T/a.apk" "$T/b.apk"
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" --ks-pass env:KEY_PASS --key-pass env:KEY_PASS --out "$OUT" "$T/b.apk"
rm -f "$OUT.idsig"
