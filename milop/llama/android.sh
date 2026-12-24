#!/usr/bin/env bash
# Builds the engine of the language models (llama.cpp, MIT) for the phone: llama.cpp's own server, which the app runs as a
# program apart. Android only lets an app run what came inside it, so this goes in the APK; the models are downloaded.
#
#   llama/android.sh <folder of llama.cpp, at the version of VERSION> <folder for the result: arm64-v8a/*.so ...>
#   NDK, ABIS as in android/build.sh
set -euo pipefail
src=$(cd "$1" && pwd) && mkdir -p "$2" && out=$(cd "$2" && pwd)
: "${NDK:?}"
STRIP=$(ls "$NDK"/toolchains/llvm/prebuilt/*/bin/llvm-strip | head -1)
for abi in ${ABIS:-arm64-v8a x86_64}; do
  case $abi in
    # One copy of the slow part for each generation of processors: it takes the one that suits the phone.
    arm64-v8a) more="-DGGML_BACKEND_DL=ON -DGGML_CPU_ALL_VARIANTS=ON" ;;
    # Only for emulators and a few laptops.
    x86_64) more="-DGGML_BACKEND_DL=ON -DGGML_SSE42=ON -DGGML_AVX=OFF -DGGML_AVX2=OFF -DGGML_BMI2=OFF -DGGML_FMA=OFF -DGGML_F16C=OFF" ;;
  esac
  work=$src/build-milop-$abi
  cmake -S "$src" -B "$work" -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_TOOLCHAIN_FILE="$NDK/build/cmake/android.toolchain.cmake" -DANDROID_ABI="$abi" -DANDROID_PLATFORM=android-28 \
    -DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON -DBUILD_SHARED_LIBS=ON -DGGML_NATIVE=OFF -DGGML_OPENMP=OFF $more \
    -DLLAMA_OPENSSL=OFF -DLLAMA_BUILD_TESTS=OFF -DLLAMA_BUILD_EXAMPLES=OFF -DLLAMA_BUILD_APP=OFF -DLLAMA_BUILD_UI=OFF -DLLAMA_USE_PREBUILT_UI=OFF -DLLAMA_CONNECT=OFF \
    -DCMAKE_C_FLAGS_RELEASE="-O3 -DNDEBUG" -DCMAKE_CXX_FLAGS_RELEASE="-O3 -DNDEBUG" > "$work.log" 2>&1 || { tail -30 "$work.log"; exit 1; }
  targets=llama-server
  # what it loads by itself when it starts, which nothing else asks for
  if [ $abi = arm64-v8a ]; then targets="$targets $(ninja -C "$work" -t targets all | grep -o '^ggml-cpu-android[a-z0-9_.]*' | sort -u | tr '\n' ' ')"; else targets="$targets ggml-cpu"; fi
  ninja -C "$work" $targets | tail -2
  rm -rf "${out:?}/$abi" && mkdir -p "$out/$abi"
  cp "$work"/bin/*.so "$out/$abi/"
  cp "$work/bin/llama-server" "$out/$abi/libllama-server.so" # only what is called like a library is unpacked
  "$STRIP" --strip-unneeded "$out/$abi"/*.so
done
du -sh "$out"/*; ls -la "$out"/*
