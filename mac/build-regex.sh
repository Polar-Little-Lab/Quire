set -euo pipefail
app=build/Quire.app
archive=build/boost-regex-1.85.0.tar.gz
curl -fsSL --retry 3 https://codeload.github.com/boostorg/regex/tar.gz/refs/tags/boost-1.85.0 -o "$archive"
echo "2784511a5bb760a64fbde148f799c8ad6e280514d72a5b3880753782aa6c68b8  $archive" | shasum -a 256 -c -
tar xzf "$archive" -C build
xcrun clang++ -arch arm64 -arch x86_64 -mmacosx-version-min=14 -std=c++17 -Os \
  -Ibuild/regex-boost-1.85.0/include mac/regex.cpp -o "$app/Contents/MacOS/QuireRegex"
cp mac/Boost-LICENSE.txt "$app/Contents/Resources/"
codesign --force --sign - "$app/Contents/MacOS/QuireRegex"
