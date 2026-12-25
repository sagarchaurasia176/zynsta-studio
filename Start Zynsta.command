#!/bin/zsh
cd "${0:A:h}"
url=http://127.0.0.1:4317
if curl -fsS "$url/job" >/dev/null 2>&1; then
  open "$url"
else
  (sleep 2; open "$url") &
  npm start
fi
