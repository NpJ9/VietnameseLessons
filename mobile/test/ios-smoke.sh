#!/bin/bash
# Opens the app in iPhone and iPad simulators and takes screenshots.
#   test/ios-smoke.sh <App.app> <folder for screenshots>       (a --no-sync build)
set -euo pipefail
APP="$1"; SHOTS="$2"; ID=app.vercel.vietnow
mkdir -p "$SHOTS"
check() { # <device> <name>
  local id log="$SHOTS/$2.log"
  id=$(xcrun simctl list devices available | grep -m1 -F "$1 (" | grep -oE '[0-9A-F-]{36}')
  xcrun simctl boot "$id"
  xcrun simctl bootstatus "$id" > /dev/null
  xcrun simctl install "$id" "$APP"
  for look in light dark; do
    xcrun simctl ui "$id" appearance "$look"
    xcrun simctl launch --terminate-running-process --console-pty "$id" "$ID" > "$log" 2>&1 &
    sleep 25
    xcrun simctl io "$id" screenshot "$SHOTS/$2-$look.png"
    xcrun simctl spawn "$id" launchctl list | grep -q "$ID" || { echo "::error::iOS: the app isn't running on $1"; tail -40 "$log"; exit 1; }
  done
  if grep -iE 'JS Eval error|⚡️  \[error\]|Unhandled|SyntaxError|TypeError' "$log"; then echo "::error::iOS: script errors on $1"; exit 1; fi
  echo "✔ opens on $1"
  xcrun simctl shutdown "$id"
}
check "iPhone 17" iphone
check "iPad mini" ipad
