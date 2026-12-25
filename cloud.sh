#!/bin/bash
set -eu
printf 'Groq key (hidden, one run only): ' >&2
IFS= read -rs token
printf '\n' >&2
printf '%s' "$token" | node "$@"
