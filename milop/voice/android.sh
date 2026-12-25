#!/usr/bin/env bash
# Brings the library of the voice (sherpa-onnx, Apache-2.0: the version of files.go) for the phone. Android only lets an
# app load what came inside it, so this goes in the APK; what it knows of Spanish is downloaded.
#
#   voice/android.sh <folder for the result: arm64-v8a/*.so ...>      NDK, ABIS as in android/build.sh
set -euo pipefail
mkdir -p "$1" && out=$(cd "$1" && pwd)
: "${NDK:?}"
BIN=$(ls -d "$NDK"/toolchains/llvm/prebuilt/*/bin | head -1)
from=https://files.pythonhosted.org/packages
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
for abi in ${ABIS:-arm64-v8a x86_64}; do
  case $abi in
    arm64-v8a) at=81/bd/20952589f89451094a48935a8098dbf36eb252335f7023662c9bd2123c1c/sherpa_onnx_core-1.13.8-py3-none-android_24_arm64_v8a.whl sum=6bbde45a9f2efcc8647429cbb8e06718bfd4c2a55f831eb5482ffb5ab227af07 cpu=aarch64 ;;
    x86_64) at=be/56/85f4f0830a34e44ff09490db07fddc971dad718b0379ac493f4e615e5ee1/sherpa_onnx_core-1.13.8-py3-none-android_24_x86_64.whl sum=8ac9a05109105cd263ca16f09ffc7ec077979c95ddf185ff3d62b83dd929ce29 cpu=x86_64 ;;
  esac
  curl -sSfL --retry 4 -o "$tmp/$abi.zip" "$from/$at"
  echo "$sum  $tmp/$abi.zip" | sha256sum -c --quiet
  rm -rf "${out:?}/$abi" && mkdir -p "$out/$abi"
  unzip -jqo "$tmp/$abi.zip" '*/libonnxruntime.so' '*/libsherpa-onnx-c-api.so' -d "$out/$abi"
  cp "$BIN/../sysroot/usr/lib/$cpu-linux-android/libc++_shared.so" "$out/$abi/"
  "$BIN/llvm-strip" --strip-unneeded "$out/$abi"/*.so
done
ls -la "$out"/*
