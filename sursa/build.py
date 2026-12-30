#!/usr/bin/env python3
"""Generează ubiqua.html. SPDX-License-Identifier: Apache-2.0"""
import sys;sys.path.insert(0,'.')
import json,re,gzip,base64,os
# depozitul (pentru regulile și listele comune cu robotul zilnic) e cu un nivel mai sus de acest folder
REPO=os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
S='src/';L=lambda f:json.load(open(S+f))
ok=lambda u:u if isinstance(u,str) and re.match(r'https?://[^\s"<>]+$',u) else ''
clean=lambda s,n=80:re.sub(r'\s+',' ',s or '').strip()[:n]
r5=lambda v:None if v is None else round(float(v),4)
radio=[];seen=set()
# la popularitate egală, după nume: ordinea nu depinde de cum sosesc datele și se comprimă mai bine
for s in sorted(L('radio.json'),key=lambda s:(-s['clickcount'],s['name'])):
    u=ok(s['url_resolved'])
    if not u or u in seen or not clean(s['name']):continue
    seen.add(u);radio.append([clean(s['name']),u,s['countrycode'],r5(s['geo_lat']),r5(s['geo_long']),','.join(s['tags'].split(',')[:3])[:50],s['hls'],(s.get('language') or '').split(',')[0].strip().lower()[:30]])
blocked={x['channel'] for x in L('blocklist.json')};urls={};L_streams=L('streams.json')
for s in L('streams.json'):
    if s.get('channel') and ok(s['url']) and not s.get('referrer') and not s.get('user_agent'):urls.setdefault(s['channel'],[]).append(s['url'])
lg={}
for f in L('feeds.json'):
    if f.get('languages') and (f['is_main'] or f['channel'] not in lg):lg[f['channel']]=','.join(f['languages'][:3])
# SUA: fiecare post local (feed) apare separat, nu doar patru adrese pentru toată rețeaua
HOU=re.compile(r'Houston|\b(KTRK|KRIV|KHOU|KPRC|KIAH|KUHT|KTXH|KXLN|KTMD)\b')
area={(f['channel'],f['id']):(f.get('broadcast_area') or [],f.get('is_main')) for f in L('feeds.json')}
CN={l.split(',')[2]:l.split(',')[3] for l in open('src/database/data/cities.csv',encoding='utf-8').read().split('\n')[1:] if l}
def tags(cid,fids):
    t=[]
    for f in fids:
        a=area.get((cid,f),([],0))[0]
        ct=[x[3:] for x in a if x.startswith('ct/')]
        if len(a)<=3:t+=['@'+CN[x] for x in ct if x in CN]
    return sorted(set(t))[:3]
by_feed={}
for s in L_streams:by_feed.setdefault(s.get('channel'),set()).add(s.get('feed'))
rows=[]
for c in L('channels.json'):
    if c['is_nsfw'] or c.get('closed') or c['id'] in blocked or 'xxx' in c['categories'] or c['id'] not in urls:continue
    cc='GB' if c['country']=='UK' else c['country']
    if cc!='US':rows.append([c['name'],cc,c['categories']+tags(c['id'],{s.get('feed') for s in L_streams if s.get('channel')==c['id']} if False else by_feed.get(c['id'],())),urls[c['id']][:12],lg.get(c['id'],'')]);continue
    g={}
    for s in L_streams:
        if s.get('channel')==c['id'] and ok(s['url']) and not s.get('referrer') and not s.get('user_agent'):g.setdefault(s.get('feed') or '',[]).append(s)
    for fid,l in g.items():
        ar,main=area.get((c['id'],fid),([],True));name=c['name'] if main or len(g)==1 else clean(l[0].get('title')) or c['name'];cats=c['categories']
        if HOU.search(name+' '+str(l[0].get('title'))) or ar==['ct/USHOU']:
            cats=cats+['Houston']
            if 'Houston' not in name:name+=' · Houston'
        rows.append([name,cc,cats+tags(c['id'],[fid]),[s['url'] for s in l][:12],lg.get(c['id'],'')])
# Free-TV/IPTV (numai canale gratuite oficiale), aceeași regulă ca scripts/freetv.mjs din depozit
import unicodedata
def fk(n,cc):
    k=''.join(ch for ch in unicodedata.normalize('NFKD',n) if not unicodedata.combining(ch)).lower()
    return cc+'|'+re.sub(r'(fhd|uhd|hd|sd)$','',re.sub(r'[^\w]|_','',k))
