# UBIQUA pe televizor și pe telefon

Pe televizor aplicația se comandă cu săgețile, OK și Înapoi. Cel mai simplu, fără instalare: deschide în browserul televizorului **https://ubiqua.fediverse.ro/?tv=1** și pune pagina la favorite.

| Aparat | Fișier | Ce îți trebuie |
|---|---|---|
| Android TV, Google TV, telefon Android | [ubiqua.apk](https://github.com/chiuta/UBIQUA/releases/download/aplicatii/ubiqua.apk) | permisiunea „aplicații necunoscute” sau `adb` |
| Fire TV cu **Fire OS** | același APK | aplicația Downloader |
| Samsung (Tizen 4.0 / modele 2018 sau mai noi) | [ubiqua-tizen-nesemnat.zip](https://github.com/chiuta/UBIQUA/releases/download/aplicatii/ubiqua-tizen-nesemnat.zip) | PC, Tizen Studio, cont Samsung |
| LG webOS 4 / modele 2018 sau mai noi | [ubiqua-webos.ipk](https://github.com/chiuta/UBIQUA/releases/download/aplicatii/ubiqua-webos.ipk) | PC, cont LG Developer |
| Apple TV (tvOS 17+) | [codul sursă](appletv) | Mac cu Xcode, cont Apple |
| Orice telefon, tabletă, PC | https://ubiqua.fediverse.ro/ | din meniul browserului: „Adaugă pe ecranul principal” |

Aplicațiile Samsung și LG încarcă site-ul, deci se actualizează singure. Aplicația Android încarcă tot site-ul și adaugă playerul VLC. Apple TV nu are browser: aplicația nativă are numai canalele TV și camerele cu flux HLS.

**Ce televizoare merg**: Samsung din 2018 (Tizen 4.0) și LG din 2018 (webOS 4) sau mai noi. Cele din 2017 și mai vechi au un motor de browser prea vechi: apare mesajul „UBIQUA nu a pornit”. Pagina a fost verificată pe motoarele de browser din acele generații (Chrome 53 și 56), nu pe televizoare reale; pe cele din 2018–2019 unele lucruri lipsesc (de exemplu derularea înapoi în direct).

Aplicațiile au fost construite și verificate automat (compilare). Pe aparate reale nu au fost testate de autorul acestor instrucțiuni; meniurile pot diferi între modele.

## Android TV, Google TV, telefon Android

1. Pe televizorul cu Google TV instalează **Downloader** (de la AFTVnews) din Play Store și deschide în el adresa APK-ului din tabel. Pe telefon descarcă fișierul direct din browser.
2. Când sistemul întreabă, permite instalarea de aplicații necunoscute pentru aplicația din care instalezi (Downloader sau browserul).
3. Confirmă instalarea. UBIQUA apare în lista de aplicații (și pe ecranul principal Android TV).

**Cu calculatorul (`adb`)**: activează pe aparat opțiunile pentru dezvoltatori (Setări → Despre → apasă de 7 ori pe „Versiune”/„Număr de compilare”), apoi depanarea USB sau de rețea și:

```sh
adb connect IP_TELEVIZOR        # numai pentru rețea
adb install -r ubiqua.apk
```

**Actualizare**: dacă fișierul `SEMNATURA-android.txt` din lansare spune „cheie de test”, fiecare versiune are altă cheie: dezinstalează întâi versiunea veche (`adb uninstall ro.fediverse.ubiqua`). Cu cheia autorului, actualizarea se face peste.

**Din 2027**: din ianuarie, Google extinde treptat în toată lumea verificarea dezvoltatorului pe aparatele Android certificate (Android 7 sau mai nou). Dacă autorul aplicației nu este verificat, ea se mai poate instala cu `adb` sau după activarea, o singură dată, a „fluxului avansat” de instalare din setări (cu perioadă de așteptare).

## Fire TV

Funcționează numai pe modelele cu **Fire OS** (Android): de exemplu Fire TV Stick 4K Plus și 4K Max, stickurile mai vechi, Fire TV Cube și televizoarele cu Fire TV integrat. **Modelele cu Vega OS nu acceptă APK-uri**: Fire TV Stick 4K Select, Fire TV Stick HD (generația a 2-a, 2026) și Fire TV Stick 4K (generația a 3-a). Verifică în Setări → My Fire TV → About: dacă versiunea sistemului începe cu „1.”, e Vega OS. Pe ele folosește browserul (Silk) cu adresa `?tv=1`.

1. Setări → My Fire TV → About → apasă de 7 ori pe numele aparatului (apare „Developer Options”).
2. Instalează **Downloader** din Amazon Appstore.
3. Setări → My Fire TV → Developer Options → Install unknown apps → activează Downloader.
4. În Downloader deschide adresa APK-ului din tabel și instalează.

## Samsung (Tizen)

Samsung acceptă numai aplicații semnate cu certificatul **tău**, legat de televizorul tău, de aceea arhiva e nesemnată.

1. Pe calculator instalează [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html) și, din Package Manager → Extension SDK, **TV Extensions** și **Samsung Certificate Extension** (cel puțin 2.0.73).
2. Pe televizor: deschide **Apps**, tastează **12345**, pune „Developer mode” pe On, scrie IP-ul calculatorului și repornește televizorul. Calculatorul și televizorul trebuie să fie în aceeași rețea.
3. În Tizen Studio → **Device Manager**: adaugă televizorul după IP și conectează-l.
4. **Certificate Manager** → profil nou de tip **Samsung** (TV), autentificare cu contul Samsung; adaugă DUID-ul televizorului (apare în Device Manager). Păstrează o copie a certificatului.
5. Dezarhivează `ubiqua-tizen-nesemnat.zip` într-un dosar, apoi (cu `tizen-studio/tools/ide/bin` în PATH):

```sh
tizen package --type wgt --sign NUMELE_PROFILULUI -- dosarul
tizen install --name UBIQUA.wgt --target NUMELE_TELEVIZORULUI -- dosarul
```

`sdb devices` arată numele televizorului. Poți importa dosarul și ca proiect în Tizen Studio și apăsa „Run”.

## LG (webOS)

1. Fă un cont pe [webOS TV Developer](https://webostv.developer.lge.com/develop/getting-started/developer-mode-app).
2. Pe televizor instalează **Developer Mode** din LG Content Store, autentifică-te, pornește „Dev Mode Status” (televizorul repornește), apoi „Key Server”.
3. Pe calculator (cu Node.js):

```sh
npm install -g @webos-tools/cli
ares-setup-device                          # add: nume tv, IP-ul TV, port 9922, user prisoner
ares-novacom --device tv --getkey          # parola („passphrase”) e afișată în Developer Mode
ares-install --device tv ubiqua-webos.ipk
```

Sesiunea de dezvoltator ține cel mult 1000 de ore; prelungește-o din aplicația Developer Mode, altfel aplicațiile instalate așa sunt șterse.

## Apple TV

Pe un Mac cu Xcode:

```sh
brew install xcodegen
git clone https://github.com/chiuta/UBIQUA.git
cd UBIQUA/tv/appletv && xcodegen && open UbiquaTV.xcodeproj
```

Pe Apple TV: Settings → Remotes and Devices → Remote App and Devices. În Xcode: Window → Devices and Simulators → alege televizorul → Pair. La „Signing & Capabilities” alege echipa ta (contul Apple) și apasă Run. Cu un cont gratuit aplicația expiră după 7 zile (se reinstalează din Xcode); cu Apple Developer Program ține un an.

## Verificarea fișierelor descărcate

Lângă fiecare fișier sunt sumele de control și o atestare de proveniență semnată (Sigstore), legată de acest depozit:

```sh
sha256sum -c SHA256SUMS-android.txt      # sau SHA256SUMS-tv.txt
gh attestation verify ubiqua.apk --repo chiuta/UBIQUA
```

## Pentru autor: semnarea APK-ului cu cheia proprie (o singură dată)

Cheia se face pe calculatorul tău și nu se pune niciodată în depozit.

```sh
keytool -genkeypair -keystore ubiqua-release.p12 -storetype PKCS12 -alias ubiqua \
  -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=UBIQUA, O=Alexio"
gh secret set ANDROID_KEYSTORE_B64 --repo chiuta/UBIQUA < <(base64 < ubiqua-release.p12 | tr -d '\n')
gh secret set ANDROID_KEYSTORE_PASSWORD --repo chiuta/UBIQUA     # cere parola în terminal
gh secret set ANDROID_KEY_ALIAS --repo chiuta/UBIQUA --body ubiqua
gh workflow run android.yml --repo chiuta/UBIQUA
```

Pentru instalarea fără pași în plus pe aparatele certificate din 2027, înregistrează-te și în [Android Developer Console](https://developer.android.com/developer-verification) (există un cont gratuit cu distribuție limitată, pentru cel mult 20 de aparate).

Aceleași nume de secrete se pot adăuga și din GitHub → Settings → Secrets and variables → Actions. Păstrează `ubiqua-release.p12` și parola în siguranță: fără ele, versiunile următoare nu se mai pot instala peste cele vechi.
