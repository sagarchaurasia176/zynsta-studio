#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
url=http://127.0.0.1:4317
zynsta_ready() {
  /usr/bin/curl --noproxy '*' -fs --max-time 1 "$url/" | /usr/bin/grep -Fq '<title>Zynsta Studio</title>'
}
if zynsta_ready; then
  print "Zynsta is already running at $url"
  /usr/bin/open "$url"
  exit $?
fi
if ! command -v node >/dev/null || [[ ! -x node_modules/.bin/remotion ]]; then
  print -u2 "Zynsta needs Node.js and its dependencies. See Install in GUIDE.md."
  exit 1
fi
print "Starting Zynsta at $url"
(
  for attempt in {1..60}; do
    sleep 0.25
    kill -0 "$$" 2>/dev/null || exit 0
    if zynsta_ready; then
      /usr/bin/open "$url"
      exit 0
    fi
  done
  print -u2 "Still waiting for Zynsta. When ready, open $url"
) &
exec node server.mjs