SKIP=re.compile(r'(^|\.)(youtube\.com|youtu\.be|twitch\.tv|dailymotion\.com|facebook\.com|pluto\.tv|mjh\.nz|jmp2\.uk|mxnticek\.eu|mcquack\.net|tvpass\.org|moveonjoy\.com)$',re.I)
from urllib.parse import urlsplit
gone={fk(c['name'],'GB' if c['country']=='UK' else c['country']) for c in L('channels.json') if c['id'] in blocked}
LISTA=set();byk={fk(r[0],r[1]):r for r in rows};meta=None;hdr=False;added=extended=0
LIVE=re.compile(r'https://(www\.)?(youtube\.com|youtu\.be|twitch\.tv|dailymotion\.com)/',re.I);oficial={}
web={fk(c['name'],'GB' if c['country']=='UK' else c['country']):c['website'] for c in L('channels.json') if ok(c.get('website'))}
for line in open(S+'freetv/playlist.m3u8',encoding='utf-8').read().split('\n'):
    line=line.strip()
    if line.startswith('#EXTINF'):
        at=lambda k:(re.search(k+'="([^"]*)"',line) or [None,''])[1]
        cc=at('tvg-country').upper();cc='GB' if cc=='UK' else cc
        meta=(clean(at('tvg-name') or line.split(',')[-1]),cc if re.match('[A-Z]{2}$',cc) else '','Ⓖ' in line);hdr=False
    elif line.startswith(('#EXTVLCOPT','#KODIPROP')):hdr=True
    elif line and not line.startswith('#'):
        u=ok(line)
        if meta and u and meta[0] and meta[1] and LIVE.match(u):oficial.setdefault(fk(meta[0],meta[1]),u)
        if meta and u and meta[0] and meta[1] and not hdr:
            h=urlsplit(u).hostname or ''
            if not re.match(r'[\d.]+$|.*:',h) and not SKIP.search(h):
                LISTA.add(u)
                k=fk(meta[0],meta[1]);r=byk.get(k)
                if k not in gone:
                    if r:
                        if u not in r[3]:r[3]=([*r[3],u] if meta[2] else [u,*r[3]])[:12];extended+=1
                    else:
                        r=[meta[0],meta[1],[],[u],''];rows.append(r);byk[k]=r;added+=1
        meta=None
print('Free-TV:',added,'noi,',extended,'completate')
# fluxuri oficiale verificate manual (community/tv.json), puse primele
for x in json.load(open(REPO+'/community/tv.json',encoding='utf-8')):
    r=byk.get(fk(x['name'],x['country']))
    if ok(x['url']):LISTA.add(x['url'])
    if r and ok(x['url']):r[3]=[x['url'],*[u for u in r[3] if u!=x['url']]][:12]
for r in rows:
    k=fk(r[0],r[1]);w=oficial.get(k) or web.get(k,'')
    r[5:]=[w if len(w)<=200 else '']
tv=sorted(rows,key=lambda x:x[0].lower())
cams=[]
for c in L('open-webcam-atlas/data/cameras.json'):
    if c['src']=='Windy Webcams':continue
    if c['stream']:k,m='h',ok(c['stream'])
    elif c['video']:k,m='v',ok(c['video'])
    elif c['embed'] and 'youtube' in c['embed']:k,m='y',ok(c['embed'])
    elif c['img'] and re.search(r'\.(jpe?g|png)(\?|$)|/map/Cctv/',c['img'],re.I):k,m='i',ok(c['img'])
    else:k,m='',''
    page=ok(c['url']) or ok(c['embed'])
    if page or m:cams.append([clean(c['name']),r5(c['lat']),r5(c['lon']),c.get('country') or '',c['cat'],c['src'],page,k if m else '',m])
# țara lipsă se deduce cu aceleași reguli ca în catalogul zilnic (scripts/tari.mjs din depozit)
import subprocess,tempfile,os
# camere din date deschise oficiale: instantaneul făcut de date.sh cu scripts/camere.mjs
if os.path.exists(S+'oficiale/camere.json'):
    with tempfile.TemporaryDirectory() as d:
        json.dump(cams,open(d+'/c.json','w'));subprocess.run(['node',REPO+'/scripts/camere.mjs','uneste',d+'/c.json',S+'oficiale/camere.json',d+'/c.out'],check=True)
        cams=json.load(open(d+'/c.out'))
