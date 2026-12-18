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

## Nirmo ja baariputki

Valitse pelivalikosta **Nirmo → Mukana** tai paina **Kokeile**. Automaattinen tila aktivoituu, kun kanavana on `#nirmo` tai pelaaja `nirmo` vastaa visaan. Pukki esittelee itsensä nimellä **nirmoAIsketsipukki**. Se on fiktiivinen tekoälyjuontaja.

- Kokeile testitilassa viestiä `Veera !nirmo kuka olet?`. Twitchissä pelkkä `!nirmo kuka olet?` riittää. Hahmo vastaa pelissä puheena tai tekstinä sopivan tauon aikana.
- Kaksi peräkkäistä väärää arvausta tuottaa kahden baariputken. Oikea vastaus tai vastaamatta jäänyt ratkaistu kysymys katkaisee putken. Pöydän sivun vaihtaminen, bonus tai tuplafinaali ei kasvata sitä.
- Katsojan `!nirmo pois` estää oman nimikuittauksen ja chat-vastaukset. `!nirmo päälle` sallii ne uudelleen. Juontaja voi mykistää hahmon, poistaa nimien käytön tai kytkeä peliselostuksen pois asetuksista.
- GitHub Pages ja tavallinen käynnistin käyttävät valmiita paikallisia vitsejä. Peli käyttää laitteen paikallista suomiääntä, jos sellainen on saatavilla. Tekstitys toimii myös ilman ääntä.

[Paikallinen kielimalli ja matala miesääni](nirmo/OHJE.md) · [Ohje Claudelle](CLAUDE.md)

## Kansiot

- `biisivisa.html` – pelisivu ja biisilista
- `nirmo/` – AI-juontaja, baariputket, testit ja valinnainen puhepalvelin
- `baari/` – baaripöydän juomat ja näkymät
- `kuvat/` – genrekuvat ja esineet
- `tyokalut/` – rakennustyökalut: biisien valinta (Deezer + YouTube), harhautukset, Baari-70-muutokset (`baari70.py`), rakennus (`check.sh`) ja selaintestit (Playwright). Skriptien polut viittaavat rakennusympäristöön (`/tmp/bv`), joten ne ovat lähdettä ja dokumentaatiota, eivät suoraan ajettavia.

Biisit soitetaan YouTuben upotetulla soittimella; repossa ei ole musiikkitiedostoja.
