# UBIQUA pentru Android

Aplicația web într-un WebView, plus libVLC. Butonul „📲 Alt player” deschide fluxul în playerul VLC din aplicație; adresele RTSP/RTMP/UDP se pot pune la „Deschide”.

APK: [lansarea „aplicatii”](https://github.com/chiuta/UBIQUA/releases/download/aplicatii/ubiqua.apk). E o versiune „release” (fără depanare), construită de `android.yml` și semnată într-un pas separat: cu cheia din secretele depozitului, altfel cu o cheie de test nouă la fiecare rulare. Instalare, verificare și cheia proprie: [`tv/README.md`](../tv/README.md).

Aplicația folosește libVLC (© VideoLAN, LGPL-2.1, textul în `LICENSES/LGPL-2.1.txt`) ca bibliotecă separată, legată dinamic; sursele ei: https://code.videolan.org/videolan/libvlcjni și https://code.videolan.org/videolan/vlc. O poți înlocui cu altă versiune schimbând dependența din `app/build.gradle` și reconstruind APK-ul.