else:print('ATENȚIE: lipsește src/oficiale/camere.json (camerele oficiale): rulează date.sh')
TARI=REPO+'/scripts/tari.mjs'
with tempfile.TemporaryDirectory() as d:
    json.dump(cams,open(d+'/c.json','w'));subprocess.run(['node',TARI,'cams',d+'/c.json',d+'/c.out'],check=True)
    for row,cc in zip(cams,json.load(open(d+'/c.out'))):row[3]=cc
    subprocess.run(['node',TARI,'radio',os.path.abspath(S+'radio.json'),d+'/r.out'],check=True)
    m=json.load(open(d+'/r.out'))
    for row in radio:
        if not re.match('[A-Z]{2}$',row[2] or ''):row[2]=m.get(row[1],'')
# posturi cu flux oficial verificat (community/oficiale.json): marcate sau adăugate, aceleași reguli ca în catalogul zilnic
OFICIALE=REPO+'/scripts/oficiale.mjs'
of=json.load(open(REPO+'/community/oficiale.json',encoding='utf-8'))
with tempfile.TemporaryDirectory() as d:
    json.dump({'tv':tv,'radio':radio,'lista':of},open(d+'/o.json','w'));subprocess.run(['node',OFICIALE,d+'/o.json',d+'/o.out'],check=True)
    j=json.load(open(d+'/o.out'));tv,radio=j['tv'],j['radio']
for x in of:
    if x.get('tip')=='tv' and ok(x.get('url')):LISTA.add(x['url'])
INTERZISE=REPO+'/scripts/interzise.mjs'
with tempfile.TemporaryDirectory() as d:
    json.dump({'radio':radio,'tv':tv},open(d+'/i.json','w'));subprocess.run(['node',INTERZISE,d+'/i.json',d+'/i.out'],check=True)
    j=json.load(open(d+'/i.out'));radio,tv=j['radio'],j['tv']
# surse neautorizate scoase și adrese http încercate prin https (scripts/surse.mjs)
SURSE=REPO+'/scripts/surse.mjs'
with tempfile.TemporaryDirectory() as d:
    pagini={r[1]+'|'+r[0]:web.get(fk(r[0],r[1]),'') for r in tv}
    bl=json.load(open(REPO+'/community/retrase.json',encoding='utf-8'))
    json.dump({'cams':cams,'radio':radio,'tv':tv,'pagini':pagini,'lista':sorted(LISTA),'retrase':bl},open(d+'/i.json','w'));import os;os.environ.get('UBQ_DUMP') and json.dump({'tv':tv,'pagini':pagini,'lista':sorted(LISTA)},open(os.environ['UBQ_DUMP'],'w'));subprocess.run(['node',SURSE,d+'/i.json',d+'/i.out'],check=True)
    j=json.load(open(d+'/i.out'));cams,radio,tv=j['cams'],j['radio'],j['tv']
# canalele YouTube declarate ale posturilor TV (community/youtube.json), pentru cele rămase fără flux
with tempfile.TemporaryDirectory() as d:
    json.dump({'tv':tv,'lista':json.load(open(REPO+'/community/youtube.json',encoding='utf-8'))+json.load(open(REPO+'/community/youtube-motorsport.json',encoding='utf-8')),'retrase':bl},open(d+'/y.json','w'));subprocess.run(['node',REPO+'/scripts/youtube.mjs',d+'/y.json',d+'/y.out'],check=True)
    tv=json.load(open(d+'/y.out'))['tv']
