# Releu UBIQUA

Convertește pentru browser fluxurile pe care ai dreptul să le redistribui (camere proprii, RTSP/RTMP/UDP, MPEG-2, http simplu). Nu ocolește DRM și nu e gândit pentru blocaje de țară.

1. Pe server: Node.js 24+ și ffmpeg.
2. `cp releu.exemplu.json releu.json`, apoi pune cheia ta (`openssl rand -hex 16`), adresa publică și sursele. `"copiaza": true` la o sursă evită recodarea (dacă e deja H.264 + AAC).
3. `node releu.mjs`
4. Publică portul 8880 prin HTTPS (de exemplu nginx: `location / { proxy_pass http://127.0.0.1:8880; }`).
5. În aplicație, la „Radio și TV” → „Deschide”, pune adresa listei afișate la pornire.

Recodarea consumă mult procesor: `maxim` limitează câte surse rulează deodată. Cine are adresa listei poate folosi releul.
