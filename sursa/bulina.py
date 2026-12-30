#!/usr/bin/env python3
"""BULINA: lista publică AMCCRS (imobile expertizate seismic) + coordonate din adresele OpenStreetMap (ODbL).
Folosire: python3 -I bulina.py amccrs.json adrese-overpass.json ../app/date/bulina.json AAAA-LL-ZZ
Numele experților (date personale) nu se păstrează. SPDX-License-Identifier: Apache-2.0"""
import json, re, sys, unicodedata, collections, math

TIP = {'STRADA','STR','BULEVARDUL','BD','BLD','CALEA','SOSEAUA','SOS','ALEEA','INTRAREA','PIATA','SPLAIUL','DRUMUL','FUNDATURA','PIATETA','PASAJUL'}
def norm(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().upper()
    return re.sub(r'[^A-Z0-9]+', ' ', s).strip()
def strada(s):
    w = norm(s).split()
    tip = w[0] if w and w[0] in TIP else ''
    return tip, ' '.join(w[1:] if tip else w)
def numar(s):
    m = re.match(r'\s*(\d+)\s*([A-Z])?(?![A-Z])', norm(s))
    return (m.group(1) + (m.group(2) or ''), m.group(1)) if m else ('', '')

lista = json.load(open(sys.argv[1], encoding='utf-8'))
idx = collections.defaultdict(list); scurt = collections.defaultdict(set)
for e in json.load(open(sys.argv[2], encoding='utf-8'))['elements']:
    t = e.get('tags', {}); c = e.get('center', e)
    if 'lat' not in c: continue
    tip, nume = strada(t.get('addr:street'))
    for n in re.split(r'[;,]', t.get('addr:housenumber', '')):
        full, _ = numar(n)
        if nume and full:
            idx[(nume, full)].append((tip, c['lat'], c['lon']))
            scurt[(nume.split()[-1], tip)].add(nume)

def cauta(adresa, nr):
    tip, nume = strada(adresa); full, baza = numar(nr)
    if not full: return None
    cand = [nume]
    if nume and len(scurt.get((nume.split()[-1], tip), ())) == 1: cand += scurt[(nume.split()[-1], tip)]
    for n in cand:
        for k in (full, baza):
            h = idx.get((n, k))
            if not h: continue
            same = [x for x in h if x[0] == tip] or h
            la = sorted(x[1] for x in same)[len(same)//2]; lo = sorted(x[2] for x in same)[len(same)//2]
            if max(math.hypot((x[1]-la)*111, (x[2]-lo)*79) for x in same) < .4: return round(la, 5), round(lo, 5)
    return None

def clasa(s):
    u = norm(s)
    if 'CONSOLIDAT' in u: return 'C'
    m = re.match(r'([1-4]) CLASA', u)
    if m: return m.group(1)
    if u.startswith('INCADRARE IN CATEGORIE DE URGENTA'): return 'U'
    return 'N'

rows = []
for r in lista:
    v = {k: str(x).strip() for k, x in r['value'].items()}
    p = cauta(v.get('adresa'), v.get('nr'))
    rows.append([p[0] if p else None, p[1] if p else None, f"{v.get('adresa','')} {v.get('nr','')}".strip(), v.get('sector',''),
                 clasa(v.get('ultimaincadrareinclasaderisc')), v.get('anulconstruirii',''), v.get('regimuldeinaltime',''), v.get('anulelaborariiexpertizeitehnice','')])
assert len(rows) > 2000, 'lista pare incompletă'
json.dump({'actualizat': sys.argv[4], 'sursa': 'https://amccrs-pmb.ro/lista-imobile-2/', 'randuri': rows}, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'rânduri,', sum(r[0] is not None for r in rows), 'pe hartă;', collections.Counter(r[4] for r in rows))