blob=base64.b64encode(gzip.compress('\n'.join(json.dumps({k:v},ensure_ascii=False,separators=(',',':')) for k,v in (('cams',cams),('radio',radio),('tv',tv))).encode(),9,mtime=0)).decode()
import datetime
t=open('tpl2.html').read().replace('__BUILD__',datetime.date.today().isoformat()).replace('__CITIES__',json.dumps(__import__('cities').CITIES,ensure_ascii=False,separators=(',',':'))).replace('__DATA__',json.dumps(open('data.txt').read(),ensure_ascii=False))
# atribuirea surselor de camere oficiale, în „Surse și licențe” (licențele complete: ../NOTICE)
CAM_ATRIB=[
 ['DGT (Spania)','https://nap.dgt.es/es/dataset/camaras-dgt-datex2-v3-7','camere rutiere, CC BY'],
 ['CITA (Luxemburg)','https://data.public.lu/fr/datasets/cita-cameras-autoroute/','camere pe autostrăzi, CC0'],
 ['MeteoGalicia','https://abertos.xunta.gal/catalogo/medio-abiente/-/dataset/0385/json-camaras-meteogalicia','camere meteo, © Xunta de Galicia, CC BY-SA 4.0'],
 ['MeteoSwiss','https://opendatadocs.meteoswiss.ch/general/terms-of-use','camere meteo, sursa: MeteoSwiss, CC BY 4.0'],
 ['Métropole de Lyon','https://www.data.gouv.fr/datasets/cameras-web-criter-de-la-metropole-de-lyon','camere de trafic, Licence Ouverte 2.0'],
 ['Département de Loire-Atlantique','https://data.loire-atlantique.fr/explore/dataset/224400028_webcams-du-pont-de-saint-nazaire-et-des-bacs-de-loire-rt/','pod și bacuri, Licence Ouverte 2.0'],
 ['Ferrocarrils de la Generalitat de Catalunya','https://dadesobertes.fgc.cat/explore/dataset/webcams-actives-tim/','camere din stațiunile de munte, CC BY 4.0'],
 ['Oulun kaupunki','https://wp.oulunliikenne.fi/avoin-data/','intersecții din Oulu, CC BY 4.0'],
 ['NOAA National Data Buoy Center','https://www.ndbc.noaa.gov/','camere pe balize oceanice, domeniu public'],
 ['USGS Volcano Hazards Program','https://volcview.wr.usgs.gov/ashcam-gui/','camere la vulcani, domeniu public'],
 ['NOAA Global Monitoring Laboratory','https://gml.noaa.gov/','observatoare, inclusiv la Polul Sud, domeniu public'],
 ['GeoNet','https://www.geonet.org.nz/volcano/cameras','vulcani din Noua Zeelandă, programul GeoNet, CC BY 3.0 NZ'],
 ['Québec 511','https://www.donneesquebec.ca/recherche/dataset/camera-de-circulation','linkuri spre camere, © Gouvernement du Québec, CC BY 4.0'],
 ['Ayuntamiento de Málaga','https://datosabiertos.malaga.eu/dataset/camaras-de-trafico','linkuri spre camere, CC BY 4.0'],
 ['Concello de Vigo','https://datos.vigo.org/','linkuri spre camere, ODC-By'],
]
k="['Open Webcam Atlas','https://github.com/jaydenbarnescs-tech/open-webcam-atlas',";assert t.count(k)==1,k
t=t.replace(k,''.join(json.dumps(x,ensure_ascii=False)+',' for x in CAM_ATRIB)+k)
# modulele: fiecare fișier din mods/ devine o închidere cu panoul, temporizatoarele și stratul ei, în secțiunea ei
MODS=[ # id, icon, titlu, subtitlu, cuvinte de căutare, locul în pagină, fișier, funcția secțiunii, alte nume exportate
 ('news','📰','Ziare din lume','Titluri, articole libere și ziare pe țări','ziar stiri presa news jurnal','media','news','mod_news',''),
 ('science','🔬','Știință deschisă','Cercetare open-access, explicată simplu','stiinta cercetare articol studiu open access eli5','media','science','mod_science',''),
 ('reader','📖','Cititor','Citește ca pe un e-reader','kindle articole text ebook','media','reader','mod_reader','reader_open,reader_blocks,reader_library,reader_positions,reader_keep,reader_guess'),
 ('vatra','🔥','VATRA · ce ai în jurul tău','31 de hărți civice, lângă locul ales','vatra apa toalete farmacie spital parcare defibrilator statie harta','traffic','vatra','mod_vatra',''),
 ('bulina','🔴','BULINA · risc seismic','Imobile expertizate din București','bulina risc seismic cutremur bloc cladire adresa amccrs','traffic','bulina','mod_bulina',''),
 ('soseste','🚌','SOSEȘTE · plecări','Orar planificat din stațiile apropiate','soseste autobuz tramvai metrou statie plecari orar tpbi stb','traffic','soseste','mod_soseste',''),
 ('racoare','🌿','RĂCOAREA · caniculă','Apă, parcuri și temperatura resimțită','racoare canicula apa parc temperatura vara','traffic','racoare','mod_racoare',''),
 ('aer','💨','AERUL','Calitatea aerului lângă locul ales','aer poluare pm10 pm2 calitate ozon','traffic','aer','mod_aer',''),
 ('pericol','⚠️','PERICOL · incendii și inundații','Hărți Copernicus','pericol incendiu inundatie foc viitura copernicus','traffic','pericol','mod_pericol',''),
 ('transit','🚏','Transport public','Stații și plecări din apropiere','autobuz tramvai metrou tren orar','traffic','transit','mod_transit',''),
 ('parking','🅿️','Parcări și benzinării','Cele mai apropiate, cu traseu','parcare benzinarie incarcare masina','traffic','near','mod_parking',''),
 ('near','🧭','În apropiere','Farmacii, spitale, bancomate, apă','farmacie spital bancomat toaleta magazin posta politie','traffic','near','mod_near',''),
 ('sos','🆘','SOS','Numere de urgență și poziția ta','112 911 urgenta ambulanta pompieri politie','traffic','sos','mod_sos',''),
 ('ptlive','📡','Live pe PeerTube','Transmisiuni de pe instanțe alese','peertube live fediverse transmisiune direct','media','ptlive','mod_ptlive',''),
 ('podcasts','🎙','Podcasturi','Topuri și căutare','podcast','media','podcasts','mod_podcasts',''),
 ('books','📚','Cărți libere','Cărți audio și text din domeniul public','carte audio librivox gutenberg','media','books','mod_books',''),
 ('pdomain','⚖','Domeniu public','Cărți, filme, muzică și imagini libere','domeniu public cc0 wikisource gutenberg carte film muzica imagine','media','pdomain','mod_pdomain',''),
 ('arhive','📼','Arhive TV publice','Arhive libere și legături oficiale pe țări','arhiva arhive tv publica ard zdf arte nasa open beelden eso documentar','media','arhive','mod_arhive',''),
 ('autosub','💬','Subtitrare automată','Află limba vorbită și scrie ce se spune','subtitrare subtitrari limba vorbita whisper transcriere traducere','media','autosub','mod_autosub','autosub_run,autosub_why'),
 ('alarm','⏰','Radio deșteptător','Trezire cu postul preferat','alarma ceas desteptator','media','clock','mod_alarm','alarm_boot,alarm_busy'),
 ('guide','🧳','Ghidul locului','Ce să știi despre loc','wikivoyage ghid turistic','city','guide','mod_guide',''),
 ('worldclock','🕰','Ora în lume','Fusuri orare și ora bună de apel','fus orar apel','city','clock','mod_worldclock',''),
 ('sounds','🔔','Sunetele locului','Înregistrări de teren din apropiere','sunet sunete audio aporee peisaj sonor field recording','places','sounds','mod_sounds',''),
 ('themes','🧭','Hărți tematice','Apă, toalete, bănci și altele lângă tine','harta mapcomplete openstreetmap apa toaleta banca comaps','places','themes','mod_themes',''),
 ('unesco','🏛','Patrimoniul Mondial UNESCO','Situri din jur și pe țări','unesco patrimoniu monument','places','unesco','mod_unesco',''),
 ('nature','🌿','Natură în jur','Plante și animale observate aproape','inaturalist animale plante','places','nature','mod_nature',''),
 ('art','🖼','Muzee și artă','Capodopere pe tot ecranul','muzeu pictura galerie','photos','art','mod_art',''),
 ('air','💨','Aerul în jur','Particule măsurate de senzorii voluntarilor','aer poluare pm2.5 pm10 sensor community calitate','sky','air','mod_air',''),
 ('radar','🌧','Radar de precipitații','Ploaie animată pe hartă','radar ploaie ninsoare meteo','sky','radar','mod_radar',''),
 ('alerts','🚨','Alerte de urgență','Dezastre și vreme severă','alerta cutremur furtuna inundatie','sky','alerts','mod_alerts',''),
 ('health','🌼','Polen și UV','Indicele UV și polenul','uv polen alergie','sky','health','mod_health',''),
 ('sea','🌊','Starea mării și maree','Valuri și temperatura mării','mare valuri maree plaja','sky','sea','mod_sea',''),
 ('skyev','🔭','Cerul deasupra ta','Treceri ISS, eclipse, meteori','iss eclipsa meteori','sky','skyev','mod_skyev','skyev_boot,skyev_remBtn'),
 ('launches','🚀','Lansări spațiale','Rachete în următoarele zile','racheta lansare spatiu','sky','launches','mod_launches',''),
 ('kids','🧸','Colțul copiilor','Ecran separat, cu PIN','copii pin','discover','kids','mod_kids','kids_boot,kids_cover'),
 ('ecoul','🎼','Ecoul Stringurilor','Muzica mea: playlisturile de pe Suno','ecoul stringurilor suno muzica playlist nemurirea immortality alexio','media','ecoul','mod_ecoul',''),
 ('mine','⭐','Ale mele','','favorite recente export import','','mine','mod_mine','mine_note,mine_show,mine_tv,mine_cine'),
 ('atlas','🗺','Atlasul lumii','Cascade, castele, faruri, observatoare și alte locuri','atlas locuri lume natura cascade lacuri munti vulcani pesteri castele cetati temple poduri turnuri faruri muzee biblioteci observatoare gari harta wikidata','noi','atlas','mod_atlas',''),
 ('tari','🌍','Țările lumii','Fișe, topuri, sărbători și cursuri','tari tara drapel steag capitala populatie limbi moneda sarbatori curs valutar ue eurostat indicatori continente comparatii','noi','tari','mod_tari',''),
 ('romania','🇷🇴','România deschisă','Patrimoniu, natură, cultură și cifre, pe județe','romania judet judete monumente cetati castele manastiri biserici arheologie parc natural pesteri muzeu teatru scriitori sarbatori curs date deschise','noi','romania','mod_romania',''),
 ('portaluri','🗂','Portaluri de date','data.gov.ro și data.europa.eu: seturi de date, școli, produse protejate','date deschise open data data.gov.ro data.europa.eu portal seturi statistici institutii scoli gradinite licee produse traditionale protejate DOP IGP eAmbrosia','noi','portaluri','mod_portaluri',''),
 ('datelive','📊','Date în direct','Electricitate, climă, sport, economie și internet','date deschise statistici grafice electricitate energie curent pret gaz co2 clima temperatura gheata fotbal sah darts hochei economie inflatie somaj pib populatie nasteri internet wikipedia openstreetmap eurostat','noi','datelive','mod_datelive',''),
 ('energie','🔋','Energie și mediu','Curent, soare, vânt, inundații, mediu','energie electricitate curent solar eolian vant inundatii dunare mediu deseuri reciclare clima','noi','energie','mod_energie',''),
 ('pamant','🌋','Pământul viu','Vulcani, râuri, maree, gheață și climă, în direct','vulcan vulcani eruptie lava kilauea hawaii japonia camere inundatii rau rauri dunare debit nivel apa maree flux reflux geamanduri ocean tsunami temperatura mare ghetari gheata arctica zapada clima incalzire calitatea apei oxigen ph','noi','pamant','mod_pamant',''),
 ('viata','🦋','Lumea vie','Specii, sunete de animale și arii protejate','specii animale pasari mamifere reptile amfibieni pesti insecte paianjeni plante ciuperci amenintate iucn romania sunete gbif observatii parc national natural rezervatie arie protejata biodiversitate','noi','viata','mod_viata',''),
 ('spatiu','🚀','Spațiul','Planete, telescoape, astronauți și Pământul','spatiu cosmos univers nasa planete sistem solar marte luna soare galaxie nebuloasa gaura neagra apollo artemis iss astronaut cosmonaut exoplanete asteroizi comete meteoriti sonde misiuni telescop webb hubble stiri pamant','noi','spatiu','mod_spatiu',''),
 ('straturi','🧭','Straturi de hartă','Trasee, mare, relief, satelit și hărți vechi puse peste hartă','harta straturi strat topografic topografie trasee drumetie munte ciclism bicicleta cai ferate tren nautic marin mare relief batimetrie adancime satelit aerofoto harti vechi istorice usgs nasa emodnet gebco opentopomap incendii zapada','noi','straturi','mod_straturi',''),
 ('timp','⏳','Mașina timpului','Fotografii, discuri și ziare de altădată','masina timpului fotografii vechi istorie ziare discuri arhiva trecut','noi','timp','mod_timp',''),
 ('videoteca','🎞','Videoteca liberă','Filme și clipuri cu licență liberă','video videoteca clip filme documentare natura animale stiinta animatie blender nasa spatiu istorie calatorii tehnica','noi','videoteca','mod_videoteca',''),
 ('dj','🎧','DJ · muzică la cerere','Cere un gen sau o stare; piesele curg lin','dj muzica la cerere playlist mix petrecere relaxare concentrare jazz rock electronica asculta radio personal','noi','dj','mod_dj',''),
 ('muzica','🎼','Muzică liberă','Clasică, populară, jazz și electronică, cu licență liberă','muzica clasica folclor jazz blues ambient electronica netlabel instrumente relaxare bach mozart colinde','noi','muzica','mod_muzica',''),
 ('enciclo','📚','Enciclopedia','Azi în istorie, Nobel, dicționar și literatură','enciclopedie istorie azi nobel inventii descoperiri personalitati dictionar wiktionary wikisource poezie basme carte open library','noi','enciclo','mod_enciclo',''),
 ('invata','🎓','Învață gratuit · cursuri video','Cursuri video gratuite, cărți și lecții','cursuri video gratuite harvard mit yale khan invata curs cursuri lectii manuale carti scoala universitate video wikibooks wikiversity','noi','invata','mod_invata',''),
 ('gusturi','🍲','Gusturile lumii','Bucate, produse, piețe și rețete din toată lumea','mancare bucate retete branza paine desert prajitura supa cafea ceai bautura piata magazin produse bere berarie ingrediente alergeni traditional igp dop','noi','gusturi','mod_gusturi',''),
 ('sport','🏅','Sport','Arene, sport românesc, olimpism, campioni','sport stadion arena fotbal handbal tenis gimnastica olimpiada medalii campioni cluburi fitness piscina','noi','sport','mod_sport',''),
 ('joaca','🧩','Joacă și învață','Jocuri din date deschise: drapele, capitale, camere, șah, socoteli','joc jocuri quiz chestionar trivia sah puzzle drapel steag capitala tara camera monument animale socoteli matematica copii invata ghiceste','noi','joaca','mod_joaca',''),
 ('mobil','🚲','Mobilitate în direct','Biciclete, trotinete, trenuri și nave, acum','bicicleta biciclete trotineta trotinete tren trenuri gara plecari vapor nava nave mobilitate statie gbfs ais','noi','mobil','mod_mobil',''),
 ('pano','🌐','Panorame 360°','Privește în jur, oriunde pe Pământ','panorama 360 tur virtual vizita virtuala vr echirectangular strada oras muzeu castel pestera','noi','panorame','mod_panorame',''),
 ('biblio','📖','Biblioteca liberă','Cărți, manuale, hărți și ziare vechi','biblioteca carti libere domeniu public wikisource wikibooks manuale poezii basme povesti harti vechi ziare istorice benzi desenate ilustratii','noi','biblioteca','mod_biblioteca',''),
]
def mod_wrap(mid,title,file,names):
    src=open('mods/%s.js'%file,encoding='utf-8').read()
    return ("const S_%s=secCtx(%s,%s);\nconst{%s}=(__S=>{let xL=null;const xT=__S.T,xW=__S.W,onStop=f=>xW.push({destroy:f}),panel=__S.panel,start=()=>{xL=__S.start()},$=i=>i==='xb'?__S.box:document.getElementById(i);\n%s\nreturn{%s}})(S_%s);\n")%(mid,json.dumps(mid),json.dumps(title,ensure_ascii=False),names,src,names,mid)
