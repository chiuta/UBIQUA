# cc: Nume,lat,lon[,alte nume sau indicative separate cu /]
D="""US:New York,40.71,-74.01,WABC/WCBS/WNBC/WNYW/NYC;Los Angeles,34.05,-118.24,KABC/KCBS/KNBC/KTTV;Chicago,41.88,-87.63,WLS/WBBM/WMAQ/WFLD;Houston,29.76,-95.37,KTRK/KRIV/KHOU/KPRC/KIAH/KUHT/HTV;Phoenix,33.45,-112.07;Philadelphia,39.95,-75.17;San Antonio,29.42,-98.49;San Diego,32.72,-117.16;Dallas,32.78,-96.80,Fort Worth;San Jose,37.34,-121.89;Austin,30.27,-97.74;Jacksonville,30.33,-81.66;Columbus,39.96,-83.00;Charlotte,35.23,-80.84;Indianapolis,39.77,-86.16;San Francisco,37.77,-122.42,KGO/KPIX/KTVU;Seattle,47.61,-122.33;Denver,39.74,-104.99;Washington,38.91,-77.04;Boston,42.36,-71.06;Nashville,36.16,-86.78;Detroit,42.33,-83.05;Portland,45.52,-122.68;Las Vegas,36.17,-115.14;Memphis,35.15,-90.05;Baltimore,39.29,-76.61;Milwaukee,43.04,-87.91;Atlanta,33.75,-84.39;Miami,25.76,-80.19;Minneapolis,44.98,-93.27;New Orleans,29.95,-90.07;Cleveland,41.50,-81.69;Tampa,27.95,-82.46;Orlando,28.54,-81.38;Pittsburgh,40.44,-80.00;St. Louis,38.63,-90.20,Saint Louis;Kansas City,39.10,-94.58;Sacramento,38.58,-121.49;Salt Lake City,40.76,-111.89;Honolulu,21.31,-157.86
CA:Toronto,43.65,-79.38;Montreal,45.50,-73.57,Montréal;Vancouver,49.28,-123.12;Calgary,51.05,-114.07;Ottawa,45.42,-75.70;Edmonton,53.55,-113.49;Winnipeg,49.90,-97.14;Quebec,46.81,-71.21,Québec
MX:Mexico City,19.43,-99.13,Ciudad de México/CDMX;Guadalajara,20.67,-103.35;Monterrey,25.69,-100.32;Puebla,19.04,-98.21;Tijuana,32.51,-117.04
GB:London,51.51,-0.13;Manchester,53.48,-2.24;Birmingham,52.49,-1.89;Glasgow,55.86,-4.25;Liverpool,53.41,-2.98;Edinburgh,55.95,-3.19;Belfast,54.60,-5.93;Cardiff,51.48,-3.18
IE:Dublin,53.35,-6.26;Cork,51.90,-8.47
FR:Paris,48.86,2.35;Marseille,43.30,5.37;Lyon,45.76,4.84;Toulouse,43.60,1.44;Nice,43.70,7.27;Nantes,47.22,-1.55;Strasbourg,48.57,7.75;Bordeaux,44.84,-0.58;Lille,50.63,3.07
DE:Berlin,52.52,13.40;Hamburg,53.55,9.99;München,48.14,11.58,Munich;Köln,50.94,6.96,Cologne;Frankfurt,50.11,8.68;Stuttgart,48.78,9.18;Düsseldorf,51.23,6.77;Leipzig,51.34,12.37;Dresden,51.05,13.74
AT:Wien,48.21,16.37,Vienna;Graz,47.07,15.44;Salzburg,47.81,13.04
CH:Zürich,47.38,8.54,Zurich;Genève,46.20,6.14,Geneva/Geneve;Bern,46.95,7.45;Basel,47.56,7.59
NL:Amsterdam,52.37,4.90;Rotterdam,51.92,4.48;Den Haag,52.08,4.30;Utrecht,52.09,5.12
BE:Bruxelles,50.85,4.35,Brussels/Brussel;Antwerpen,51.22,4.40,Antwerp;Liège,50.63,5.57
ES:Madrid,40.42,-3.70;Barcelona,41.39,2.17;Valencia,39.47,-0.38;Sevilla,37.39,-5.98,Seville;Bilbao,43.26,-2.93;Málaga,36.72,-4.42;Zaragoza,41.65,-0.89
PT:Lisboa,38.72,-9.14,Lisbon;Porto,41.15,-8.61
IT:Roma,41.90,12.50,Rome;Milano,45.46,9.19,Milan;Napoli,40.85,14.27,Naples;Torino,45.07,7.69,Turin;Palermo,38.12,13.36;Bologna,44.49,11.34;Firenze,43.77,11.26,Florence;Venezia,45.44,12.32,Venice;Bari,41.12,16.87;Catania,37.50,15.09
GR:Athens,37.98,23.73,Athina/Αθήνα;Thessaloniki,40.64,22.94
CY:Nicosia,35.17,33.37
RO:București,44.43,26.10,Bucharest/Bucuresti;Cluj-Napoca,46.77,23.60,Cluj;Timișoara,45.76,21.23;Iași,47.16,27.59;Constanța,44.18,28.63;Craiova,44.32,23.80;Brașov,45.66,25.61;Galați,45.44,28.05;Ploiești,44.94,26.03;Oradea,47.05,21.92;Sibiu,45.80,24.15;Târgu Mureș,46.54,24.56;Baia Mare,47.66,23.58;Buzău,45.15,26.82;Suceava,47.65,26.26;Arad,46.19,21.31;Pitești,44.86,24.87;Bacău,46.57,26.91
MD:Chișinău,47.01,28.86,Chisinau;Bălți,47.76,27.93
BG:Sofia,42.70,23.32;Plovdiv,42.14,24.75;Varna,43.21,27.91
RS:Beograd,44.79,20.45,Belgrade;Novi Sad,45.27,19.83
HR:Zagreb,45.81,15.98;Split,43.51,16.44
SI:Ljubljana,46.06,14.51
BA:Sarajevo,43.86,18.41
MK:Skopje,42.00,21.43
AL:Tirana,41.33,19.82,Tiranë
ME:Podgorica,42.44,19.26
HU:Budapest,47.50,19.04;Debrecen,47.53,21.63;Szeged,46.25,20.15
CZ:Praha,50.08,14.44,Prague;Brno,49.20,16.61
SK:Bratislava,48.15,17.11;Košice,48.72,21.26
PL:Warszawa,52.23,21.01,Warsaw;Kraków,50.06,19.94,Krakow;Łódź,51.76,19.46;Wrocław,51.11,17.04;Gdańsk,54.35,18.65;Poznań,52.41,16.93
UA:Kyiv,50.45,30.52,Kiev;Lviv,49.84,24.03;Odesa,46.48,30.73,Odessa;Kharkiv,49.99,36.23;Dnipro,48.46,35.05
BY:Minsk,53.90,27.57
RU:Moskva,55.76,37.62,Moscow;Sankt-Peterburg,59.93,30.34,Saint Petersburg/St. Petersburg;Novosibirsk,55.01,82.93;Yekaterinburg,56.84,60.61;Kazan,55.80,49.11
LT:Vilnius,54.69,25.28
LV:Riga,56.95,24.11
EE:Tallinn,59.44,24.75
FI:Helsinki,60.17,24.94;Tampere,61.50,23.76
SE:Stockholm,59.33,18.07;Göteborg,57.71,11.97,Gothenburg;Malmö,55.60,13.00
NO:Oslo,59.91,10.75;Bergen,60.39,5.32
DK:København,55.68,12.57,Copenhagen;Aarhus,56.16,10.20
IS:Reykjavík,64.15,-21.94,Reykjavik
TR:İstanbul,41.01,28.98,Istanbul;Ankara,39.93,32.86;İzmir,38.42,27.14,Izmir;Bursa,40.19,29.06;Antalya,36.90,30.70
IL:Jerusalem,31.77,35.21;Tel Aviv,32.09,34.78
JO:Amman,31.95,35.93
LB:Beirut,33.89,35.50
IQ:Baghdad,33.31,44.36;Erbil,36.19,44.01
IR:Tehran,35.69,51.39
SA:Riyadh,24.71,46.68;Jeddah,21.49,39.19
AE:Dubai,25.20,55.27;Abu Dhabi,24.45,54.38
QA:Doha,25.29,51.53
GE:Tbilisi,41.72,44.78
AM:Yerevan,40.18,44.51
AZ:Baku,40.41,49.87
KZ:Almaty,43.24,76.89;Astana,51.17,71.43
UZ:Tashkent,41.30,69.24
IN:Mumbai,19.08,72.88,Bombay;Delhi,28.61,77.21;Bengaluru,12.97,77.59,Bangalore;Kolkata,22.57,88.36;Chennai,13.08,80.27;Hyderabad,17.39,78.49;Ahmedabad,23.02,72.57;Pune,18.52,73.86
PK:Karachi,24.86,67.01;Lahore,31.55,74.34;Islamabad,33.68,73.05
BD:Dhaka,23.81,90.41
LK:Colombo,6.93,79.85
NP:Kathmandu,27.72,85.32
CN:Beijing,39.90,116.41;Shanghai,31.23,121.47;Guangzhou,23.13,113.26;Shenzhen,22.54,114.06;Chengdu,30.57,104.07
HK:Hong Kong,22.32,114.17
TW:Taipei,25.03,121.57;Kaohsiung,22.63,120.30
JP:Tokyo,35.68,139.69;Osaka,34.69,135.50;Nagoya,35.18,136.91;Sapporo,43.06,141.35;Fukuoka,33.59,130.40;Kyoto,35.01,135.77
KR:Seoul,37.57,126.98;Busan,35.18,129.08
MN:Ulaanbaatar,47.89,106.91
TH:Bangkok,13.76,100.50;Chiang Mai,18.79,98.99
VN:Hanoi,21.03,105.85,Hà Nội;Ho Chi Minh,10.82,106.63,Saigon
KH:Phnom Penh,11.56,104.92
MY:Kuala Lumpur,3.14,101.69
SG:Singapore,1.35,103.82
ID:Jakarta,-6.21,106.85;Surabaya,-7.26,112.75;Bandung,-6.92,107.62;Medan,3.60,98.67
PH:Manila,14.60,120.98;Cebu,10.32,123.89;Davao,7.19,125.46
AU:Sydney,-33.87,151.21;Melbourne,-37.81,144.96;Brisbane,-27.47,153.03;Perth,-31.95,115.86;Adelaide,-34.93,138.60;Canberra,-35.28,149.13
NZ:Auckland,-36.85,174.76;Wellington,-41.29,174.78;Christchurch,-43.53,172.64
EG:Cairo,30.04,31.24;Alexandria,31.20,29.92
MA:Casablanca,33.57,-7.59;Rabat,34.02,-6.84
DZ:Alger,36.75,3.06,Algiers
TN:Tunis,36.81,10.18
NG:Lagos,6.52,3.38;Abuja,9.06,7.49
GH:Accra,5.60,-0.19
SN:Dakar,14.72,-17.47
CI:Abidjan,5.36,-4.01
CM:Yaoundé,3.85,11.50,Yaounde;Douala,4.05,9.77
CD:Kinshasa,-4.44,15.27
AO:Luanda,-8.84,13.23
ET:Addis Ababa,9.03,38.74,Addis
KE:Nairobi,-1.29,36.82;Mombasa,-4.04,39.67
UG:Kampala,0.35,32.58
TZ:Dar es Salaam,-6.79,39.21
ZA:Johannesburg,-26.20,28.05;Cape Town,-33.92,18.42;Durban,-29.86,31.02;Pretoria,-25.75,28.19
BR:São Paulo,-23.55,-46.63,Sao Paulo;Rio de Janeiro,-22.91,-43.17;Brasília,-15.79,-47.88,Brasilia;Salvador,-12.97,-38.50;Fortaleza,-3.73,-38.53;Belo Horizonte,-19.92,-43.94;Curitiba,-25.43,-49.27;Recife,-8.05,-34.88;Porto Alegre,-30.03,-51.23;Manaus,-3.12,-60.02
AR:Buenos Aires,-34.60,-58.38;Córdoba,-31.42,-64.18,Cordoba;Rosario,-32.94,-60.65;Mendoza,-32.89,-68.84;Mar del Plata,-38.00,-57.56
CL:Santiago,-33.45,-70.67;Valparaíso,-33.05,-71.62,Valparaiso;Concepción,-36.83,-73.05
PE:Lima,-12.05,-77.04;Arequipa,-16.41,-71.54;Cusco,-13.53,-71.97
CO:Bogotá,4.71,-74.07,Bogota;Medellín,6.24,-75.58,Medellin;Cali,3.45,-76.53;Barranquilla,10.97,-74.80
VE:Caracas,10.48,-66.90;Maracaibo,10.65,-71.61
EC:Quito,-0.18,-78.47;Guayaquil,-2.17,-79.92
BO:La Paz,-16.49,-68.12;Santa Cruz,-17.78,-63.18
PY:Asunción,-25.26,-57.58,Asuncion
UY:Montevideo,-34.90,-56.16
CU:La Habana,23.11,-82.37,Havana
DO:Santo Domingo,18.49,-69.93
PR:San Juan,18.47,-66.11
GT:Guatemala,14.63,-90.51
SV:San Salvador,13.69,-89.22
HN:Tegucigalpa,14.07,-87.19;San Pedro Sula,15.50,-88.03
NI:Managua,12.11,-86.24
CR:San José,9.93,-84.08
PA:Panamá,8.98,-79.52,Panama"""
import json
CITIES=[]
for line in D.split('\n'):
    cc,l=line.split(':',1)
    for c in l.split(';'):
        p=c.split(',');CITIES.append([cc,p[0],float(p[1]),float(p[2]),p[3] if len(p)>3 else ''])
