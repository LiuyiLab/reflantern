#!/bin/bash
set -euo pipefail
# Resolve a local acceptance directory before changing to macos/.
accepted=
if (( $# )); then
  [[ $# == 2 && $1 == --accepted ]] || { echo "usage: build.sh [--accepted REPORT_DIR]" >&2; exit 2; }
  accepted=$(cd "$2" && pwd -P)
fi
cd "$(dirname "$0")"
python3 ../privacy_scan.py
out="$PWD/dist"
mkdir -p "$out"
stage=$(mktemp -d "$out/.stage.XXXXXX")
trap '[[ "$stage" == "$out"/.stage.?????? ]] && rm -rf -- "$stage"' EXIT
product=(python3 -B ../tools/mac_product.py)
name=$("${product[@]}" name)
version=$("${product[@]}" version)
app="$stage/$name.app"
helper="$app/Contents/Helpers/GlimmerMCP.app"
file="$name-$version-arm64.dmg"
guide="$name-$version-Guide.html"
if [[ -n "$accepted" ]]; then
  # Reuse the exact approved app without a Rust/Swift rebuild or a new signature.
  "${product[@]}" restore "$accepted" "$stage"
else
  mkdir -p "$app/Contents/"{Resources,MacOS}
  cp Info.plist "$app/Contents/"
  python3 ../study/pack.py "$app/Contents/Resources/Study.html"
  cp Muse.icns Setup.command "$app/Contents/Resources/"
  compile(){
   xcrun swiftc -target arm64-apple-macos14.0 -swift-version 5 -parse-as-library -module-cache-path "$out/cache" Muse.swift FileCenter.swift Unified.swift Study.swift ProjectWord.swift Modes.swift MCP.swift Compute.swift LocalModel.swift LocalIndex.swift Hybrid.swift Guide.swift Catalog.swift Download.swift Materials.swift Library.swift Reading.swift Knowledge.swift LibraryClassifier.swift Research.swift FolderSync.swift Original.swift ReaderNotebook.swift PDFReader.swift "$@"
  }
  (
   cd ../office
   export RUSTFLAGS="--remap-path-prefix=$HOME=/local --remap-path-prefix=${CARGO_HOME:-$HOME/.cargo}=/cargo"
   cargo test --locked
   cargo build --locked --release
   python3 notices.py
   python3 fixtures.py "$out/fixtures"
  )
  cp ../office/target/release/glimmer-office "$out/glimmer-office"
  cp "$out/glimmer-office" "$app/Contents/MacOS/"
  cp ../office/target/Office-Licenses.txt "$app/Contents/Resources/"
  strip -x "$app/Contents/MacOS/glimmer-office"
  codesign --force --sign - "$app/Contents/MacOS/glimmer-office"
  compile -D TEST HistoryTests.swift -o "$out/tests"
  "$out/tests" --office
  compile -O -o "$app/Contents/MacOS/MuseGlimmer"
  # One compilation, separate identities for the GUI and MCP permission dialogs.
  mkdir -p "$helper/Contents/MacOS"
  cp "$app/Contents/MacOS/MuseGlimmer" "$helper/Contents/MacOS/GlimmerMCP"
  cp Info.plist "$helper/Contents/Info.plist"
  plist="$helper/Contents/Info.plist"
  plutil -replace CFBundleIdentifier -string org.museglimmer.mac.mcp "$plist"
  plutil -replace CFBundleExecutable -string GlimmerMCP "$plist"
  plutil -replace CFBundleName -string GlimmerMCP "$plist"
  plutil -replace CFBundleDisplayName -string "$name MCP" "$plist"
  plutil -remove CFBundleIconFile "$plist"
  plutil -insert LSUIElement -bool YES "$plist"
  codesign --force --sign - "$helper"
  codesign --force --sign - "$app"
fi
"${product[@]}" verify "$app"
bash docs/manual.sh "$stage/使用说明.html"
cp "$stage/使用说明.html" "$out/$guide"
ln -s /Applications "$stage/Applications"
codesign --verify --deep --strict "$app"
python3 ../tests/mcp_stdio.py "$app/Contents/MacOS/MuseGlimmer"
python3 ../tests/mcp_stdio.py "$helper/Contents/MacOS/GlimmerMCP"
python3 ../tests/mac_mcp_isolation.py "$app"
python3 ../privacy_scan.py --package "$stage"
cd "$out"
hdiutil create -ov -srcfolder "$stage" -volname "$name $version" -format UDZO "$file"
hdiutil verify "$file"
shasum -a 256 "$file" "$guide" > SHA256SUMS