J=lambda x:json.dumps(x,ensure_ascii=False)
mjs=open('mods/shared.js',encoding='utf-8').read()+open('mods/hub.js',encoding='utf-8').read()+open('mods/powder.js',encoding='utf-8').read()+open('mods/fractal.js',encoding='utf-8').read()
for m in MODS:mjs+=mod_wrap(m[0],m[1]+' '+m[2],m[6],m[7]+(','+m[8] if m[8] else ''))
mjs+=mod_wrap('share','',  'share','qr_show,cast_open,share_css,social_open')
mjs+='const MODSEC=[%s];\n'%','.join('{id:%s,ic:%s,t:%s,kw:%s,fn:%s,S:S_%s}'%(J(m[0]),J(m[1]),J(m[2]),J(m[4]),m[7],m[0]) for m in MODS)
assert t.count('/*@@MODS@@*/')==1
t=t.replace('/*@@MODS@@*/',mjs)
# aceeași regulă de posturi interzise, inclusă în aplicație
mz=open(INTERZISE,encoding='utf-8').read().split('\n// folosire din alt limbaj')[0].replace('export const ','const ').replace('export function ','function ')
assert t.count('/*@@INTERZISE@@*/')==1
# televizoarele vechi (Chrome < 64) nu au \p{…} în expresii regulate: în copia din aplicație, clase explicite (latin, grec, chirilic)
LET=r'a-z\u00aa\u00b5\u00ba\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u02af\u0370-\u03ff\u0400-\u052f\u1e00-\u1fff'
fara_p=lambda x:x.replace(r'\p{L}',LET).replace(r'\p{N}','0-9')
sz=open(SURSE,encoding='utf-8').read().split('\n// folosire din alt limbaj')[0].replace('export const ','const ').replace('export function ','function ')
sz=re.sub(r"(?m)^import \{[^}]*\} from '\./interzise\.mjs';\n",'',sz)  # în aplicație, regulile din interzise.mjs sunt incluse alături
assert t.count('/*@@SURSE@@*/')==1
sz,mz=fara_p(sz),fara_p(mz)
assert '\\p{' not in sz+mz
t=t.replace('/*@@SURSE@@*/',sz)
t=t.replace('/*@@INTERZISE@@*/',mz)
for g in ['traffic','media','city','places','photos','sky','noi','discover']:
    k='<!--@MODS:%s-->'%g;assert t.count(k)==1,k
    t=t.replace(k,''.join('<details class="sec" id="sec-%s"><summary><span class="ic" aria-hidden="true">%s</span><span class="st"><b role="heading" aria-level="2">%s</b><small>%s</small></span><span class="chev" aria-hidden="true"></span></summary><div class="body"><div class="mbox" id="mod-%s"></div></div></details>\n'%(m[0],m[1],m[2],m[3],m[0]) for m in MODS if m[5]==g))
