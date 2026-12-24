# UBIQUA pe televizor

Pe TV aplicația se comandă cu săgețile, OK și Înapoi. Se poate încerca și în orice browser de TV: https://ubiqua.fediverse.ro/?tv=1

| Televizor | Cum se instalează | Ce trebuie |
|---|---|---|
| Android TV, Google TV, Fire TV | APK-ul din Actions → „apk android” (același ca pentru telefon) | „Surse necunoscute” activate |
| Samsung (2022 sau mai nou) | Tizen Studio: importă `tizen/`, semnează cu certificatul tău Samsung, instalează în Developer Mode | cont Samsung |
| LG (webOS 22 sau mai nou) | `.ipk` din Actions → „aplicații TV”, cu `ares-install` în Developer Mode | cont LG Developer |
| Apple TV (tvOS 17+) | pe Mac: `brew install xcodegen && cd appletv && xcodegen`, apoi rulează din Xcode pe televizor | Mac și cont Apple |

Samsung și LG încarcă site-ul, deci se actualizează singure. Apple TV nu are browser: aplicația nativă are doar canalele TV și camerele cu flux HLS.
