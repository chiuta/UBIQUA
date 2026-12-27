# UBIQUA – fii oriunde pe Pământ

Webcam-uri publice, radio, TV, hartă și date despre locuri, într-un singur fișier HTML.

- Aplicația: `app/index.html` (publicată pe GitHub Pages), generată din [`sursa/`](sursa/README.md).
- Telefon și televizor (Android, Fire TV, Samsung, LG, Apple TV): [`tv/README.md`](tv/README.md).
- Robotul reface zilnic catalogul, verifică prin rotație fluxurile, ascunde ce nu răspunde de 3 ori la rând și păstrează o arhivă.

## Pornire
1. Settings → Pages → Source: **GitHub Actions**.
2. Actions → „catalog zilnic” → Run workflow.

## Propuneri
Camerele (`community/cameras.json`) și notele (`community/notes.json`) se adaugă numai după verificare umană.

`{"name":"…","lat":45.1,"lon":25.2,"country":"RO","page":"https://…","img":"https://…jpg"}`

`{"place":"…","lat":45.1,"lon":25.2,"text":"…","date":"2026-12-24"}`

## Licență
Cod: Apache-2.0, © 2026 Alexio. Datele (camere, posturi, hărți, vreme) păstrează licențele și termenii surselor lor.
