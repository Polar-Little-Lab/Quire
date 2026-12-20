#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ "$(uname -s)" != Darwin ]]; then echo "macOS 14 이상에서 실행하세요."; exit 1; fi
if ! xcrun --find swiftc >/dev/null 2>&1; then echo "Apple Command Line Tools 설치 후 다시 실행하세요. xcode-select --install"; exit 1; fi
test -s dist/Quire.html
app="build/Quire.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
mkdir -p build/Quire.iconset
bash mac/build-regex.sh
xcrun swift mac/icon.swift
iconutil -c icns build/Quire.iconset -o "$app/Contents/Resources/Quire.icns"
for arch in arm64 x86_64; do
  xcrun swiftc -swift-version 5 -Osize -target "${arch}-apple-macosx14.0" -framework Cocoa -framework WebKit mac/main.swift -o "build/Quire-$arch"
done
xcrun lipo -create build/Quire-arm64 build/Quire-x86_64 -output "$app/Contents/MacOS/Quire"
xcrun lipo "$app/Contents/MacOS/Quire" -verify_arch arm64 x86_64
cp mac/Info.plist "$app/Contents/Info.plist"
cp dist/Quire.html dist/Notices.txt "$app/Contents/Resources/"
cp dist/Formatter.js "$app/Contents/Resources/"
plutil -lint "$app/Contents/Info.plist"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
echo "완료 · $PWD/$app"
if [[ "${CI:-}" != true ]]; then open "$app"; fi
