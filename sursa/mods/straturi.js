/* 🧭 Straturi de hartă: straturi deschise peste harta aplicației (Leaflet), cu transparență și atribuire pe hartă.
   Dalele vin direct de la serverul fiecărui proiect, în limitele politicii lui; nimic nu se încarcă până nu apeși „Adaugă”. */
const straturi_T='Straturi de hartă',straturi_KEY='ubq_straturi';
const straturi_a=(u,t)=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const straturi_OSM='© '+straturi_a('https://www.openstreetmap.org/copyright','OpenStreetMap');
const straturi_EMO='https://emodnet.ec.europa.eu/en/terms-use-emodnet-online-services-data-and-data-products';
const straturi_GIBS=['https://nasa-gibs.github.io/gibs-api-docs/','NASA '+straturi_a('https://earthdata.nasa.gov/gibs','GIBS/ESDIS')];
/* sursă: [URL ({L} strat, {N} nivel, {D}{T} timp, {E} tip), atribuire pe hartă, licență, pagina de condiții, nume, zoom maxim nativ, tip, versiune WMS] */
const straturi_S={
 wt:['https://tile.waymarkedtrails.org/{L}/{z}/{x}/{y}.png',straturi_OSM+', '+straturi_a('https://waymarkedtrails.org','Waymarked Trails')+' (CC BY-SA)','CC BY-SA 3.0 DE, date ODbL','https://hiking.waymarkedtrails.org/#help-legal','Waymarked Trails',18],
 cyc:['https://{s}.tile-cyclosm.openstreetmap.fr/{L}/{z}/{x}/{y}.png',straturi_OSM+', '+straturi_a('https://www.cyclosm.org','CyclOSM')+', dale '+straturi_a('https://openstreetmap.fr','OSM Franța'),'date ODbL, politica de dale OSM','https://operations.osmfoundation.org/policies/tiles/','CyclOSM',19],
 orm:['https://{s}.tiles.openrailwaymap.org/{L}/{z}/{x}/{y}.png',straturi_OSM+', '+straturi_a('https://www.openrailwaymap.org','OpenRailwayMap')+' (CC BY-SA 2.0)','CC BY-SA 2.0, date ODbL','https://wiki.openstreetmap.org/wiki/OpenRailwayMap/API','OpenRailwayMap',19],
 sea:['https://tiles.openseamap.org/{L}/{z}/{x}/{y}.png',straturi_OSM+', '+straturi_a('https://www.openseamap.org','OpenSeaMap')+' (CC BY-SA 2.0)','CC BY-SA 2.0','https://wiki.openseamap.org/wiki/h:En:OpenSeaMap_in_Website','OpenSeaMap',18],
 otm:['https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',straturi_OSM+', SRTM, '+straturi_a('https://opentopomap.org','OpenTopoMap')+' (CC BY-SA)','CC BY-SA','https://opentopomap.org/about','OpenTopoMap',17],
 geb:['https://wms.gebco.net/mapserv?',straturi_a('https://www.gebco.net','GEBCO')+' Compilation Group (2026) GEBCO_2026 Grid','domeniu public','https://www.gebco.net/data-products/gebco-web-services/web-map-service','GEBCO',11,'','1.1.1'],
 emb:['https://tiles.emodnet-bathymetry.eu/latest/{L}/web_mercator/{z}/{x}/{y}.png',straturi_a('https://emodnet.ec.europa.eu/en/bathymetry','EMODnet Bathymetry')+' (CC BY 4.0)','CC BY 4.0',straturi_EMO,'EMODnet Bathymetry',12],
 emh:['https://ows.emodnet-humanactivities.eu/wms',straturi_a('https://emodnet.ec.europa.eu/en/human-activities','EMODnet Human Activities')+' (CC BY 4.0)','CC BY 4.0',straturi_EMO,'EMODnet Human Activities',14,'','1.3.0'],
 gmrt:['https://www.gmrt.org/services/mapserver/wms_merc?',straturi_a('https://www.gmrt.org','GMRT')+' (Ryan et al., 2009), CC BY 4.0','CC BY 4.0','https://www.gmrt.org/about/terms_of_use.php','GMRT',13,'','1.1.1'],
 eox:['https://tiles.maps.eox.at/wmts/1.0.0/{L}/default/g/{z}/{y}/{x}.{E}','Date '+straturi_OSM+' și alții, randare © '+straturi_a('https://maps.eox.at','EOX'),'date libere (OSM ODbL ș.a.)','https://maps.eox.at','EOX Maps',14,'jpg'],
 s2:['https://tiles.maps.eox.at/wmts/1.0.0/{L}/default/g/{z}/{y}/{x}.{E}',straturi_a('https://s2maps.eu','Sentinel-2 cloudless')+' by EOX IT Services GmbH (conține date Copernicus Sentinel modificate 2016 și 2017), CC BY 4.0','CC BY 4.0','https://s2maps.eu','EOX Sentinel-2 cloudless',14,'jpg'],
 gibs:['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/{L}/default/{D}GoogleMapsCompatible_Level{N}/{z}/{y}/{x}.{E}',straturi_GIBS[1],'date NASA, folosire liberă',straturi_GIBS[0],'NASA GIBS',9],
 gibsw:['https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi',straturi_GIBS[1],'date NASA, folosire liberă',straturi_GIBS[0],'NASA GIBS',12,'','1.1.1'],
 usgs:['https://basemap.nationalmap.gov/arcgis/rest/services/{L}/MapServer/tile/{z}/{y}/{x}','U.S. Geological Survey, '+straturi_a('https://www.usgs.gov/programs/national-geospatial-program','National Geospatial Program'),'domeniu public (SUA)','https://www.usgs.gov/faqs/what-are-terms-uselicensing-map-services-and-data-national-map','USGS The National Map',16],
 bkg:['https://sgx.geodatenzentrum.de/wmts_topplus_open/tile/1.0.0/{L}/default/WEBMERCATOR/{z}/{y}/{x}.png','© '+straturi_a('https://www.bkg.bund.de','BKG')+' (2026) '+straturi_a('https://www.govdata.de/dl-de/by-2-0','dl-de/by-2-0'),'dl-de/by-2-0','https://sg.geodatenzentrum.de/web_public/gdz/lizenz/eng/nutzungsbedingungen_topplusopen_eng.pdf','BKG TopPlusOpen',18],
 at:['https://mapsneu.wien.gv.at/basemap/{L}/normal/google3857/{z}/{y}/{x}.{E}',straturi_a('https://basemap.at','basemap.at')+' (CC BY)','CC BY (OGD Austria)','https://cdn.basemap.at/basemapat-fact-sheet.pdf','basemap.at',19],
 ch:['https://wmts.geo.admin.ch/1.0.0/{L}/default/{T}/3857/{z}/{x}/{y}.{E}','© '+straturi_a('https://www.swisstopo.admin.ch','swisstopo'),'liber, cu menționarea sursei','https://www.geo.admin.ch/en/general-terms-of-use-fsdi','swisstopo',18],
 fr:['https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER={L}&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/{E}','© '+straturi_a('https://www.ign.fr','IGN')+' (Licence Ouverte)','Licence Ouverte 2.0','https://cartes.gouv.fr/cgu','IGN Franța',18],
 nl:['https://service.pdok.nl/{L}/EPSG:3857/{z}/{x}/{y}.{E}',straturi_a('https://www.pdok.nl','PDOK')+': Kadaster, Beeldmateriaal.nl (CC BY 4.0)','CC BY 4.0','https://www.pdok.nl/copyright','PDOK Olanda',19],
 no:['https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png','© '+straturi_a('https://www.kartverket.no','Kartverket')+' (CC BY 4.0)','CC BY 4.0','https://proxy.kartverket.no/en/api-and-data/terms-of-use','Kartverket',18],
 es:['https://www.ign.es/wmts/{L}&SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg',straturi_a('https://www.ign.es','CC BY 4.0 ign.es'),'CC BY 4.0','https://www.ign.es/web/resources/docs/IGNCnig/FOOT-Condiciones_Uso_eng.pdf','IGN Spania',18],
 esw:['https://www.ign.es/wms/pnoa-historico',straturi_a('https://www.ign.es','CC BY 4.0 ign.es'),'CC BY 4.0','https://www.ign.es/web/resources/docs/IGNCnig/FOOT-Condiciones_Uso_eng.pdf','IGN Spania',18,'','1.1.1'],
 jp:['https://cyberjapandata.gsi.go.jp/xyz/{L}/{z}/{x}/{y}.{E}',straturi_a('https://maps.gsi.go.jp/development/ichiran.html','地理院タイル (GSI)'),'condițiile GSI (cu menționarea sursei)','https://maps.gsi.go.jp/development/ichiran.html','GSI Japonia',18],
 au:['https://services.ga.gov.au/gis/rest/services/NationalBaseMap/MapServer/tile/{z}/{y}/{x}','© Commonwealth of Australia ('+straturi_a('https://www.ga.gov.au','Geoscience Australia')+'), CC BY 4.0','CC BY 4.0','https://www.ga.gov.au/copyright','Geoscience Australia',16],
 ca:['https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps/{L}/MapServer/tile/{z}/{y}/{x}',straturi_a('https://open.canada.ca/data/en/dataset/296de17c-001c-4435-8f9a-f5acab632e85','Natural Resources Canada')+' (Open Government Licence – Canada)','Open Government Licence – Canada','https://open.canada.ca/data/en/dataset/296de17c-001c-4435-8f9a-f5acab632e85','NRCan',17],
 jrc:['https://storage.googleapis.com/global-surface-water/tiles2021/{L}/{z}/{x}/{y}.png','Sursa: '+straturi_a('https://global-surface-water.appspot.com','EC JRC/Google'),'folosire liberă (Copernicus)','https://global-surface-water.appspot.com/download','JRC Global Surface Water',13],
 nlcd:['https://www.mrlc.gov/geoserver/mrlc_display/wms','NLCD 2021, '+straturi_a('https://www.mrlc.gov','USGS/MRLC'),'domeniu public (SUA)','https://www.mrlc.gov/data-services-page','MRLC NLCD',14,'','1.1.1']};
