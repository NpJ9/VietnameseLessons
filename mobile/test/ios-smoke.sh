#!/bin/bash
# Opens the app in a simulator, in light and dark, and takes screenshots.
#   test/ios-smoke.sh <App.app> <folder for screenshots> <device> <name>       (a --no-sync build)
set -euo pipefail
APP="$1"; SHOTS="$2"; ID=app.vercel.vietnow
mkdir -p "$SHOTS"
check() { # <device> <name>
  local id log
  id=$(xcrun simctl list devices available | grep -m1 -F "$1 (" | grep -oE '[0-9A-F-]{36}')
  xcrun simctl boot "$id"
  xcrun simctl bootstatus "$id" > /dev/null
  xcrun simctl install "$id" "$APP"
  for look in light dark; do
    log="$SHOTS/$2-$look.log"
    xcrun simctl ui "$id" appearance "$look"
    xcrun simctl launch --terminate-running-process --console-pty "$id" "$ID" > "$log" 2>&1 &
    # The app hides its splash screen once the opening screen is drawn. A new simulator can be very slow.
    for _ in $(seq 1 90); do grep -q 'SplashScreen hide' "$log" && break; sleep 2; done
    grep -q 'SplashScreen hide' "$log" || { echo "::error::iOS: no page was drawn on $1"; xcrun simctl io "$id" screenshot "$SHOTS/$2-failed.png"; tail -40 "$log"; exit 1; }
    sleep 5 # the opening screen puts itself together
    xcrun simctl io "$id" screenshot "$SHOTS/$2-$look.png"
    xcrun simctl spawn "$id" launchctl list | grep -q "$ID" || { echo "::error::iOS: the app isn't running on $1"; tail -40 "$log"; exit 1; }
  done
  if grep -iE 'JS Eval error|⚡️  \[error\]|Unhandled|SyntaxError|TypeError' "$SHOTS/$2"-*.log; then echo "::error::iOS: script errors on $1"; exit 1; fi
  echo "✔ opens on $1"
  xcrun simctl shutdown "$id"
}
check "$3" "$4"
