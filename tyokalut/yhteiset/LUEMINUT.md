# Yhteiset muutokset (Biisivisa + Wiki-visa)

Nämä paikkaukset ajetaan sekä `biisivisa.html`:ään että Wiki-visan pohjaan (`src.html`, josta `wikivisa.py` rakentaa `wikivisa.html`:n).

- `fit.css` – alkuvalikko mahtuu ruutuun (Aloita-nappi ja chatin ohjeet aina näkyvissä).
- `jtop.js`, `jtop.css`, `apply_jtop.py` – yläpalkki: pelinvalinta ja koko pelin äänenvoimakkuus (WebAudio-pääsäädin + YouTube-soittimen kääre).
- `apply_bar.py` – baaripöydän kulku: pöytäkierros ennen juomista, yhteiskuva juomisen ajan, !juotu-nopeusjärjestys.
- `apply_kick.py` – Kick-chatin tuki kaikkiin peleihin (myös Ristinolla, Megaruksi, Labyrintti ja `tyokalut/labyrintti/`): pelin oma Twitch-WebSocket korvataan `JomaChat.open()`:lla (`joma-yhteinen.js`). Alkuruudussa valinta Twitch / Kick / Molemmat (muistissa `joma_alusta`). Kick luetaan julkisesta Pusher-chatista (`chatrooms.<id>.v2`); jos Kick vaihtaa avaimen, päivitä `KICK_KEY`.
- `jbaari.js`, `jbaari.css`, `build_baari.py` → `joma-baari.js` – sama kuvallinen Baari-70-juomapöytä Ristinollaan, Megaruksiin ja Labyrinttiin (oma !juoma lasissa, muille kiertävät juomat, juontaja omalla paikallaan, !juotu-kuittaus ✓ + aika). Yli yhden pöydän juojat: pöydät kierretään ensin, sitten yhteiskuva. Juomien tunnistus kopioidaan `biisivisa.html`:n Baari-lohkosta, joten aja `build_baari.py` uudelleen, jos se muuttuu. `apply_baari_rn.py` vaihtoi Ristinollan ja Megaruksin juojalistan pöytään (ajettu kerran).