/* zone acoperite: [sud, vest, nord, est, lat, lon, zoom de privit] */
const straturi_R={ch:[45.8,5.9,47.9,10.55,46.62,8.04,11],fr:[41,-5.5,51.3,9.8,48.85,2.35,11],at:[46.3,9.4,49.1,17.2,47.27,11.39,12],nl:[50.7,3.2,53.7,7.3,52.37,4.9,11],
 no:[57.8,4,71.3,31.3,60.39,5.32,11],es:[27.5,-18.5,44,4.6,40.42,-3.7,11],jp:[20,122,46,154,35.68,139.76,11],au:[-45,112,-9,154,-33.87,151.2,11],ca:[41.6,-141,83.5,-52,45.42,-75.7,11],
 us:[17,-180,72,-64,36.1,-112.1,11],usc:[24,-125,50,-66,38.9,-77.03,9],eu:[24,-36,80,43,44,9,6],ea:[20,-36,80,45,52,3,7]};
/* strat: [id, sursă, parametru, nume, descriere, opțiuni: o=transparent peste, r=zonă, v=exemplu, z=zoom minim, n=nivel, e=tip,
   d=zile de întârziere (cu dată), y=[an min, max, implicit, pas], f=sufix de an, t=timp fix, x=notă în atribuire] */
