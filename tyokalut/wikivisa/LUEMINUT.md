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
