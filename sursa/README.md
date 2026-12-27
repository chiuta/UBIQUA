# Sursa aplicației

`app/index.html` este generat din fișierele de aici; nu se editează direct.

| Fișier | Ce conține |
|---|---|
| `tpl2.html` | interfața și codul principal |
| `mods/` | modulele (fiecare definește `mod_<nume>`) |
| `poly.js`, `poly_names.js` | completări pentru televizoarele și browserele vechi |
| `build.py` | asamblează totul într-un singur fișier și calculează politica CSP |
| `cities.py`, `data.txt` | liste întocmite manual (orașe, camere din piețe) |
| `gen-poly-names.js` | reface `poly_names.js` (numele de țări și limbi din Unicode CLDR) |
| `date.sh` | descarcă datele de intrare în `src/` |

## Construire

Ai nevoie de Python 3, Node.js 24 sau mai nou și curl.

```sh
npm ci                    # în rădăcina depozitului (folosit de scripts/)
cd sursa
npm ci
./date.sh
python3 build.py          # scrie ubiqua.html
```

Publicare: copiază `ubiqua.html` peste `app/index.html`, pune numărul versiunii în
`<meta name="ubq-v" content="…">` și crește numele cache-ului `ubiqua-vNN` din `app/sw.js`.

Datele descărcate (`src/`) au licențele surselor lor (vezi [`../NOTICE`](../NOTICE)) și nu se urcă în depozit.
Rezultatul depinde de datele din ziua descărcării, așa că nu va fi identic byte cu byte cu versiunea publicată.