const straturi_C=[
['trasee','🥾 Drumeție și bicicletă','',[
 ['hike','wt','hiking','Trasee de drumeție','Marcaje turistice din OpenStreetMap, în toată lumea.',{o:1,v:[45.42,25.5,12]}],
 ['cycle','wt','cycling','Trasee cicloturistice','Rute de biciclete locale, naționale și EuroVelo.',{o:1}],
 ['mtb','wt','mtb','Trasee de mountain bike','Rute MTB marcate.',{o:1}],
 ['ride','wt','riding','Trasee de călărie','Rute ecvestre marcate.',{o:1}],
 ['skate','wt','skating','Trasee pentru role','Rute pentru role.',{o:1,v:[47.05,8.3,8]}],
 ['schi','wt','slopes','Pârtii de schi','Pârtii și trasee de iarnă.',{o:1,v:[45.59,25.54,13]}],
 ['piste','cyc','cyclosm-lite','Piste pentru biciclete','Piste și benzi pentru biciclete (CyclOSM).',{o:1,z:11,v:[44.44,26.1,13]}],
 ['chw','ch','ch.swisstopo.swisstlm3d-wanderwege','Elveția: drumeții marcate','Rețeaua oficială de poteci.',{o:1,r:'ch'}],
 ['chv','ch','ch.astra.veloland','Elveția: rute cicliste','Rutele naționale și regionale.',{o:1,r:'ch'}],
 ['chm','ch','ch.astra.mountainbikeland','Elveția: rute MTB','Trasee de mountain bike.',{o:1,r:'ch'}],
 ['chi','ch','ch.astra.winterwanderwege','Elveția: drumeții de iarnă','Poteci întreținute iarna.',{o:1,r:'ch'}],
 ['chr','ch','ch.astra.schneeschuhwanderwege','Elveția: rachete de zăpadă','Trasee pentru rachete de zăpadă.',{o:1,r:'ch'}]]],
['sine','🚆 Căi ferate','Linii din OpenStreetMap, desenate de OpenRailwayMap.',[
 ['rail','orm','standard','Rețeaua feroviară','Linii, stații, metrou și tramvai.',{o:1}],
 ['rvit','orm','maxspeed','Viteze maxime','Viteza permisă pe fiecare linie.',{o:1}],
 ['rsem','orm','signals','Semnalizare','Sisteme de semnalizare.',{o:1}],
 ['rel','orm','electrification','Electrificare','Tipul de alimentare electrică.',{o:1}],
 ['reca','orm','gauge','Ecartament','Distanța dintre șine.',{o:1}]]],
['mare','⚓ Pe mare','Straturile EMODnet acoperă apele Europei. Nu sunt hărți de navigație.',[
 ['seamark','sea','seamark','Semne nautice','Balize, geamanduri, porturi (OpenSeaMap).',{o:1,z:9,v:[44.16,28.66,13]}],
 ['trafic','emh','routedensity_allavg','Trafic naval','Densitatea rutelor navelor.',{o:1,r:'ea'}],
 ['cabluri','emh','telecablesactual','Cabluri de telecomunicații','Cabluri submarine de internet și telefonie.',{o:1,r:'ea'}],
 ['curent','emh','powercables','Cabluri electrice','Cabluri electrice submarine.',{o:1,r:'ea'}],
 ['conducte','emh','pipelines','Conducte','Conducte pe fundul mării.',{o:1,r:'ea'}],
 ['eolian','emh','windfarms','Parcuri eoliene','Parcuri eoliene pe mare.',{o:1,r:'ea'}],
 ['platforme','emh','platforms','Platforme marine','Platforme de petrol și gaze.',{o:1,r:'ea'}],
 ['faruri','emh','lighthouses','Faruri','Faruri din Europa.',{o:1,r:'ea'}],
 ['epave','emh','wwshipwrecks','Epave','Epave cunoscute din toată lumea.',{o:1}],
 ['porturi','emh','portlocations','Porturi','Porturile din Europa.',{o:1,r:'ea'}],
 ['natura','emh','natura2000areas','Natura 2000 pe mare','Arii protejate marine și de coastă.',{o:1,r:'ea'}],
 ['protejat','emh','nationallydesignatedareas','Arii protejate naționale','Numai cele marine și de coastă.',{o:1,r:'ea'}],
 ['scaldat','emh','bathingwaters','Ape de îmbăiere','Locuri de scăldat monitorizate.',{o:1,r:'ea'}]]],
['topo','⛰ Topografie și relief','',[
 ['otm','otm','','OpenTopoMap','Hartă topografică cu curbe de nivel, toată lumea.',{v:[45.41,25.46,13]}],
 ['cyc','cyc','cyclosm','CyclOSM','Hartă pentru bicicliști, cu relief și piste.',{}],
 ['teren','eox','terrain_3857','Teren EOX','Relief și acoperirea solului, fără etichete.',{}],
 ['teren2','eox','terrain-light_3857','Teren EOX deschis','Fundal pal, bun sub trasee.',{}],
 ['umbra','jp','earthhillshade','Umbrirea reliefului','Relief umbrit global (GSI), util peste altă hartă.',{o:1,n:8}],
 ['aster','gibs','ASTER_GDEM_Color_Shaded_Relief','Relief în culori','Altitudini colorate din ASTER GDEM.',{n:12,e:'jpg'}],
 ['ursh','usgs','USGSShadedReliefOnly','SUA: relief umbrit','Umbrirea reliefului din SUA.',{r:'us'}],
 ['ushy','usgs','USGSHydroCached','SUA: ape','Râuri și lacuri din SUA.',{o:1,r:'us'}],
 ['frpante','fr','GEOGRAPHICALGRIDSYSTEMS.SLOPES.MOUNTAIN','Franța: pante la munte','Pante peste 30°, util la drumețiile de iarnă.',{o:1,r:'fr',n:16,v:[45.89,6.89,12]}],
 ['jpumbra','jp','hillshademap','Japonia: relief umbrit','Umbrirea reliefului din Japonia.',{r:'jp',n:16}],
 ['jprosu','jp','sekishoku','Japonia: relief roșu','Hartă „Sekishoku”: forme ale terenului în roșu.',{r:'jp',n:14,v:[35.36,138.73,12]}],
 ['jpculori','jp','relief','Japonia: relief în culori','Altitudine și adâncimi.',{r:'jp',n:15,x:'海域部は海上保安庁海洋情報部の資料を使用して作成'}],
 ['churme','ch','ch.swisstopo.swissalti3d-reliefschattierung','Elveția: relief fin','Umbrire din modelul swissALTI3D.',{r:'ch'}]]],
['adanc','🌊 Fundul mărilor','Adâncimile nu se folosesc la navigație.',[
 ['gebco','geb','GEBCO_LATEST','GEBCO: relief umbrit','Fundul tuturor oceanelor.',{}],
 ['gebco2','geb','GEBCO_LATEST_2','GEBCO: adâncimi în culori','Culori după adâncime.',{}],
 ['gheata','geb','GEBCO_LATEST_SUB_ICE_TOPO','GEBCO: sub gheață','Relieful de sub calotele Antarcticii și Groenlandei.',{v:[-75,0,3]}],
 ['emb','emb','mean_multicolour','EMODnet: adâncimi','Mările Europei, în culori.',{o:1,r:'eu'}],
 ['embu','emb','mean_atlas_land','EMODnet: mare și uscat','Adâncimi cu uscatul colorat.',{r:'eu'}],
 ['embc','emb','mean_rainbowcolour','EMODnet: curcubeu','Contrast mare între adâncimi.',{o:1,r:'eu'}],
 ['gmrt','gmrt','GMRT','GMRT: relief oceanic','Sondaje de înaltă rezoluție de pe nave.',{}],
 ['bmbat','gibs','BlueMarble_ShadedRelief_Bathymetry','Blue Marble cu adâncimi','Pământul NASA cu relief și batimetrie.',{n:8,e:'jpg'}]]],
['sat','🛰 Satelit și aerofotografii','',[
 ['s2','s2','s2cloudless_3857','Sentinel-2 fără nori (2016)','Mozaic satelitar al lumii, detaliu de 10 m.',{}],
 ['etichete','eox','overlay_bright_3857','Nume peste satelit','Localități, drumuri, granițe.',{o:1}],
 ['eoxbm','eox','bluemarble_3857','Blue Marble (EOX)','Pământul întreg, fără nori.',{n:8}],
 ['bm','gibs','BlueMarble_NextGeneration','Blue Marble (NASA)','Pământul în culori, Next Generation.',{n:8,e:'jpg'}],
 ['ussat','usgs','USGSImageryOnly','SUA: imagini aeriene','Ortofotografii USGS.',{r:'us'}],
 ['frsat','fr','ORTHOIMAGERY.ORTHOPHOTOS','Franța: ortofotografii','Imagini aeriene IGN.',{r:'fr',e:'jpeg'}],
 ['chsat','ch','ch.swisstopo.swissimage','Elveția: SWISSIMAGE','Imagini aeriene swisstopo.',{r:'ch',e:'jpeg'}],
 ['atsat','at','bmaporthofoto30cm','Austria: ortofoto','Imagini aeriene la 30 cm.',{r:'at',e:'jpeg'}],
 ['nlsat','nl','hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR','Olanda: ortofoto','Imagini aeriene recente.',{r:'nl',e:'jpeg'}],
 ['essat','es','pnoa-ma?LAYER=OI.OrthoimageCoverage','Spania: ortofoto PNOA','Imagini aeriene recente.',{r:'es'}],
 ['jpsat','jp','seamlessphoto','Japonia: fotografii aeriene','Aerofotografii și satelit.',{r:'jp',e:'jpg',x:'Landsat8画像（GSI,TSIC,GEO Grid/AIST）, Landsat8画像（courtesy of the U.S. Geological Survey）, 海底地形（GEBCO）'}]]],
['azi','🌍 Planeta azi (NASA)','Imagini din satelit pentru o zi aleasă (ora UTC). Datele apar cu o zi sau câteva zile întârziere; ◀ ▶ schimbă ziua.',[
 ['noaa20','gibs','VIIRS_NOAA20_CorrectedReflectance_TrueColor','Pământul ieri (NOAA-20)','Culori naturale, cu nori, furtuni și fum.',{e:'jpg',d:1}],
 ['noaa21','gibs','VIIRS_NOAA21_CorrectedReflectance_TrueColor','Pământul ieri (NOAA-21)','Al doilea satelit, altă oră de trecere.',{e:'jpg',d:1}],
 ['aqua','gibs','MODIS_Aqua_CorrectedReflectance_TrueColor','Pământul ieri (Aqua)','Satelitul Aqua, după-amiaza.',{e:'jpg',d:1}],
 ['noapte','gibs','VIIRS_NOAA20_DayNightBand','Noaptea din satelit','Lumini, nori și Lună pe fața de noapte.',{n:7,d:1}],
 ['foc','gibsw','VIIRS_NOAA20_Thermal_Anomalies_375m_All,VIIRS_NOAA21_Thermal_Anomalies_375m_All','Incendii detectate','Puncte calde văzute de sateliți (nu toate sunt incendii).',{o:1,d:1}],
 ['zapada','gibs','VIIRS_NOAA20_NDSI_Snow_Cover','Zăpada','Acoperirea cu zăpadă.',{o:1,n:8,d:1}],
 ['inundatii','gibs','VIIRS_Combined_Flood_2-Day','Inundații','Apă în plus în ultimele 2 zile.',{o:1,n:9,d:1}],
 ['tmare','gibs','GHRSST_L4_MUR_Sea_Surface_Temperature','Temperatura mării','Temperatura apei la suprafață.',{o:1,n:7,d:2}],
 ['tanom','gibs','GHRSST_L4_MUR_Sea_Surface_Temperature_Anomalies','Mare mai caldă sau mai rece','Abaterea față de medie.',{o:1,n:7,d:2}],
 ['gheturi','gibs','GHRSST_L4_MUR_Sea_Ice_Concentration','Gheața de pe mări','Concentrația banchizei.',{o:1,n:7,d:2,v:[78,0,3]}],
 ['clorofila','gibs','OCI_PACE_Chlorophyll_a','Clorofila din ocean','Fitoplancton, satelitul PACE.',{o:1,n:7,d:2}]]],
['mediu','🌱 Aer, sol și apă','Hărți tematice din date de satelit și modele.',[
 ['tsol','gibs','MODIS_Aqua_Land_Surface_Temp_Day','Temperatura solului','Ziua, suprafața uscatului.',{o:1,n:7,d:1}],
 ['praf','gibs','MODIS_Combined_Value_Added_AOD','Aerosoli în aer','Praf, fum și ceață.',{o:1,n:6,d:2}],
 ['fum','gibs','OMPS_NOAA20_NadirMapper_AerosolIndex_380','Fum și cenușă','Indicele de aerosoli absorbanți.',{o:1,n:6,d:1}],
 ['no2','gibs','TROPOMI_L2_Nitrogen_Dioxide_Tropospheric_Column','Dioxid de azot','Poluarea din trafic și industrie.',{o:1,n:6,d:2}],
 ['umed','gibs','SMAP_L4_Analyzed_Surface_Soil_Moisture','Umiditatea solului','Apă în primii centimetri de sol.',{o:1,n:6,d:4}],
 ['verde','gibs','VIIRS_NOAA20_NDVI_8Day','Vegetație (NDVI)','Cât de verde e pământul, pe 8 zile.',{o:1,n:8,d:2}],
 ['teren3','gibs','MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual','Acoperirea terenului','Păduri, culturi, orașe (date anuale).',{o:1,n:8}],
 ['oameni','gibs','GPW_Population_Density_2020','Densitatea populației','Oameni pe km² în 2020.',{o:1,n:7}],
 ['cladiri','gibs','Landsat_Human_Built-up_And_Settlement_Extent','Zone construite','Așezări văzute de Landsat.',{o:1,n:12}],
 ['apa','jrc','occurrence','Apă de suprafață 1984–2021','Cât de des a fost apă într-un loc.',{o:1}],
 ['apa2','jrc','change','Apă: ce s-a schimbat','Unde s-a pierdut sau a apărut apă.',{o:1}],
 ['apa3','jrc','seasonality','Apă: câte luni pe an','Ape permanente și sezoniere.',{o:1}],
 ['apa4','jrc','transitions','Apă: transformări','Lacuri noi, pierdute, sezoniere.',{o:1}],
 ['ussol','nlcd','NLCD_2021_Land_Cover_L48','SUA: acoperirea terenului','Clasificare la 30 m.',{o:1,r:'usc'}]]],
['vechi','📜 Hărți vechi','Cum arătau locurile înainte.',[
 ['cassini','fr','BNF-IGNF_GEOGRAPHICALGRIDSYSTEMS.CASSINI','Franța, secolul XVIII','Harta familiei Cassini.',{r:'fr',z:6,n:14}],
 ['etatmajor','fr','GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR40','Franța, 1820–1866','Harta de stat major.',{r:'fr',z:6,n:15,e:'jpeg'}],
 ['fr50','fr','ORTHOIMAGERY.ORTHOPHOTOS.1950-1965','Franța, 1950–1965','Aerofotografii vechi.',{r:'fr'}],
 ['dufour','ch','ch.swisstopo.hiks-dufour','Elveția, 1845–1865','Harta Dufour.',{r:'ch',v:[46.95,7.45,12]}],
 ['siegfried','ch','ch.swisstopo.hiks-siegfried','Elveția, 1870–1949','Atlasul Siegfried.',{r:'ch',y:[1870,1949,1900,10],v:[46.95,7.45,13]}],
 ['timp','ch','ch.swisstopo.zeitreihen','Elveția: călătorie în timp','Harta oficială din anul ales (1844–2021).',{r:'ch',y:[1845,2021,1900,10],f:'1231',v:[47.37,8.54,13]}],
 ['ch46','ch','ch.swisstopo.swissimage-product_1946','Elveția din aer, 1946','Aerofotografii din 1946.',{r:'ch',t:'1946',e:'jpeg',v:[47.37,8.54,13]}],
 ['es50','es','primera-edicion-mtn?LAYER=mtn50-edicion1','Spania, prima hartă MTN50','Prima ediție a hărții naționale.',{r:'es'}],
 ['es56','esw','AMS_1956-1957','Spania din aer, 1956–57','Aerofotografii „vuelo americano”.',{r:'es'}],
 ['jp45','jp','ort_USA10','Japonia, 1945–1950','Aerofotografii de după război (SUA).',{r:'jp',z:10,n:17}],
 ['jp61','jp','ort_old10','Japonia, 1961–1969','Aerofotografii.',{r:'jp',z:10,n:17}],
 ['jp74','jp','gazo1','Japonia, 1974–1978','Aerofotografii color.',{r:'jp',z:10,n:17,e:'jpg'}]]],
['nat','🗺 Hărți naționale','Hărți de fond de la institutele de cartografie.',[
 ['de','bkg','web','TopPlusOpen (Germania, lume)','Hartă oficială germană, detaliată în Europa.',{}],
 ['degri','bkg','web_grau','TopPlusOpen gri','Fundal gri, bun sub alte straturi.',{}],
 ['delum','bkg','web_light','TopPlusOpen deschis','Fundal deschis, discret.',{}],
 ['at','at','geolandbasemap','Austria: basemap.at','Harta administrației austriece.',{r:'at'}],
 ['chh','ch','ch.swisstopo.pixelkarte-farbe','Elveția: harta națională','Harta topografică swisstopo.',{r:'ch',e:'jpeg'}],
 ['frh','fr','GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2','Franța: Plan IGN','Harta actuală IGN.',{r:'fr'}],
 ['nlh','nl','brt/achtergrondkaart/wmts/v2_0/standaard','Olanda: hartă de fond','Harta oficială (BRT).',{r:'nl'}],
 ['noh','no','','Norvegia: topografică','Harta Kartverket.',{r:'no'}],
 ['esh','es','mapa-raster?LAYER=MTN','Spania: harta MTN','Harta topografică națională.',{r:'es'}],
 ['ush','usgs','USGSTopo','SUA: USGS Topo','Harta topografică USGS.',{r:'us'}],
 ['jph','jp','std','Japonia: GSI standard','Harta oficială japoneză.',{r:'jp'}],
 ['jppal','jp','pale','Japonia: GSI pal','Varianta discretă.',{r:'jp'}],
 ['auh','au','','Australia: hartă de fond','National Base Map.',{r:'au'}],
 ['cah','ca','CBMT_CBCT_GEOM_3857','Canada: hartă de fond','Canada Base Map (fără nume).',{r:'ca'}],
 ['canume','ca','CBMT_TXT_3857','Canada: nume de locuri','Etichete pentru harta canadiană.',{o:1,r:'ca'}]]]];
