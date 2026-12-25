#!/bin/bash
set -eu
mkdir -p input projects models/whisper/onnx
npm ci
while read -r digest file; do
  if [ ! -f "$file" ]; then
    curl -fLSs --retry 2 "https://huggingface.co/Xenova/whisper-base.en/resolve/main/${file#models/whisper/}" -o "$file.part"
    echo "$digest  $file.part" | shasum -a 256 -c -
    mv "$file.part" "$file"
  fi
done < docs/models.sha256
shasum -a 256 -c docs/models.sha256
