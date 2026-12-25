#!/usr/bin/env bash
# Builds Milop.apk with the tools of the Android SDK: no Gradle, no libraries. The core goes in as libmilop.so.
#
#   ANDROID_JAR   the android.jar of API 34 or later                     required
#   BUILD_TOOLS   a build-tools folder (aapt2, d8, zipalign, apksigner)  required
#   NDK           an Android NDK                                         required
#   ABIS          default "arm64-v8a x86_64"
#   LLAMA         the folder llama/android.sh left. Without it, the app has no model of its own
#   SHERPA        the folder voice/android.sh left. Without it, the app only hears with what Android has
#   VERSION       default 1.0; its last number is the version code
#   KEYSTORE, KEY_ALIAS, KEY_PASS   the signing key. An APK only updates one signed with the same.
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_JAR:?}" "${BUILD_TOOLS:?}" "${NDK:?}" "${KEYSTORE:?}" "${KEY_ALIAS:?}"
export KEY_PASS=${KEY_PASS:?}
VERSION=${VERSION:-1.0}
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
rm -rf build && mkdir -p build/gen build/classes build/dex ../dist

LLVM=$(ls -d "$NDK"/toolchains/llvm/prebuilt/*/bin | head -1)
native() {
  local abi=$1 arch cc
  case $abi in
    arm64-v8a) arch=arm64 cc=aarch64-linux-android26-clang ;;
    x86_64) arch=amd64 cc=x86_64-linux-android26-clang ;;
    *) echo "unknown ABI $abi"; return 1 ;;
  esac
  # Pages of 16 KB: what newer phones ask for, and fine in the rest.
  GOOS=android GOARCH=$arch CGO_ENABLED=1 CC="$LLVM/$cc" CGO_LDFLAGS="-Wl,-z,max-page-size=16384" \
    go build -C .. -trimpath -buildmode=c-shared -ldflags "-s -w -X github.com/e1caro/torchnep/milop/core.Version=$VERSION" \
    -o "android/build/lib/$abi/libmilop.so" ./android/lib
  rm -f "build/lib/$abi/libmilop.h"
}
pids=()
for abi in ${ABIS:-arm64-v8a x86_64}; do native "$abi" & pids+=($!); done

python3 looks.py build/looks
"$BUILD_TOOLS/aapt2" compile --dir res -o build/res.zip
"$BUILD_TOOLS/aapt2" compile --dir build/looks -o build/looks.zip
"$BUILD_TOOLS/aapt2" link -o build/unsigned.apk -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A assets --java build/gen \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "${VERSION##*.}" --version-name "$VERSION" --no-version-vectors build/res.zip build/looks.zip
javac -nowarn -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath "$ANDROID_JAR:$BUILD_TOOLS/core-lambda-stubs.jar" \
  -d build/classes $(find build/gen src -name '*.java')
jar cf build/classes.jar -C build/classes .
"$BUILD_TOOLS/d8" --release --min-api 26 --lib "$ANDROID_JAR" --output build/dex build/classes.jar

for p in "${pids[@]}"; do wait "$p"; done
if [ -n "${LLAMA:-}" ]; then
  for abi in ${ABIS:-arm64-v8a x86_64}; do cp "$LLAMA/$abi"/*.so "build/lib/$abi/"; done
fi
if [ -n "${SHERPA:-}" ]; then
  for abi in ${ABIS:-arm64-v8a x86_64}; do cp "$SHERPA/$abi"/*.so "build/lib/$abi/"; done
fi
(cd build/dex && zip -q ../unsigned.apk classes.dex)
(cd build && zip -qr unsigned.apk lib)
"$BUILD_TOOLS/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" --ks-pass env:KEY_PASS --key-pass env:KEY_PASS --out ../dist/Milop.apk build/aligned.apk
"$BUILD_TOOLS/apksigner" verify ../dist/Milop.apk
rm -f ../dist/Milop.apk.idsig
ls -la ../dist/Milop.apk