const straturi_on=new Map();let straturi_ctl=null,straturi_nr=0,straturi_cat='trasee',straturi_say=()=>{},straturi_upd=()=>{};
const straturi_find=id=>{for(const c of straturi_C)for(const x of c[3])if(x[0]===id)return x;return null};
const straturi_day=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
const straturi_time=x=>x[5].d!=null?straturi_day(x[5].d):x[5].y?x[5].y[2]:null;
const straturi_url=(x,t)=>{const s=straturi_S[x[1]],o=x[5],tv=o.t||(t==null?'current':t+(o.f||''));
 return s[0].replace('{L}',x[2]).replace('{E}',o.e||s[6]||'png').replace('{D}',t==null?'':t+'/').replace('{N}',o.n||s[5]).replace('{T}',tv)};
function straturi_make(x,t,op){const s=straturi_S[x[1]],o=x[5];
 const opt={opacity:op,zIndex:(o.o?130:30)+ ++straturi_nr,maxZoom:19,maxNativeZoom:o.n||s[5],attribution:s[1]+(o.x?' · '+o.x:'')};
 if(o.r){const r=straturi_R[o.r];opt.bounds=[[r[0],r[1]],[r[2],r[3]]]}
 if(o.z)opt.minZoom=o.z;
 if(!s[7])return L.tileLayer(straturi_url(x,t),opt);
 return L.tileLayer.wms(s[0],Object.assign(opt,{layers:x[2],format:'image/png',transparent:true,version:s[7]},t==null?{}:{time:t}))}