t=t.replace('<script>\nconst RAW','<script id="gz" type="text/plain">'+blob+'</script>\n<script>\nconst RAW')
open('ubiqua.html','w').write(t)
print(len(radio),len(tv),len(cams))

# CSP: un singur script propriu (după hash) + bibliotecile cu integritate
import hashlib,base64
h=open('ubiqua.html',encoding='utf-8').read()
code=h[h.index('<script>\nconst RAW')+8:h.rindex('</script></body>')]
# browserele de televizor vechi (Chrome 56–79) nu înțeleg sintaxa nouă: o coborâm și adăugăm completările
import subprocess
ES=lambda src,*a:subprocess.run(['node_modules/.bin/esbuild','--target=chrome53','--charset=utf8','--log-level=warning',*a],input=src,capture_output=True,text=True,check=True)
r=ES(code); print(r.stderr[:3000])
new='\n'+open('poly_names.js',encoding='utf-8').read()+open('poly.js',encoding='utf-8').read()+r.stdout+"\ndocument.documentElement.classList.add('ubok');\n"
h=h.replace(code,new,1); code=new
a=h.index('<style>')+7; z=h.index('</style>',a); css=ES(h[a:z],'--loader=css').stdout
# Chrome 57–65 (Samsung 2018–2019) cunoaște numai grid-gap: îl punem înaintea lui gap
css=re.sub(r'(?<![\w-])((?:row-|column-)?gap): ([^;{}]+);',r'grid-\1: \2; \1: \2;',css)
h=h[:a]+css+h[z:]
# numai bibliotecile folosite, cu versiunea fixată (nu orice pachet de pe jsDelivr); onnxruntime-web e adusă de transformers.js, la rulare
NPM='https://cdn.jsdelivr.net/npm/'
urls=set(re.findall(r'https://cdn\.jsdelivr\.net/npm/[^\'"\s`)<>;]+',h))
pref=lambda u:re.match(re.escape(NPM)+r'(?:@[\w.-]+/)?[\w.-]+@[\w.-]+/',u)
assert all(pref(u) for u in urls),('bibliotecă fără versiune fixată',[u for u in urls if not pref(u)])
ORT=NPM+'onnxruntime-web@1.31.0-dev.20260914-8d85527a0/'
assert any(u.startswith(NPM+'@huggingface/transformers@4.3.2/') for u in urls),'transformers.js schimbat: actualizează și ORT (versiunea onnxruntime-web pe care o cere)'
js_src=' '.join(sorted({pref(u).group() for u in urls if not u.endswith('.css')}|{ORT}))
css_src=' '.join(sorted({pref(u).group() for u in urls if u.endswith('.css')}))
csp=("default-src 'none'; script-src 'sha256-%s' %s 'wasm-unsafe-eval'; style-src 'unsafe-inline' %s; img-src 'self' http: https: data: blob:; media-src http: https: data: blob: mediastream:; connect-src http: https: data: blob: wss:; frame-src https://suno.com https://www.youtube-nocookie.com https://www.youtube.com https://videos.trom.tf https://garr.tv https://video.blender.org https://framatube.org https://peertube.debian.social https://video.linux.it https://media.fsfe.org https://tube-institutionnel.apps.education.fr https://peertube.heise.de https://player.vimeo.com https://www.dailymotion.com https://geo.dailymotion.com https://archive.org https://player.twitch.tv https://globe.adsbexchange.com https://www.vesselfinder.com; worker-src 'self' blob:; child-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'"%(base64.b64encode(hashlib.sha256(code.encode()).digest()).decode(),js_src,css_src))
h=h.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="%s">'%csp,1)
open('ubiqua.html','w',encoding='utf-8').write(h)
