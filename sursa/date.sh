#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
# Descarcă în src/ datele de intrare pentru build.py, din sursele publice (licențele lor: ../NOTICE).
set -eu
cd "$(dirname "$0")"
mkdir -p src/database/data src/freetv src/open-webcam-atlas/data

get() {
  curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --retry 3 \
    -A 'UBIQUA-build (+https://github.com/chiuta/UBIQUA)' -o "$2.tmp" "$1"
  mv "$2.tmp" "$2"
  echo "ok $2"
}

get 'https://de1.api.radio-browser.info/json/stations?hidebroken=true&limit=200000&order=clickcount&reverse=true' src/radio.json
for n in channels streams blocklist feeds; do get "https://iptv-org.github.io/api/$n.json" "src/$n.json"; done
get https://raw.githubusercontent.com/iptv-org/database/master/data/cities.csv src/database/data/cities.csv
get https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8 src/freetv/playlist.m3u8
get https://raw.githubusercontent.com/jaydenbarnescs-tech/open-webcam-atlas/main/data/cameras.json src/open-webcam-atlas/data/cameras.json
# camere din date deschise oficiale (licențele: ../NOTICE); sursele care nu răspund se sar
mkdir -p src/oficiale
node ../scripts/camere.mjs src/oficiale/camere.json