/* la adăugare, mergem în zona acoperită numai dacă harta nu o arată deja destul de aproape */
function straturi_fly(x,force){const o=x[5],r=o.r&&straturi_R[o.r],v=o.v||r&&r.slice(4),z=map.getZoom();
 if(force){if(v)map.setView([v[0],v[1]],v[2]);return}
 if(r&&(!map.getBounds().intersects([[r[0],r[1]],[r[2],r[3]]])||z<v[2]-4))map.setView([v[0],v[1]],v[2]);
 else if(o.z&&z<o.z){if(v&&z<o.z-2)map.setView([v[0],v[1]],v[2]);else map.setZoom(o.z)}}
const straturi_save=()=>{if(straturi_on.size)store.set(straturi_KEY,[...straturi_on].map(([id,e])=>[id,e.op,e.x[5].y?e.t:null]))};
function straturi_add(id,op,t,stay){const x=straturi_find(id);if(!x||!map||straturi_on.has(id))return;
 const y=x[5].y;op=op>=.2&&op<=1?op:1;t=y&&t>=y[0]&&t<=y[1]?t:straturi_time(x);
 const l=straturi_make(x,t,op),e={x,l,op,t,ok:0,bad:0};
 l.on('loading',()=>{e.ok=e.bad=0}).on('tileload',()=>{e.ok++}).on('tileerror',()=>{e.bad++}).on('load',()=>{if(e.bad)straturi_say(e.ok?`Unele bucăți din „${x[3]}” lipsesc: zonă fără date, rețea sau server ocupat.`:`„${x[3]}” nu a trimis imagini pentru zona aceasta. Mută harta, schimbă data sau încearcă mai târziu.`)});
 straturi_css();straturi_on.set(id,e);l.addTo(map);if(!stay)straturi_fly(x);straturi_save();straturi_sync()}
