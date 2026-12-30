#!/usr/bin/env python3
"""SOSEȘTE: orarul planificat București-Ilfov din GTFS TPBI, spart în celule mici.
Condiții TPBI (gtfs.tpbi.ro/regional/): folosire liberă cu mențiunea „Data source: TPBI (Transport Public București-Ilfov)”,
fără revânzare, cu păstrare locală (o singură descărcare la construire). SPDX-License-Identifier: Apache-2.0"""
import csv, io, json, os, sys, urllib.request, zipfile, collections

out = sys.argv[1]
src = sys.argv[2] if len(sys.argv) > 2 else None
raw = open(src, 'rb').read() if src else urllib.request.urlopen(urllib.request.Request('https://gtfs.tpbi.ro/regional/BUCHAREST-REGION.zip', headers={'User-Agent': 'UBIQUA-build (alexio@trom.tf)'}), timeout=120).read()
z = zipfile.ZipFile(io.BytesIO(raw))
rows = lambda n: csv.DictReader(io.TextIOWrapper(z.open(n), 'utf-8-sig', newline=''))

routes = {r['route_id']: r['route_short_name'] for r in rows('routes.txt')}
trips = {t['trip_id']: (routes.get(t['route_id'], '?'), t['trip_headsign'], t['service_id']) for t in rows('trips.txt')}
stops = {s['stop_id']: (float(s['stop_lat']), float(s['stop_lon']), s['stop_name']) for s in rows('stops.txt') if s['stop_lat']}
last = {}
for r in rows('stop_times.txt'):
    n = int(r['stop_sequence'])
    if n >= last.get(r['trip_id'], (-1, ''))[0]: last[r['trip_id']] = (n, r['stop_id'])
plec = collections.defaultdict(lambda: collections.defaultdict(set))
for r in rows('stop_times.txt'):
    t = trips.get(r['trip_id']); s = r['stop_id']
    if not t or s not in stops or not r['departure_time'] or last[r['trip_id']][1] == s: continue
    h, m = r['departure_time'].split(':')[:2]
    plec[s][t].add(int(h)*60 + int(m))

cells = collections.defaultdict(list)
for s, d in plec.items():
    la, lo, name = stops[s]
    lines = []
    for (line, head, svc), ms in sorted(d.items()):
        ms = sorted(ms)
        lines.append([line, head, svc, [ms[0]] + [b - a for a, b in zip(ms, ms[1:])]])
    cells[f'{int(la*50)}_{int(lo*50)}'].append([round(la, 5), round(lo, 5), name, lines])
assert len(plec) > 1000, 'GTFS pare incomplet'
os.makedirs(out, exist_ok=True)
dump = lambda n, o: json.dump(o, open(os.path.join(out, n), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for k, v in cells.items(): dump(k + '.json', v)
cal = [[c['service_id'], ''.join(c[d] for d in ('monday','tuesday','wednesday','thursday','friday','saturday','sunday')), c['start_date'], c['end_date']] for c in rows('calendar.txt')]
exc = [[c['service_id'], c['date'], int(c['exception_type'])] for c in rows('calendar_dates.txt')] if 'calendar_dates.txt' in z.namelist() else []
dump('index.json', {'cal': cal, 'exc': exc, 'celule': sorted(cells)})
print(len(plec), 'stații,', len(cells), 'celule')
