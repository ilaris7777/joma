# Työkalut

Pelit ovat moduuleissa (`js/`, `css/`, `data/`, ks. README "Tiedostorakenne"), joten koontia ei tarvita: muokkaa tiedostoja suoraan.

- `lataustesti.cjs` – avaa kaikki pelit ja kertoo JS-virheet, puuttuvat tiedostot ja yli 50 kt:n koodimoduulit: `node tyokalut/lataustesti.cjs`
- `lataa.cjs` – lataa pelisivun skriptit Nodeen testejä varten (`test_q.cjs`, `harhautus_testi.cjs`)
- `yhteiset/*.cjs` – chat-loki- ja juontajatestit (palvelin `python3 -m http.server 8650` repojuuressa)
- `wikivisa/` – Wikidata-haut ja faktapankin tiivistys (`wiki.json`), `test_q.cjs` (kaikki kysymystyypit), selaintestit
- `labyrintti/gen_test.cjs` – karttageneraattorien riippumaton tarkistus
- `biisit/testi.cjs` – biisidatan tarkistus: tuplat, väärät kentät ja kysymykset pelin omalla koodilla (tuloste voi sisältää vastauksia)
- biisien valinta ja harhautukset: `songs*.py/json`, `harhautus4.js`, `harhautus_testi.cjs`

Uuden datan vienti peliin: biisit kirjoitetaan tiedostoihin `data/biisit/biisit-N.js` muodossa `(globalThis.BIISIT ||= []).push(...[...])` ja Wiki-visan pankit tiedostoihin `data/wiki/wiki-N.js` muodossa `WIKI.avain = [...]` (alle 200 kt tiedostoa kohden).

`arkisto/` – vanhat koonti- ja paikkausskriptit (apply_*.py, build.py, template*.html …) ajalta, jolloin pelit olivat yksittäisiä HTML-tiedostoja. Niitä ei enää ajeta.

`trance303/rakenna.py` – Trance- ja 303-genret sekä Hardstyle/Hardcore vuosittain 2000–2026 (top 50 / vuosi, 303 suosituimmasta alkaen): kokoaa keruun tulokset (Deezer-soittolistat → artistien diskografioista julkaisuvuosi → agenttien genretarkistus → YouTube-haku) tiedostoihin `data/biisit/biisit-5..N.js` ; uusien artistien harhautukset lisätään `esittajat/all.txt`:hen. Uusien tiedostojen script-rivit lisätään `biisivisa.html`:ään. 303:n tietoruudun teksti ja genrejen esikuuntelun tunnusbiisit: `data/genretieto.js`.

`esittajat/rakenna.cjs` – Vain esittäjä -tilan harhautukset kaikille artisteille → `data/esittajat.js` ja `data/esittajat-2.js`. Lähteet: `all.txt` (valitut harhautukset), `deezer.json` (samankaltaiset artistit ja kuuntelijamäärät, `nimet.cjs` + `hae_deezer.py`), `jasenet.txt` (sama artisti eri nimellä, yhtye ja jäsen), `naisaani.txt`, `pois.txt`. Aja uudelleen, kun biisejä lisätään. Tarkistus kaikille biiseille: `node tyokalut/esittajat/testi.cjs` (esimerkit: `testi.cjs 1 nayta Pop`).

`elokuvat/rakenna.py` – Elokuvat ja Sarjat -genre: kokoaa valinnat (`valitut.json`), luokat (`luokat.py`) ja tunnetuimpien elokuvien listan (`tutut.txt`) tiedostoon `data/biisit/elokuvat.js`. Nimien, vuosien ja sarjakokonaisuuksien korjaukset ovat skriptin alussa. Tarkistus (jono ja harhautukset): `node tyokalut/elokuvat/testi.cjs`.

## GitHub Pages -julkaisu (niputus)

`.github/workflows/pages.yml` julkaisee pelit Pagesiin jokaisella mainin pushilla: `tyokalut/julkaisu.py _site` kopioi repon ja yhdistää kunkin sivun peräkkäiset paikalliset `<script src>`/`<link rel=stylesheet>` -rivit yhdeksi `nippu/<tiiviste>.js/.css`-tiedostoksi (Pagesin latausraja, "Rate limit exceeded"). Repoon ei tule koottuja tiedostoja: lisää moduulit HTML:ään kuten ennenkin. Koneella (Kaynnista.bat, file://) käytetään lähdetiedostoja suoraan. Kokeilu: `python3 tyokalut/julkaisu.py /tmp/site` ja testit sitä vasten.
Kuvia ei esiladata kaikkia kerralla: valikoissa pienet versiot, isot taustat ja juomakuvat vasta tarvittaessa.