function straturi_del(id,all){const e=straturi_on.get(id);if(!e)return;map.removeLayer(e.l);e.l.off();straturi_on.delete(id);if(!all)straturi_save();straturi_sync()}
function straturi_clear(){for(const id of[...straturi_on.keys()])straturi_del(id,true)}
function straturi_op(id,d){const e=straturi_on.get(id);if(!e)return;e.op=Math.max(.2,Math.min(1,Math.round((e.op+d)*5)/5));e.l.setOpacity(e.op);straturi_save();straturi_upd()}
function straturi_step(id,d){const e=straturi_on.get(id);if(!e)return;const o=e.x[5],old=e.t;
 if(o.d!=null){const t=new Date(Date.parse(e.t)+d*864e5).toISOString().slice(0,10);e.t=t>straturi_day(0)?e.t:t}
 else e.t=Math.max(o.y[0],Math.min(o.y[1],e.t+d*o.y[3]));
 if(e.t===old)return;
 if(straturi_S[e.x[1]][7])e.l.setParams({time:e.t});else e.l.setUrl(straturi_url(e.x,e.t));
 straturi_save();straturi_upd()}
/* butonul mic de pe hartă: câte straturi sunt puse și ✕ pentru toate */
function straturi_sync(){const n=straturi_on.size;
 if(!n){if(straturi_ctl){straturi_ctl.remove();straturi_ctl=null}}
 else{if(!straturi_ctl){const open=B('',()=>openSec('straturi')),x=B('✕',()=>{straturi_clear();straturi_say('Am scos toate straturile.')}),box=el('div',{className:'leaflet-bar straturi_badge'},open,x);
   open.setAttribute('aria-label','Deschide „Straturi de hartă”');x.setAttribute('aria-label','Scoate toate straturile');
   L.DomEvent.disableClickPropagation(box);straturi_ctl=L.control({position:'topleft'});straturi_ctl.onAdd=()=>box;straturi_ctl.open=open;straturi_ctl.addTo(map)}
  straturi_ctl.open.textContent='🧭 '+n}
 straturi_upd()}
