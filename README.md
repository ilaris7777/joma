# Joma – Juomapelit

Twitch-striimiin tehtyjä juomapelejä, joissa chat vaikuttaa pelin kulkuun. Juontaja pelaa, katsojat vastaavat chatissa, ja väärin arvanneet päätyvät baaripöytään. Juomia tulee maltillisesti: tahti hoidetaan pelisuunnittelulla.

## Biisivisa

Musavisa, jossa kuullaan vain ääni. Chat arvaa A/B/C, ja väärin vastanneet siirtyvät baaripöytään omien juomiensa kanssa.

- 1 928 biisiä: 100 jokaisessa 16 genressä sekä Suomi-kategoria (540 suomalaista). Lisäksi Sekoitus ja Chat äänestää.
- Jokaisella biisillä on ovelat harhautusvaihtoehdot (noin 30 eri harhautustapaa).
- 19 genreteemaa, modulaarinen baaripöytä 70 juomakuvalla, erityismaininnat ja kaikkien aikojen tilastot.
- Chat luetaan anonyymisti ilman kirjautumista: syötä kanava (pikanapit ilaris, omaquu, nirmo) tai pelaa testitilassa boteilla.

### Pelaa selaimessa

https://ilaris7777.github.io/joma/biisivisa.html toimii suoraan ilman asennusta. Tilastot tallentuvat selaimeen sivukohtaisesti, joten verkkosivun ja oman koneen tilastot ovat erilliset.

### Käynnistys omalta koneelta (Windows)

1. Lataa repo (Code → Download ZIP) ja pura se.
2. Kaksoisklikkaa `Kaynnista.bat`. Se käynnistää pienen paikallisen palvelimen osoitteeseen http://localhost:8642/ ja avaa pelin selaimeen. YouTube-soitin ei toimi suoraan tiedostosta, siksi palvelin tarvitaan.
3. Sulje palvelinikkuna, kun lopetat.

### Omaquu baaripöydässä

Kun valittu kanava on **omaquu**, juontajan paikalla näkyy tonttuhahmo hänen oman lasinsa takana. Illan juontajalle kirjatut pelijuomat vaihtavat hahmon ilmettä viiden prosenttiyksikön askelin. Finaalin tupla etenee kaksi askelta. Viimeinen kuva jää näkyviin 20 askeleen jälkeen. Prosentti kuvaa vain kuvasarjan vaihetta. Sama animaatio toimii vedellä ja muilla alkoholittomilla valinnoilla.

Pöydän selaus, lasin vaihto ja esikatselu eivät lisää laskuria. Pelin asetusten baariesikatselu näyttää alkukuvan Omaquun kanavalla. [Kokeile kaikkia 21 vaihetta](omaquu/esikatselu.html) selaimessa pelin omalla palvelimella. Ilman WebGL 2 -tukea tai kun liike on vähennetty, käytetään still-kuvia. Testit voi ajaa komennolla `node --test omaquu/testi.cjs`.

### Nirmo AI -juontaja

Kultamaskinen joulupukki, joka selostaa peliä ja kuittailee baaripöydässä väärin vastanneille nimeltä (403 valmista repliikkiä, ei kielimallia). Nirmo ei koskaan puhu arvattavan biisin tai äänestyksen päälle.

- Päälle: genrevalikon alla oleva Nirmo-kortti, tai automaattisesti kun yhdistetään kanavalle `nirmo`. Asetuksissa voi laittaa Nirmon kokonaan pois, peliselostuksen tai nimikuittaukset pois, valita paikan ja äänenvoimakkuuden.
- Mykistys: kaiutinnappi hahmon vieressä tai näppäin M. Teksti näkyy edelleen kuplassa.
- Ääni: matala suomalainen miesääni (Piper, fi_FI-harri-medium) koneella paikallisesti. Aja kerran `nirmo/puhe/Asenna-aani.bat` (asentaa tarvittaessa Python 3.12:n, Piperin ja noin 60 Mt äänimallin). Sen jälkeen `Kaynnista.bat` käynnistää äänen automaattisesti. Ilman asennusta Nirmo käyttää valmiita ääninäytteitä ja näyttää muut repliikit tekstinä.

### Juontajan näppäimet

- Välilyönti: STOP / seuraava vaihe (iso nappi oikeassa alakulmassa)
- S: +15 s eteenpäin
- 1 / 2 / 3: juontajan oma vastaus
- Nuolet: baaripöydän sivut

### Chatin komennot

| Komento | Mitä tekee |
|---|---|
| `a`, `b`, `c` | Vastaa, kun äänestys on auki |
| `!juoma lonkero` (myös `!drink`) | Valitse oma juomasi, se näkyy nimikyltissäsi |
| `!juoma pois` | Peli valitsee juoman taas itse |
| `!juotu` | Kun lasi on tyhjä, nopein kuittaus palkitaan |
| `!vastaa …` | Jos peli kysyy sinulta jotain |
| `!nimi pois` | Nirmo ei sano nimeäsi baaripöydässä (`!nimi päälle` palauttaa) |

## Kansiot

- `biisivisa.html` – pelisivu ja biisilista
- `omaquu/` – Omaquun hahmokuvat, liike ja esikatselu
- `baari/` – baaripöydän juomat ja näkymät
- `kuvat/` – genrekuvat ja esineet
- `nirmo/` – Nirmo-hahmon kuvat ja ääninäytteet sekä `puhe/`: paikallinen puhepalvelu (`nirmo_puhe.py`, portti 8643) ja asennus (`Asenna-aani.bat`)
- `tyokalut/` – rakennustyökalut: biisien valinta (Deezer + YouTube), harhautukset, Baari-70-muutokset (`baari70.py`), rakennus (`check.sh`) ja selaintestit (Playwright). Skriptien polut viittaavat rakennusympäristöön (`/tmp/bv`), joten ne ovat lähdettä ja dokumentaatiota, eivät suoraan ajettavia.

Biisit soitetaan YouTuben upotetulla soittimella; repossa ei ole musiikkitiedostoja.
