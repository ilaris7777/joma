# Wiki-visan rakennus

1. `queries.py` + `sq.py` + `fetch.py`: SPARQL-haut query.wikidata.org:sta (välimuisti /tmp/wv/raw).
2. `compact.py`: tiivistää haut faktapankiksi `wiki.json` (taulukkomuodot kommentoitu skriptissä).
3. `wiki_q.js`: kysymysgeneraattori (WQ.make(aihe, erikoistyyppi)), noin 70 tyyppiä.
4. `wiki_game.js`, `wiki.css`, `wiki_icons.svg`, `nirmo_wiki.json`: pelin kulku ja ulkoasu.
5. `wikivisa.py`: muokkaa biisivisa.html:stä (biisilista tyhjennettynä) tiedoston wikivisa.html.

Testit: `node sisalto_testi.cjs` (yli 20 000 kysymystä: vaihtoehdot, tyhjät, paikkajakauma, toistot), `node test_q.cjs` (kaikki tyypit ja aiheet), `node smoke.cjs <leveys> <aihe> <määrä> [erikoiskierrokset]` (Playwright, testitila boteilla).
Polut viittaavat rakennusympäristöön (/tmp/wv, /tmp/wvs).

## Neljä vaihtoehtoa (2026-12-18)

`../yhteiset/apply_abcd.py` muuttaa valmiit `biisivisa.html`- ja `wikivisa.html`-tiedostot neljän vaihtoehdon peleiksi (A–D, näppäimet 1–4, juontajan chattivastaus) ja vaihtaa Biisivisaan harhautuslogiikan `../harhautus4.js`. Aja se viimeisenä: `wikivisa.py` odottaa yhä alkuperäistä kolmen vaihtoehdon `src.html`:ää. `wiki_q.js` ja `wiki_game.js` ovat jo neljän vaihtoehdon versioita.

## Moduulit (2026-12-19)

Peli ei enää rakennu `wikivisa.py`:llä. Kysymysgeneraattori on tiedostoissa `js/wikivisa/kysymykset-1…5.js`, pelin kulku `js/wikivisa/1…7-*.js`, faktapankki `data/wiki/wiki-1…10.js` ja tyylit `css/visa-*.css` + `css/wikivisa.css`. Vanhat lähteet (`wiki_q.js`, `wiki_game.js`, `wiki.css`, `wikivisa.py`) ovat kansiossa `../arkisto/wikivisa/`.

## Faktapankin uusi haku (2026-12-24)

Korvaa vanhat `queries*.py`, `sq.py`, `fetch*.py`, `compact*.py` ja `enrich2.py` -skriptit. Vanha `wiki.json` jää: siitä luetaan rivien Q-tunnuksia.

1. `python3 hae.py`: kaikki suomenkielisen Wikipedian kohteet, joilla on vähintään 40 kieliversiota, ja niiden luokat alaluokkineen. Vastaukset jäävät kansioon /tmp/wikidata/raw, joten uusintahaku on nopea.
2. `python3 kokoa.py`: maat, kunnat, luonto, ihmiset, elokuvat, yhtyeet, seurat, tapahtumat ja johtajat. Mitat luetaan normalisoituina (SI-yksiköt), nimi järjestyksessä fi, mul, en.
3. `python3 kokoa2.py`: loput pankit ja tiedostot `data/wiki/wiki-1…10.js`.
4. `node datatesti.cjs [määrä] [--nayte 200]`: mahdottomat arvot, puuttuvat tunnetut nimet, kaksi oikeaa vastausta, toistuvat ja paljastuvat vastaukset. Aja aina haun jälkeen; virheestä paluuarvo 1.

Käsin tehdyt tiedot menevät aina haetun edelle: `kasin_maat.py`, `kasin_muut.py` (Euroviisut, kisat, keksinnöt, ruoat, hallitsijat), `kasin_listat.py` (kirjat, yritykset, rakennukset) ja `korjaukset.py` (yksittäiset korjaukset ja poistot). Korjaa virhe niihin, ei tiedostoihin `data/wiki/`.
Vuodet eaa. ovat pankissa sellaisinaan: -490 = 490 eaa.
