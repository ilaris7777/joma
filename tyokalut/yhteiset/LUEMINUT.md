# Yhteiset muutokset (Biisivisa + Wiki-visa)

Nämä paikkaukset ajetaan sekä `biisivisa.html`:ään että Wiki-visan pohjaan (`src.html`, josta `wikivisa.py` rakentaa `wikivisa.html`:n).

- `fit.css` – alkuvalikko mahtuu ruutuun (Aloita-nappi ja chatin ohjeet aina näkyvissä).
- `jtop.js`, `jtop.css`, `apply_jtop.py` – yläpalkki: pelinvalinta ja koko pelin äänenvoimakkuus (WebAudio-pääsäädin + YouTube-soittimen kääre).
- `apply_bar.py` – baaripöydän kulku: pöytäkierros ennen juomista, yhteiskuva juomisen ajan, !juotu-nopeusjärjestys.
- `apply_kick.py` – Kick-chatin tuki kaikkiin peleihin (myös Ristinolla, Megaruksi, Labyrintti ja `tyokalut/labyrintti/`): pelin oma Twitch-WebSocket korvataan `JomaChat.open()`:lla (`joma-yhteinen.js`). Alkuruudussa valinta Twitch / Kick / Molemmat (muistissa `joma_alusta`). Kick luetaan julkisesta Pusher-chatista (`chatrooms.<id>.v2`); jos Kick vaihtaa avaimen, päivitä `KICK_KEY`.
