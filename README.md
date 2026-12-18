# Joma – Juomapelit

Twitch-striimiin tehtyjä juomapelejä, joissa chat vaikuttaa pelin kulkuun. Juontaja pelaa, katsojat vastaavat chatissa, ja väärin arvanneet päätyvät baaripöytään. Juomia tulee maltillisesti: tahti hoidetaan pelisuunnittelulla.

## Alkuvalikko

`index.html` (verkossa https://ilaris7777.github.io/joma/) on alkuvalikko, jossa valitaan pelimuoto: Biisivisa, Wiki-visa, Ristinolla tai Labyrintti (näppäimet 1–4). `Kaynnista.bat` avaa sen. Jokaisessa pelissä on koko ajan näkyvä Valikko-nappi (vasen yläkulma), joka palaa tänne. Kesken pelin nappi kysyy varmistuksen (toinen klikkaus). Valikko muistaa viimeksi pelatun pelin.

**Twitch ja Kick:** jokaisen pelin alkuruudussa valitaan chat: Twitch, Kick tai Molemmat (sama kanavanimi molemmissa, pikanapit ilaris, omaquu ja nirmo toimivat kaikilla). Valinta muistetaan (`joma_alusta`). Myös kick.com-osoitteen voi liittää kenttään. Kickissä kanavan omistaja tunnistetaan juontajaksi kuten Twitchissä. Yhteinen koodi on `joma-yhteinen.js`:ssä (`JomaChat`).

Peliä vaihdettaessa viimeksi käytetty kanava muistetaan 16 tuntia (`joma_kanava`): Biisivisa ja Wiki-visa yhdistävät siihen itsestään, Ristinollassa, Megaruksissa ja Labyrintissa se on valmiina kentässä. Pelaajien juomat, kippis-tilastot ja `!juoma`-valinnat ovat kaikille peleille yhteisiä kanavakohtaisesti (`juomapelit_v1`), joten ne jatkuvat pelistä toiseen. Yhteinen koodi on tiedostossa `joma-yhteinen.js`.

## Biisivisa

Musavisa, jossa kuullaan vain ääni. Chat arvaa A/B/C/D, ja väärin vastanneet siirtyvät baaripöytään omien juomiensa kanssa.

- 1 928 biisiä: 100 jokaisessa 16 genressä sekä Suomi-kategoria (540 suomalaista). Lisäksi Sekoitus ja Chat äänestää.
- Aina neljä vaihtoehtoa. Jokaisella biisillä on ovelat harhautusvaihtoehdot (noin 30 eri harhautustapaa). Vaihtoehtojen rakenne ei paljasta oikeaa: joskus kaikki neljä ovat samalta artistilta, joskus kaksi harhautusta on samalta vieraalta artistilta tai jakaa saman nimen, ja oikea on yhtä usein missä tahansa roolissa (`tyokalut/harhautus4.js`).
- 19 genreteemaa, modulaarinen baaripöytä 70 juomakuvalla, erityismaininnat ja kaikkien aikojen tilastot.
- Chat luetaan anonyymisti ilman kirjautumista: syötä kanava (pikanapit ilaris, omaquu, nirmo). Testitilaa ei näytetä pelissä; automaattitestit avaavat sen piilotetulla osoiteparametrilla `?testi` (esim. `biisivisa.html?testi`).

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
- 1 / 2 / 3 / 4: juontajan oma vastaus. Juontaja (kanavan omistaja) voi vastata myös chattiin `a`–`d`, ja se lasketaan juontajan vastaukseksi.
- Nuolet: baaripöydän sivut

### Chatin komennot

| Komento | Mitä tekee |
|---|---|
| `a`, `b`, `c`, `d` | Vastaa, kun äänestys on auki (myös `1`–`4`) |
| `!juoma lonkero` (myös `!drink`) | Valitse oma juomasi, se näkyy nimikyltissäsi |
| `!juoma pois` | Peli valitsee juoman taas itse |
| `!juotu` | Kun lasi on tyhjä, nopein kuittaus palkitaan |
| `!vastaa …` | Jos peli kysyy sinulta jotain |
| `!nimi pois` | Nirmo ei sano nimeäsi baaripöydässä (`!nimi päälle` palauttaa) |

## Wiki-visa

Tietovisa, jonka kysymykset syntyvät Wikidatan faktoista joka pelissä uusina. Chat vastaa chattiin, juontaja lukitsee oman vastauksensa näppäimillä, ja väärin vastanneet juovat samassa baaripöydässä kuin Biisivisassa.

- Faktapankki: maat, kaupungit, Suomen kunnat, vuoret, joet, järvet, meret, tunnetut ihmiset, elokuvat, bändit, euroviisut, urheilu, sodat, hallitsijat, yritykset, alkuaineet, keksinnöt, planeetat ja avaruuslennot, ruoat ja juomat, liput ja vaakunat, kielet, automerkit ja -mallit, video- ja lautapelit, kirjat, eläimet.
- 22 aihetta: Sekalainen, Maantiede, Suomi, Musiikki, Elokuvat, Urheilu, Historia, Eläimet, Tiede, Kulttuuri, Keksinnöt, Avaruus, Ruoka ja juoma, Liput ja vaakunat, Ihmiskeho, Kielet, Autot, Pelit, Kirjat, Euroviisut, Kuninkaalliset ja presidentit, Suomen kunnat. Lisäksi Chat äänestää (chat valitsee aiheen `!1`/`!2`/`!3` viiden kysymyksen välein).
- Vertailut molempiin suuntiin (pisin/lyhin, vanhin/nuorin, suurin, korkein, nopein, painavin, kuumin, syvin, lipputulot, kallein, kauimpana…) neljällä vaihtoehdolla.
- Aina neljä vaihtoehtoa A–D. Harhautukset valitaan oveliksi (samannäköiset nimet, saman alueen ja aikakauden kohteet), vuosikysymyksissä oikean vuoden paikka järjestyksessä arvotaan ja joukossa voi olla numeroiden vaihto (1987 ↔ 1978).
- Jokaisessa kysymyksessä on "Vastaa chattiin" -laatikko, jossa näkyy vastausmuoto esimerkin kanssa.
- Erikoiskierros joka 3., 4. tai 5. kysymys (asetuksista):
  - **Vuosilukuarvaus** (`1987`) ja **Lähimmäs** (pelkkä luku, esim. korkeus metreinä): aikajana näyttää kaikkien arvaukset, kauimpana olleet juovat.
  - **Kuka olen?**: vihjeet paljastuvat vähitellen.
  - **Suosiotaisto**: mikä on tunnetuin maailmalla.
  - **Mihin lause kuuluu?**: lause Wikipedia-artikkelista, nimi peitettynä.
  - **Järjestä** (`bdac`): neljä asiaa oikeaan järjestykseen, vähintään 2 oikeaa paikkaa pelastaa.
  - **Valhe joukossa**: kolme väitettä totta, yksi keksitty.
  - **Kartta-arvaus**: mikä kaupunki on merkitty kartalle.
  - **Kuvan zoomaus**: kuva loitontuu vähitellen.
  - **Yhteinen nimittäjä**: mikä yhdistää kolme asiaa.
  - **Arvaa artikkeli**: Wikipedian johdanto paljastuu lause kerrallaan, chat arvaa nimen vapaasti (kirjoitusvirheet sallitaan).
  - **Wiki-kilpajuoksu**: chat äänestää `!1`/`!2`/`!3`, mitä linkkiä pitkin edetään kohdeartikkeliin. Jos maaliin ei päästä kuudessa askeleessa, juontaja juo.
- **Chatin sabotaasi**: oikeat vastaukset kerryttävät chatin pankkia. Kun tarpeeksi moni katsoja kirjoittaa saman komennon, chat voi ostaa `!tuplaa` (seuraavassa väärin vastanneet juovat tuplasti), `!piilota` (yksi vaihtoehto piiloon juontajalta) tai `!kiire` (juontajalla 6 s aikaa).
- Paljastuksessa Wikipedia-kortti: kuva ja suomenkielisen artikkelin alku haetaan suoraan Wikipediasta (vaatii nettiyhteyden, samoin Arvaa artikkeli ja kilpajuoksu).
- Pisteet, finaali tuplana, pistetaulu, erityismaininnat ja yhteiset juomatilastot Biisivisan kanssa. Taustalla soi oma syntetisoitu biitti.

Pelaa: https://ilaris7777.github.io/joma/wikivisa.html tai `Kaynnista.bat` → yläreunan Wiki-visa-nappi (http://localhost:8642/wikivisa.html).

Näppäimet: 1 / 2 / 3 juontajan vastaus, Järjestä-kierroksessa 1–4 järjestyksessä, vuosiluku- ja Lähimmäs-kierroksessa numerot + Enter (Backspace korjaa), Arvaa artikkeli: sano vastaus ääneen ja paina Enter (laskennassa 1 = oikein, 2 = väärin), välilyönti seuraava vaihe, M Nirmon mykistys.

## Ristinolla

`ristinolla.html` (https://ilaris7777.github.io/joma/ristinolla.html). Pelin alussa valitaan tila: **Turnaus** (alla) tai **Megaruksi** (`megaruksi.html`, avautuu tilavalinnasta).

### Turnaus


- Ilmoittautuminen: kirjoita chattiin `!pelaa1` (`!pois` peruu ennen alkua). Juontaja aloittaa välilyönnillä, kun pelaajia on vähintään kaksi. Kaavio arvotaan, ylimääräiset saavat vapaakierroksen.
- Kaavio näyttää, kuka pelaa seuraavaksi ja kuka valmistautuu sen jälkeen.
- Ennen jokaista ottelua chat veikkaa voittajaa (oletus 25 s), sitten ottelu alkaa itsestään. Veikkausnumerot vuorottelevat otteluittain 1/2 ja 3/4, koska Twitch ei päästä samaa viestiä kahdesti peräkkäin. Juomakuittaukseksi käy `!juotu`, `juotu`, `kippis` tai `tyhjä`.
- Lauta 20×20, viisi suoraan voittaa. Vuorossa oleva pelaaja kirjoittaa ruudun chattiin, esim. `j10` (sarake a–t, rivi 1–20). Siirtoaika oletuksena 25 s.
- Häviäjä juo ja väärin veikanneet juovat, `!juotu` kun lasi on tyhjä.
- Varoitukset: turnauksen pelaajan on veikattava muiden otteluita, ja väliin jäänyt veikkaus tai siirto antaa varoituksen. Kaksi menee, kolmas pudottaa turnauksesta (vastustaja etenee).
- Asetuksissa siirtoaika, veikkausaika ja voiko väärästä veikkauksesta juoda. Juomatilastot ovat yhteiset muiden pelien kanssa.

## Labyrintti

`labyrintti.html` (https://ilaris7777.github.io/joma/labyrintti.html). 15 kierrosta, joka kierroksella uusi arvottu kartta, neljä reittiä A–D ja vähän vastausaikaa (oletus 25 s, säädettävä 15–60 s aloitusruudulla). Vain yksi reitti on oikea. Aika ei riitä tarkistamiseen, joten välillä on pakko arvata.

- **Kierrostyypit (12):** Umpikuja (mikä pääsee maaliin), Nopein reitti, Kilpajuoksu (eri nopeudet), Ansat, Keräily, Yksisuuntaiset, Siirtyvät seinät, Sumu, Avain ja ovi, Portaalit, Langat ja Käännetty reitti.
- **Kartat:** ruudukko, kuusikulmiot tai ympyrä, seininä tai putkina. Vaikeus kasvaa: kierrokset 1–3 lämmittelyä, 4–9 kovia, 10–15 lähes mahdottomia. Viimeinen kierros on tuplafinaali.
- **Teemat (8):** neon, baari, viemäri, avaruus, joulu, ruutuvihko, farao ja sienimetsä. Teema arvotaan ja vaihtuu kahden kierroksen välein.
- **Vastaaminen:** `a`–`d` tai numero. Numerot vuorottelevat (parittomilla kierroksilla 1–4, parillisilla 5–8), koska Twitch estää saman viestin kahdesti. Juontaja vastaa omassa chatissaan kuten muut tai painaa näppäimiä 1–4 (myös A–D käy); näppäimellä annettu vastaus kirjautuu kanavan nimellä ja näkyy sivupalkissa.
- **Maali:** kierroksen alussa kultaiset renkaat supistuvat maaliin ja muu kartta himmenee hetkeksi, sen jälkeen maalin ympärillä sykkii rengas. Portaaleissa rengas näyttää lähdön ja Langoissa lamput.
- **Langat:** tiheä lankaverkko (6, 8 tai 9 lankaa, joista neljä on A–D), langat kääntyvät pyöreästi ja risteävät vain kohtisuoraan. Lamppuja on 2–4, mutta vain yksi niistä saa virtansa A–D-langasta, joten lampusta taaksepäin seuraaminen ei riitä yhdellä yrityksellä.
- **Ratkaisu:** jokainen reitti näytetään vuorotellen, ja matka, aika tai saalis näkyy reitin vieressä, kun sillä on merkitystä.
- **Juominen:** väärin vastanneet juovat, samoin mukana olleet, jotka eivät ehtineet vastata. Juontaja saa bonusjuoman, jos on itse oikeassa ja alle viidesosa katsojista osui. Juomapöydässä `!juotu` kuittaa, ja `!juoma lonkero` valitsee oman juoman (yhteinen kaikille peleille).
- **Chatin sabotaasi:** kun kolme katsojaa kirjoittaa `!sumu`, seuraava kartta peittyy sumuun (kerran pelissä). Jos kaksi kierrosta peräkkäin menee huonosti, peli poistaa yhden väärän reitin kesken kierroksen.
- **Juontaja:** välilyönti etenee. Pisteet 100 + nopeusbonus, Labyrintin tietäjälista on oma, juomatilastot yhteiset.

Lähteet ovat kansiossa `tyokalut/labyrintti/`: `lab_gen.js` (karttageneraattorit), `lab_game.js`, `lab.css`, `body.html` ja `build.py`, joka kokoaa `labyrintti.html`:n (aja repon juuressa `python3 tyokalut/labyrintti/build.py`; juomien tunnistus kopioidaan `biisivisa.html`:stä ja kansion `kuvat/labyrintti/` kuvat otetaan mukaan nimen perusteella). `node gen_test.cjs 60` tarkistaa riippumattomalla ratkaisijalla, että jokaisessa kartassa on täsmälleen yksi oikea vastaus. Testi: `labyrintti.html?testi` (window.LB.chat; lisäksi `nopea`, `tyyppi`, `teema`, `taso`, `muoto`).

## Jouheva eteneminen (ei ylimääräisiä painalluksia)

Kaikki pelit etenevät vaiheesta toiseen itsestään rauhallisella ajastimella. Juontaja voi silti viedä peliä heti eteenpäin isolla napilla tai välilyönnillä, ja Biisivisassa ja Wiki-visassa P pysäyttää ajastimen puhumisen ajaksi.

- Biisivisa ja Wiki-visa: asetus "Etene itsestään" on poistettu, eteneminen on aina päällä. Biisivisassa STOP tulee itsestään, kun biisiä on kuunneltu 60 s (juontaja voi painaa STOPia jo 30 s:n jälkeen).
- Ristinolla: kaavio avaa veikkauksen 9 s:n jälkeen. Tulosnäkymä palaa kaavioon, kun kaikki juojat ovat kuitanneet `!juotu` (4 s) tai 45 s KIPPIS!-merkin jälkeen, ja jos kukaan ei juo, 8 s:n jälkeen.
- Megaruksi: tulos siirtyy aulaan samoin, ja aulasta seuraava matsi alkaa 15 s:n jälkeen, kun molemmissa tiimeissä on pelaaja. Illan ensimmäinen matsi aloitetaan napilla.
- Labyrintti: tulos siirtyy 7 s:n jälkeen aina eteenpäin, ja juomapöytä jatkaa seuraavaan kierrokseen samoin säännöin kuin Ristinollassa.
- Napilla aloitetaan edelleen: pelin aloitus, ensimmäinen turnaus- tai matsiaula ja uusi peli lopputulosten jälkeen.
- Muutokset tekee `tyokalut/yhteiset/apply_jouheva.py` (Labyrintin lähde `tyokalut/labyrintti/lab_game.js` myös).

## Vastausaika ja striimin viive

Twitch-striimissä chat näkee kuvan viiveellä, joten kaikissa peleissä on reilusti aikaa ja aika on säädettävissä. Pelit muistavat valinnan.

- **Biisivisa ja Wiki-visa:** asetuksissa *Vastausaika* (15–90 s, oletus 30 s) ja *Striimin viive* (0–20 s, oletus 8 s). Viiveen ajan vastauksia otetaan vielä vastaan ajastimen jälkeen. Wiki-visan erikoiskierrokset saavat oman lisäaikansa tämän päälle.
- **Labyrintti:** aloitusruudulla *Vastausaika* (15–60 s, oletus 25 s) ja *Striimin viive* (oletus 8 s).
- **Ristinolla ja Megaruksi:** siirto- ja veikkausaika 10–60 s, oletus 25 s. Megaruksin tiimivalinnat ja chatin äänestykset kestävät 15–20 s.
- **Juomakuittaus:** `!juotu` / `kippis` lasketaan kaikissa peleissä vasta, kun juomisen ajastin on käynnistynyt (ei juojien esittelyn tai lähtölaskennan aikana, eikä alle 2 s ajastimen alusta). Juomisaika mitataan ajastimen alusta.
- Striimin viive on yhteinen kaikille peleille (`joma_viive`), vastausaika pelikohtainen (`joma_aika_<peli>`).

## Molemmissa peleissä

- Alkuvalikon yläreunassa pelinvalinta (Biisivisa / Wiki-visa) ja äänenvoimakkuussäädin, joka säätää kaikkia pelin ääniä yhdessä (biisit, efektit, biitti, Nirmon puhe). Sama säädin on myös pelinäkymän yläkulmassa.

## Kansiot

- `biisivisa.html` – Biisivisa: pelisivu ja biisilista
- `wikivisa.html` – Wiki-visa yhtenä tiedostona (faktapankki mukana)
- `ristinolla.html` – Ristinolla, Turnaus-tila ja tilavalinta
- `megaruksi.html` – Ristinollan Megaruksi-tila
- `labyrintti.html` – Labyrintti yhtenä tiedostona (kuvat kansiossa `kuvat/labyrintti/`)
- `omaquu/` – Omaquun hahmokuvat, liike ja esikatselu
- `baari/` – baaripöydän juomat ja näkymät
- `kuvat/` – genrekuvat ja esineet
- `nirmo/` – Nirmo-hahmon kuvat ja ääninäytteet sekä `puhe/`: paikallinen puhepalvelu (`nirmo_puhe.py`, portti 8643) ja asennus (`Asenna-aani.bat`)
- `tyokalut/` – rakennustyökalut: biisien valinta (Deezer + YouTube), harhautukset, Baari-70-muutokset (`baari70.py`), rakennus (`check.sh`) ja selaintestit (Playwright). `tyokalut/wikivisa/` – Wiki-visan Wikidata-haut, faktapankin tiivistys, kysymysgeneraattori ja rakennus. Skriptien polut viittaavat rakennusympäristöön (`/tmp/bv`), joten ne ovat lähdettä ja dokumentaatiota, eivät suoraan ajettavia.

Biisit soitetaan YouTuben upotetulla soittimella; repossa ei ole musiikkitiedostoja.

## Megaruksi

`megaruksi.html` on Ristinollan toinen tila (tilavalinta ristinolla.html:ssä). 2 vs 2: `!pelaa1` Ristit, `!pelaa2` Nollat, kaksi pelaa ja muut jonoon. 20×20-lauta, viisi suoraan voittaa. Lauta arvotaan säännöillä joka matsiin (peilisymmetrinen; 1×2- ja L-palat, neljään jaetut ruudut `c4a`–`c4d`, kivet). Jokaisessa ruudussa on erikoisuus (voima, taika tai onni), joka tapahtuu heti vallattaessa. Vallatut ruudut antavat tiimin hahmolle XP:tä; tasolla 2 tiimi valitsee luokan (Ritari, Velho, Varas, Rakentaja), ja jokainen taso antaa lautaa muuttavan kyvyn (`kyky h7`). Esineet repussa (`pommi d5` jne.). Joka 10. vuoron jälkeen katsojat äänestävät tapahtuman, ja `!tsemppaa 1/2` täyttää tiimin mittaria. Valintojen numerot vuorottelevat (1/2 ↔ 3/4, 1–4 ↔ 5–8), koska Twitch estää saman viestin kahdesti. Häviäjät, väärin veikanneet, baaritiski ja kirottu ruutu juottavat. Voittajat jatkavat, häviäjät jonon perälle. Juontaja: välilyönti etenee, L lopettaa illan. Testi: `megaruksi.html?testi` (window.MR.chat).