function straturi_css(){if(document.getElementById('straturicss'))return;
 document.head.append(el('style',{id:'straturicss',textContent:`#mod-straturi [hidden]{display:none!important}#mod-straturi .bar>*{margin:2px}
.straturi_c{margin:8px 0;padding:8px 10px;border:1px solid var(--ln);border-radius:10px}.straturi_c.straturi_sel{border-color:#ffb703;border-width:2px}
.straturi_c b,.straturi_c>small{display:block;overflow-wrap:anywhere}.straturi_c .bar{margin:6px 0;align-items:center}.straturi_c span{min-width:3.4em;text-align:center}
.straturi_badge{display:flex;background:#fff}.straturi_badge button{color:#101828;background:#fff;border:0;border-radius:0;padding:6px 9px;font-weight:700;white-space:nowrap}`}))}
function straturi_show(){reveal($('map'));map.invalidateSize();$('map').scrollIntoView({block:'center'})}
const straturi_link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t});
function mod_straturi(){start();
 const srcLinks=()=>{const seen=new Set(),k=[];for(const s of Object.values(straturi_S))if(!seen.has(s[4])){seen.add(s[4]);k.push(k.length?' · ':' ',straturi_link(s[4],s[3]))}return el('small',{},'Surse și condiții de folosire:',...k)};
 if(!map){panel(straturi_T,P('Harta nu s-a putut încărca (verifică internetul), așa că straturile nu pot fi puse acum.'),srcLinks());return}
 straturi_css();
 const msg=el('p'),act=el('div',{className:'bar'}),chips=el('div',{className:'bar'}),list=el('div'),rows=[];
 msg.setAttribute('role','status');
 const say=t=>{msg.textContent=t};
 const bMap=B('🗺 Vezi harta',straturi_show),
  bAll=B('✕ Scoate toate',()=>{straturi_clear();say('Am scos toate straturile.');bMap.focus()}),
  bHere=B('📍 Locul ales',()=>{const p=placeNow();if(!p){say('Alege întâi un loc pe hartă sau o cameră.');return}map.setView([+p.la,+p.lo],12);straturi_show()}),
  bBack=B('↺ Straturile de data trecută',()=>{let n=0;for(const a of store.get(straturi_KEY,[]))if(Array.isArray(a)){straturi_add(a[0],a[1],a[2],true);n++}say(n?'Am repus straturile. Folosește „📍 Zonă” dacă un strat nu se vede.':'Nu am ce repune.');bMap.focus()});
 const row=x=>{const[id,src,,name,desc,o]=x,s=straturi_S[src],timed=o.d!=null||o.y;
  const bOn=B('',()=>{if(straturi_on.has(id)){straturi_del(id);say('Scos: '+name+'.')}else{straturi_add(id);say(o.z&&map.getZoom()<o.z?`„${name}” se vede de la zoom ${o.z}: apropie harta.`:'Adăugat: '+name+'. Apasă „🗺 Vezi harta”.')}});
  const bZone=(o.r||o.v)&&B(o.r?'📍 Zonă':'📍 Exemplu',()=>{if(!straturi_on.has(id))straturi_add(id);straturi_fly(x,true);straturi_show()});
  const less=B('−',()=>straturi_op(id,-.2)),more=B('+',()=>straturi_op(id,.2)),pc=el('span'),ctl=el('div',{className:'bar'},'Opacitate ',less,pc,more);
  less.setAttribute('aria-label','Mai transparent: '+name);more.setAttribute('aria-label','Mai opac: '+name);
  let tm=null,lbl=null;
  if(timed){const prev=B('◀',()=>straturi_step(id,-1)),next=B('▶',()=>straturi_step(id,1));lbl=el('span');
   prev.setAttribute('aria-label',(o.y?'Ani în urmă: ':'Ziua precedentă: ')+name);next.setAttribute('aria-label',(o.y?'Ani înainte: ':'Ziua următoare: ')+name);
   tm=el('div',{className:'bar'},o.y?'Anul ':'Data ',prev,lbl,next)}
  const card=el('div',{className:'straturi_c'},el('b',{textContent:name}),el('small',{textContent:desc}),
   el('div',{className:'bar'},bOn,...(bZone?[bZone]:[])),ctl,...(tm?[tm]:[]),el('small',{},'Licență: '+s[2]+' · ',straturi_link('condiții',s[3])));
  card.dataset.id=id;
  const upd=()=>{const e=straturi_on.get(id);bOn.textContent=e?'✓ Pe hartă – scoate':'➕ Adaugă';bOn.setAttribute('aria-pressed',String(!!e));
   card.className=e?'straturi_c straturi_sel':'straturi_c';ctl.hidden=!e;if(tm)tm.hidden=!e;
   if(e){pc.textContent=Math.round(e.op*100)+'%';if(lbl)lbl.textContent=o.y?e.t:e.t.split('-').reverse().join('.')}};
  return{card,upd}};
 const upd=()=>{for(const r of rows)r.upd();
  act.replaceChildren(...(straturi_on.size?['Pe hartă:']:[]),...[...straturi_on].map(([id,e])=>{const b=B(e.x[3]+' ✕',()=>{straturi_del(id);say('Scos: '+e.x[3]+'.');(straturi_on.size?bAll:bMap).focus()});b.setAttribute('aria-label','Scoate '+e.x[3]);return b}));
  bAll.hidden=!straturi_on.size;bBack.hidden=!!straturi_on.size||!store.get(straturi_KEY,[]).length};
 const note=el('p'),cats=straturi_C.map(c=>{const b=B(c[1],()=>pick(c));b.dataset.c=c[0];return b});
 const pick=c=>{straturi_cat=c[0];for(const b of cats){const on=b.dataset.c===c[0];b.className=on?'on':'';b.setAttribute('aria-pressed',String(on))}
  note.textContent=c[2];note.hidden=!c[2];rows.splice(0,rows.length,...c[3].map(row));list.replaceChildren(...rows.map(r=>r.card));upd()};
 chips.append(...cats);
 straturi_say=say;straturi_upd=upd;onStop(()=>{straturi_say=straturi_upd=()=>{}});
 panel(straturi_T,
  P('Pune peste harta aplicației trasee, căi ferate, mare, relief, imagini din satelit, hărți vechi și naționale. Nimic nu se încarcă până nu apeși „Adaugă”; serverul stratului vede atunci ce zonă de hartă privești. Atribuirea apare în colțul hărții.'),
  el('div',{className:'bar'},bMap,bHere,bAll,bBack),msg,act,chips,note,list,
  P('Nu folosi aceste hărți pentru navigație sau pentru decizii de siguranță. Imaginile NASA sunt oferite de Global Imagery Browse Services (GIBS), parte a NASA ESDIS.'),srcLinks());
 pick(straturi_C.find(c=>c[0]===straturi_cat)||straturi_C[0])}
