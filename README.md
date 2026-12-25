# Joma – Juomapelit

Twitch-striimiin tehtyjä juomapelejä, joissa chat vaikuttaa pelin kulkuun. Juontaja pelaa, katsojat vastaavat chatissa, ja väärin arvanneet päätyvät baaripöytään. Juomia tulee maltillisesti: tahti hoidetaan pelisuunnittelulla.

## Alkuvalikko

`index.html` (verkossa https://ilaris7777.github.io/joma/) on alkuvalikko, jossa valitaan pelimuoto: Biisivisa, Wiki-visa, Ristinolla, Labyrintti, Zoomikuva, Hinta oikein tai Nirmopelit (näppäimet 1–7). `Kaynnista.bat` avaa sen. Jokaisessa pelissä on koko ajan näkyvä Valikko-nappi (vasen yläkulma), joka palaa tänne. Kesken pelin nappi kysyy varmistuksen (toinen klikkaus). Valikko muistaa viimeksi pelatun pelin. Kanava, chat-tilit ja striimin viive asetetaan valikon Studiossa (S), ja chat voi äänestää seuraavan pelin kirjoittamalla 1–7 tai pelin nimen (V antaa 15 s äänestysaikaa, odottaa striimin viiveen, arpoo tasatilanteen näkyvästi ja avaa voittajan; Esc keskeyttää). Kun chat on yhdistetty, otsikko kertoo chatille, että se saa äänestää.

**Twitch, Kick ja YouTube:** jokaisen pelin alkuruudussa kirjoitetaan kanavan nimi (pikanapit ilaris, omaquu, nirmo, OfficialPappaPelaa). Sen alla on **Chat-tilit**-laatikko, jossa on kolme ruutua: Twitch, Kick ja YouTube. Peli seuraa kaikkia täytettyjä ruutuja yhtä aikaa; tyhjä ruutu = sieltä ei seurata. Oletuksena Twitch ja Kick = kanavan nimi ja YouTube tyhjä (OfficialPappaPelaalla valmiina `@OfficialPappaPelaa`). Muutokset muistetaan kanavakohtaisesti (`joma_tilit`), "Oletukset" palauttaa ne. Kanavan omistaja tunnistetaan juontajaksi kaikilla kolmella. Yhteinen koodi on tiedostossa `js/yhteiset/chat.js` (`JomaChat`, pikanappien lista `STREAMERS`).

**Juontaja pelaa myös hiirellä (kaikki pelit):** juontaja voi klikata pelin vaihtoehtoja hiirellä, ja klikkaus lasketaan täsmälleen kuin juontaja olisi kirjoittanut saman chattiin. Juontaja on aina se kanava, jonka chattia luetaan, ja nimenä näkyy juontajan oma chatnimi (oletus Twitch-tili). Klikattavat: A–D-vaihtoehdot, aihe-/genre- ja kilpajuoksuäänestys (Biisivisa, Wiki-visa; Järjestä-kierroksessa neljä klikkausta järjestyksessä, uusi klikkaus poistaa), hinta- ja kategoriavaihtoehdot (Hinta oikein), reitin kirjain kartalla tai vastausohjeessa (Labyrintti), ilmoittautuminen, veikkaus ja laudan ruudut (Ristinolla, Megaruksi; Megaruksissa esine tai kyky repusta/kyvyistä ja sen jälkeen kohderuudut, Esc peruu) sekä Megaruksin äänestykset. Zoomikuvassa ei ole vaihtoehtoja: nimi kirjoitetaan chattiin. Klikattu vaihtoehto ei korostu ruudulla, ettei valinta paljastu chatille. Testi: `node tyokalut/yhteiset/hiiri_testi.cjs`.

**YouTube-chat** luetaan YouTuben virallisella rajapinnalla (YouTube Data API v3, `liveChat/messages/stream`). YouTube-ruutuun käy `@kanava`, kanavan UC-tunnus tai livelähetyksen osoite. Peli etsii kanavan käynnissä olevan lähetyksen itse (ja odottaa, jos lähetys ei ole vielä alkanut). Tarvitaan kerran ilmainen API-avain:
1. Avaa https://console.cloud.google.com/, luo projekti ja ota käyttöön **YouTube Data API v3** (APIs & Services → Library).
2. APIs & Services → Credentials → Create credentials → **API key**. Rajaa avain mieluiten: Application restrictions → Websites → `https://ilaris7777.github.io/*` ja `http://localhost:*/*`, API restrictions → YouTube Data API v3.
3. Liitä avain pelin Chat-tilit-laatikon API-avain-ruutuun (näkyy, kun YouTube-ruutu on täytetty). Avain tallentuu selaimeen (`joma_yt_avain`).
Kiintiö: oletuksena 10 000 yksikköä / vrk, chatin luku vie noin 1 800 / tunti, eli noin 5 tuntia striimiä päivässä.

Peliä vaihdettaessa viimeksi käytetty kanava muistetaan 16 tuntia (`joma_kanava`): Biisivisa ja Wiki-visa yhdistävät siihen itsestään, Ristinollassa, Megaruksissa ja Labyrintissa se on valmiina kentässä. Pelaajien juomat, kippis-tilastot ja `!juoma`-valinnat ovat kaikille peleille yhteisiä kanavakohtaisesti (`juomapelit_v1`), joten ne jatkuvat pelistä toiseen. Yhteinen koodi on kansiossa `js/yhteiset/` (ks. Tiedostorakenne).

## Biisivisa

Musavisa, jossa kuullaan vain ääni. Chat arvaa A/B/C/D, ja väärin vastanneet keräävät huikkia, jotka juodaan yhdessä baaripöydässä pelin puolivälissä ja lopussa.

- 6 145 biisiä ja 827 elokuvan tai sarjan tunnusmusiikkia: noin 100 biisiä jokaisessa 14 yleisgenressä, Suomi-kategoria (537 suomalaista) sekä Trance, 303, Hardstyle ja Hardcore vuosittain. Lisäksi Sekoitus ja Chat äänestää.
- Elokuvat ja Sarjat: 610 elokuvaa ja 217 sarjaa vuodesta 1970 alkaen. Musiikki soi ja arvataan, mistä elokuvasta tai sarjasta se on; paljastus näyttää nimen, vuoden, biisin ja esittäjän. 300 tunnetuinta elokuvaa arvotaan useammin, lyhyet tunnarit soivat uudelleen alusta. Ei mukana Sekoituksessa.
- Aina neljä vaihtoehtoa. Jokaisella biisillä on ovelat harhautusvaihtoehdot (noin 30 eri harhautustapaa). Vaihtoehtojen rakenne ei paljasta oikeaa: joskus kaikki neljä ovat samalta artistilta, joskus kaksi harhautusta on samalta vieraalta artistilta tai jakaa saman nimen, ja oikea on yhtä usein missä tahansa roolissa (`tyokalut/harhautus4.js`).
- **Vastaa jo biisin soidessa:** kaikki neljä vaihtoehtoa tulevat näkyviin yhtä aikaa 5 s kuuntelun jälkeen, ja niiden teksti paljastuu hiljalleen vasemmalta oikealle (8 s). Oikeasta vastauksesta 200 p + nopeusbonus enintään 100 p, joka hupenee 45 sekunnissa (ks. *Reilu pisteytys*). Laskennassa näkyy jokaisen vastausaika ja paljastuksessa kolme nopeinta. STOPin jälkeen vastausaika (oletus 5 s) on viimeinen tilaisuus. Jos juontaja ja kaikki edellisellä kierroksella vastanneet ovat vastanneet, loppuaikaa ei odoteta (vaihtoehdot ovat silti olleet esillä vähintään viive + 7 s).
- **Erikoiskierrokset** (`js/biisivisa/9-erikoiset.js`): noin joka kolmas biisi, ei koskaan ensimmäinen eikä finaali, eikä sama laji kahdesti peräkkäin. Minä vuonna? (vain genreistä, joiden julkaisuvuodet on käyty läpi, sekä elokuvat ja sarjat), Vain 5 sekuntia, Hidastettu tai Pikakelaus ja Sama esittäjä. Oikea vastaus vie yhden kerätyn huikan pois.
- **Kerätyt huikat ja juomatauot** (`js/biisivisa/10-huikat.js`): väärästä vastauksesta huikka, finaalissa kaksi. Ne juodaan yhteisillä juomatauoilla (10 biisissä 5. ja 10. biisin jälkeen), ja viimeksi arvattu biisi soi taustalla. Juomisen jälkeen se jatkuu hiljaa (35 %) seuraavaan biisiin asti. Kolme oikein putkeen vie yhden huikan pois. Putket näkyvät paljastuksessa.
- **Chat vastaan juontaja:** chat saa pisteen, kun enemmistö osuu oikeaan, ja juontaja omastaan. Jos juontaja häviää, hän juo yhden lisää. Jos chat häviää, finaalin osanneetkin juovat yhden.
- Testi: `tyokalut/biisivisa/sisalto_testi.cjs`.
- **Arvataan: Biisi / Vain esittäjä** (aloitusruudulla, muistetaan): esittäjämoodissa vaihtoehdot ovat neljä esittäjää. Harhautukset ovat oikeita artisteja samasta skenestä ja aikakaudelta, samalla äänityypillä ja yhtä tunnettuja (`data/esittajat.js` + `esittajat-2.js`, kootaan `node tyokalut/esittajat/rakenna.cjs`). Sama artisti ei ole kahdesti samassa kysymyksessä (ei myöskään eri kirjoitusasuna, yhteiskappaleena tai yhtyeen jäsenenä), eikä pelissä toistu niin kauan kuin genressä riittää artisteja. Valinta ja biisijono: `js/biisivisa/6-esittaja.js`.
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

Kultamaskinen joulupukki, joka selostaa peliä ja kuittailee baaripöydässä väärin vastanneille nimeltä (463 valmista repliikkiä, ei kielimallia). Nirmo reagoi joka kierroksen tulokseen ja jokaiseen baaripöytään. Testi: `node tyokalut/yhteiset/nirmo_testi.cjs`. Nirmo ei koskaan puhu arvattavan biisin tai äänestyksen päälle.

- Päälle: genrevalikon alla oleva Nirmo-kortti, tai automaattisesti kun yhdistetään kanavalle `nirmo`. Asetuksissa voi laittaa Nirmon kokonaan pois, peliselostuksen tai nimikuittaukset pois, valita paikan ja äänenvoimakkuuden.
- Mykistys: kaiutinnappi hahmon vieressä tai näppäin M. Teksti näkyy edelleen kuplassa.
- Ääni: matala suomalainen miesääni (Piper, fi_FI-harri-medium) koneella paikallisesti. Aja kerran `nirmo/puhe/Asenna-aani.bat` (asentaa tarvittaessa Python 3.12:n, Piperin ja noin 60 Mt äänimallin). Sen jälkeen `Kaynnista.bat` käynnistää äänen automaattisesti. Ilman asennusta Nirmo käyttää valmiita ääninäytteitä ja näyttää muut repliikit tekstinä.

### Juontajan näppäimet

- Välilyönti: STOP / seuraava vaihe (iso nappi oikeassa alakulmassa)
- S: +15 s eteenpäin
- L: soita pidempään (nappi STOPin vieressä). Ensimmäinen painallus jatkaa biisiä 2 minuuttiin, toinen loppuun asti. STOP vie silti heti eteenpäin.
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

Tietovisa, jonka kysymykset syntyvät Wikidatan faktoista joka pelissä uusina. Chat vastaa chattiin, juontaja lukitsee oman vastauksensa näppäimillä, ja väärästä vastauksesta kertyy huikka. Huikat juodaan yhteisillä juomatauoilla samassa baaripöydässä kuin Biisivisassa.

- Faktapankki: maat, kaupungit, Suomen kunnat, vuoret, joet, järvet, meret, tunnetut ihmiset, elokuvat, bändit, euroviisut, urheilu, sodat, hallitsijat, yritykset, alkuaineet, keksinnöt, planeetat ja avaruuslennot, ruoat ja juomat, liput ja vaakunat, kielet, automerkit ja -mallit, video- ja lautapelit, kirjat, eläimet.
- 26 aihetta: Sekalainen, Maantiede, Suomi, Musiikki, Elokuvat, Urheilu, Historia, Eläimet, Tiede, Kulttuuri, Keksinnöt, Avaruus, Ruoka ja juoma, Liput ja vaakunat, Ihmiskeho, Kielet, Autot, Pelit, Kirjat, Euroviisut, Kuninkaalliset ja presidentit, Suomen kunnat, Suomalainen arki, Pelit ja striimit, Uudet Euroviisut, Suomen historia. Lisäksi Chat äänestää (chat valitsee aiheen kirjoittamalla 1, 2 tai 3 juomataukojen jälkeen).
- Vertailut molempiin suuntiin (pisin/lyhin, vanhin/nuorin, suurin, korkein, nopein, painavin, kuumin, syvin, lipputulot, kallein, kauimpana…) neljällä vaihtoehdolla.
- Aina neljä vaihtoehtoa A–D. Harhautukset valitaan oveliksi (samannäköiset nimet, saman alueen ja aikakauden kohteet), vuosikysymyksissä oikean vuoden paikka järjestyksessä arvotaan ja joukossa voi olla numeroiden vaihto (1987 ↔ 1978).
- Käsin kootut pankit ovat tiedostoissa `data/wiki/uusi-*.js` (lähteet tiedoston alussa) ja niiden kysymystyypit tiedostossa `js/wikivisa/kysymykset-6.js`.
- Viimeiset 300 kysymystä jäävät selaimen muistiin (`wikivisa_muisti`), joten saman illan pelit eivät toista toisiaan. Jos aihe loppuu kesken, otetaan kauimmin sitten kysytty.
- Helpolla vaikeudella kysytään vain tunnetuista kohteista: raja on Wikipedian kieliversioiden määrä (`SUOSIO`, `kysymykset-1.js`).
- Erikoiskierros pysyy valitussa aiheessa silloin, kun aiheesta on siihen sopivaa tietoa.
- Kysymysten testi: `node tyokalut/wikivisa/kysymykset_testi.cjs` (yli 20 000 kysymystä, noin 30 s).
- Jokaisessa kysymyksessä on "Vastaa chattiin" -laatikko, jossa näkyy vastausmuoto esimerkin kanssa.
- Erikoiskierros joka 3., 4. tai 5. kysymys (asetuksista):
  - **Vuosilukuarvaus** (`1987`) ja **Lähimmäs** (pelkkä luku, esim. korkeus metreinä): aikajana näyttää kaikkien arvaukset. Lähin voittaa, ja rajan yli (näkyy kysymyksessä) menneet keräävät huikan, paitsi chatin lähin.
  - **Kuka olen?**: vihjeet paljastuvat vähitellen.
  - **Suosiotaisto**: mikä on tunnetuin maailmalla.
  - **Mihin lause kuuluu?**: lause Wikipedia-artikkelista, nimi peitettynä.
  - **Järjestä** (`bdac`): neljä asiaa oikeaan järjestykseen, neljä kuudesta parista oikein päin pelastaa.
  - **Valhe joukossa**: kolme väitettä totta, yksi keksitty.
  - **Kartta-arvaus**: mikä kaupunki on merkitty kartalle. Kartta lähenee maanosaan, ja paljastuksessa näkyvät kaikki neljä kaupunkia.
  - **Kuvan zoomaus**: kuva loitontuu vähitellen.
  - **Yhteinen nimittäjä**: mikä yhdistää kolme asiaa.
  - **Arvaa artikkeli**: Wikipedian johdanto paljastuu lause kerrallaan, chat arvaa nimen vapaasti (kirjoitusvirheet sallitaan). Lähelle osuneesta arvauksesta näkyy "Lämpenee" tai "Polttaa" ja arvaajan nimi, ei itse arvausta.
  - **Wiki-kilpajuoksu**: chat äänestää numerolla 1–3, mitä linkkiä pitkin edetään kohdeartikkeliin. Askelia on viisi. Maaliin pääsystä juontaja kerää huikan, muuten huikan keräävät ne, joiden äänestämä linkki hävisi viimeisellä askeleella.
  - **Totta vai valhe** (`tvt`): kolme väitettä ja yksi viesti, kaksi oikein pelastaa.
  - **Aikajana**: mihin väliin neljäs tapaus kuuluu (A–D).
- **Chatin sabotaasi**: oikeat vastaukset kerryttävät chatin pankkia. Kun tarpeeksi moni katsoja kirjoittaa saman komennon, chat voi ostaa `!tuplaa` (juontaja kerää seuraavassa väärästä vastauksesta kaksi huikkaa), `!piilota` (yksi vaihtoehto piiloon juontajalta) `!kiire` (juontajalla 6 s aikaa), `!laske` (juontajan pitää ratkaista lasku ennen vastaamista) tai `!sekoita` (juontajan kirjaimet A–D tarkoittavat eri vaihtoehtoja, avain näkyy ruudulla). Katsojien vastaamiseen sabotaasit eivät vaikuta.
- **Juomatauot:** 5 kysymyksessä 1, 10:ssä 2, 15:ssä ja 20:ssä 3, viimeinen aina lopussa. Kaksi oikein putkeen vie yhden kerätyn huikan pois. Bonushuikat arvotaan tauolla.
- **Chat vastaan juontaja:** joka kysymyksestä piste chatille (enemmistö tai yhteinen arvio), juontajalle tai molemmille. Häviäjäpuoli ottaa viimeisellä tauolla yhden lisää.
- **Eteneminen:** kun kaikki mukana olevat katsojat ja juontaja ovat vastanneet, äänestys sulkeutuu heti (vaihtoehdot ovat silti ehtineet näkyä viiveellä katsoville).
- Paljastuksessa Wikipedia-kortti: kuva ja suomenkielisen artikkelin alku haetaan suoraan Wikipediasta (vaatii nettiyhteyden, samoin Arvaa artikkeli ja kilpajuoksu).
- Pisteet: jokaisessa kierrostyypissä enintään 150 (A–D ja vapaa arvaus 100 + nopeus 50, vuosi ja luku tarkkuuden mukaan, järjestys oikein päin olevien parien mukaan, kilpajuoksu äänestettyjen askelten mukaan). Finaalissa juomat tuplana, pistetaulu, erityismaininnat ja yhteiset juomatilastot Biisivisan kanssa.

Pelaa: https://ilaris7777.github.io/joma/wikivisa.html tai `Kaynnista.bat` → yläreunan Wiki-visa-nappi (http://localhost:8642/wikivisa.html).

Näppäimet: 1 / 2 / 3 juontajan vastaus, Järjestä-kierroksessa 1–4 järjestyksessä. Vuosiluku-, Lähimmäs- ja Arvaa artikkeli -kierroksilla juontaja kirjoittaa vastauksensa chattiin kuten muut. Välilyönti seuraava vaihe, M Nirmon mykistys.

## Ristinolla

`ristinolla.html` (https://ilaris7777.github.io/joma/ristinolla.html). Pelin alussa valitaan tila: **Turnaus** (alla) tai **Megaruksi** (`megaruksi.html`, avautuu tilavalinnasta).

### Turnaus


- Ilmoittautuminen: kirjoita chattiin `!pelaa1` (`!pois` peruu ennen alkua). Juontaja aloittaa välilyönnillä, kun pelaajia on vähintään kaksi. Kaavio arvotaan, ylimääräiset saavat vapaakierroksen.
- Kaavio näyttää, kuka pelaa seuraavaksi ja kuka valmistautuu sen jälkeen.
- Ennen jokaista ottelua chat veikkaa voittajaa (oletus 25 s), sitten ottelu alkaa itsestään. Veikkausnumerot vuorottelevat otteluittain 1/2 ja 3/4, koska Twitch ei päästä samaa viestiä kahdesti peräkkäin. Juomakuittaukseksi käy `!juotu`, `juotu`, `kippis` tai `tyhjä`.
- Lauta 20×20, viisi suoraan voittaa. Vuorossa oleva pelaaja kirjoittaa ruudun chattiin, esim. `j10` (sarake a–t, rivi 1–20). Ajat: ks. Shakkikello.
- Häviäjä juo ja väärin veikanneet juovat, `!juotu` kun lasi on tyhjä.
- Varoitukset: turnauksen pelaajan on veikattava muiden otteluita, ja väliin jäänyt veikkaus tai siirto antaa varoituksen. Kaksi menee, kolmas pudottaa turnauksesta (vastustaja etenee).
- **Ottelun kesto:** shakkikello rajaa ajan, ja viiden suora ratkaisee yleensä ensin: oletusajoilla ottelu on tyypillisesti 5–6 min (joka kymmenes yli 11 min) ja turnaus 8 pelaajalla noin 1 h, 20 pelaajalla 1 h 50 min, 40 pelaajalla reilut 3 h (`node tyokalut/ristinolla/kesto_simulointi.cjs`). Kummallakin rinnakkaisottelulla on omat kellot, ja finaalin jokainen erä alkaa täydellä ajalla. Jos lauta täyttyy, pisin suora ratkaisee (tasan: kummalla niitä on enemmän, lopuksi arpa).
- **Iso turnaus (11+ pelaajaa):** alkukierrosten ottelut pelataan kaksi rinnakkain, veikkausnumerot `1/2` ja `3/4` (myös samassa viestissä `1 3`). Välierät ja finaali pelataan yksitellen, finaali on paras kolmesta.
- **Erikoisottelut:** välierissä ja joka kolmannessa ottelussa chat valitsee säännön: Pikaottelu (vuoroaika enintään 10 s), Valmis alku tai Tuplavastaus. Lauta ja viiden suora eivät muutu.
- **Poissaolijat:** `!luovuta` luovuttaa ottelun. Juontajalle tulee *Ohita vuoro* -nappi (tai välilyönti), kun vuorossa oleva on ollut hiljaa viiveen + 10 s. Väliin jääneen vuoron jälkeen seuraava vuoro on enintään 10 s. Jos molemmat jättävät vuoron väliin, kellot seisovat ja ensimmäinen siirto jatkaa ottelua. Muuten voittaa se, jolla on enemmän aikaa jäljellä (tasan: arpa).
- **Yleisö ottelun aikana:** veikkausnumero siirtää voittajamittaria, ja ruutu (esim. `j10`) veikkaa seuraavaa siirtoa. Yleisön suosikki näkyy haamuna vasta siirron ja viiveen jälkeen. Näistä ei juoda.
- **Seuraava turnaus:** `!pelaa1` kesken turnauksen vie jonoon, ja aula täyttyy siitä. Turnaus on selaimen muistissa (`ristinolla_kesken`): F5 jatkaa samasta asemasta ja samoista kelloajoista, muuten alkuruudussa on Jatka-nappi 3 tunnin ajan.
- Koodi `js/ristinolla/`: `1-saannot.js` (säännöt ilman ruutua), `2-ottelu.js` (laudat, vuorot, kellot), `3-yleiso.js` (mittari ja siirtoveikkaus), `4-muisti.js` (F5), `peli.js` (aula, kaavio, veikkaus, tulos). Testi: `node tyokalut/ristinolla/sisalto_testi.cjs`.
- Asetuksissa vuoroaika, kokonaisaika, veikkausaika ja voiko väärästä veikkauksesta juoda. Juomatilastot ovat yhteiset muiden pelien kanssa.

### Shakkikello (Turnaus ja Megaruksi)

`js/yhteiset/kello.js` (`JomaKello`), `css/kello.css`. Juontaja valitsee ajat yhdistämisruudussa ja voi muuttaa niitä aulassa: valmiit napit tai oma aika kirjoittamalla (`25`, `90 s`, `1:30`, `2 min`).

- **Vuoroaika** (suositus 20 s): kun se loppuu, vuoro menee ohi ja pelaaja saa varoituksen.
- **Kokonaisaika / pelaaja** (suositus Turnaus 3 min, Megaruksi 2 min, tai Ei rajaa): kuluu vain omalla vuorolla. Kun se loppuu, ottelu häviää, Megaruksissa koko tiimi. Yksin tiimissä pelaava saa kaksinkertaisen ajan, vaihtopelaaja täyden.
- Katsojan kello lähtee vasta viiveen + 2 s jälkeen, juontajan heti. Megaruksin valinnat pysäyttävät kellon, ja Aikapullo antaa 10 s molempiin aikoihin. Jos kukaan ei ole siirtänyt, Megaruksi keskeytyy ilman voittajaa.
- Testi: `node tyokalut/yhteiset/kello_testi.cjs`.

## Labyrintti

`labyrintti.html` (https://ilaris7777.github.io/joma/labyrintti.html). 15 kierrosta, joka kierroksella uusi arvottu kartta, neljä reittiä A–D ja vähän vastausaikaa (oletus 25 s, säädettävä 15–60 s aloitusruudulla). Vain yksi reitti on oikea. Aika ei riitä tarkistamiseen, joten välillä on pakko arvata.

- **Kierrostyypit (17):** Umpikuja (mikä pääsee maaliin), Nopein reitti, Kilpajuoksu (eri nopeudet), Ansat, Keräily, Yksisuuntaiset, Siirtyvät seinät, Sumu, Avain ja ovi, Portaalit, Langat, Käännetty reitti, Lasersäteet, Liukas jää, Muisti, Vartijat ja viimeisen kierroksen Suuri finaali.
- **Uudet tyypit (12/2026):** *Lasersäteet*: peilit kääntävät säteitä, yksi osuu maaliin. *Liukas jää*: neljä nuolisarjaa, joka siirrolla liu'utaan esteeseen asti; mikään väärä sarja ei edes ylitä maalia. *Muisti*: neljä värireittiä kulkee kuvien kautta 8–9 s, reitit katoavat ja vasta sitten kysytään yhtä kuvaa (aikaisempia vastauksia ei lasketa, nopeus lasketaan kysymyksestä). *Vartijat*: partioalue näkyy vain vartijan liikkeestä (lämmittelyssä myös pisteinä). *Suuri finaali*: ansat, vartijat ja nuolet yhtä aikaa, jokainen väärä reitti kaatuu eri esteeseen.
- **Kartat:** ruudukko, kuusikulmiot tai ympyrä, seininä tai putkina. Vaikeus kasvaa: kierrokset 1–4 lämmittelyä, 5–10 kovia, 11–15 lähes mahdottomia.
- **Kaari:** juomatauot jakavat pelin kolmeen osaan. Osa 1 helpot säännöt ja yksi uusi tyyppi, osa 2 esteet ja muisti, osa 3 vaikeimmat, kierros 15 on aina Suuri finaali (pisteet ja huikat tuplana). Jokaisessa pelissä on kaikki neljä uutta tyyppiä, sama tyyppi ei toistu eikä kahta samantapaista tule peräkkäin (`makePlan`).
- **Teemat (8):** neon, baari, viemäri, avaruus, joulu, ruutuvihko, farao ja sienimetsä. Teema arvotaan ja vaihtuu kahden kierroksen välein.
- **Vastaaminen:** `a`–`d` tai numero. Numerot 1–4 ja 5–8 kelpaavat aina (Twitch estää saman viestin kahdesti). Juontaja vastaa omassa chatissaan kuten muut tai painaa näppäimiä 1–4 (myös A–D käy); näppäimellä annettu vastaus kirjautuu kanavan nimellä. Juontajasta näkyy vain, että hän vastasi, ei mitä.
- **Maali:** kierroksen alussa kultaiset renkaat supistuvat maaliin ja muu kartta himmenee hetkeksi, sen jälkeen maalin ympärillä sykkii rengas. Portaaleissa rengas näyttää lähdön ja Langoissa lamput.
- **Langat:** tiheä lankaverkko (6, 8 tai 9 lankaa, joista neljä on A–D), langat kääntyvät pyöreästi ja risteävät vain kohtisuoraan. Lamppuja on 2–4, mutta vain yksi niistä saa virtansa A–D-langasta, joten lampusta taaksepäin seuraaminen ei riitä yhdellä yrityksellä.
- **Ratkaisu:** jokainen reitti näytetään vuorotellen, ja matka, aika tai saalis näkyy reitin vieressä, kun sillä on merkitystä.
- **Juominen:** väärin vastanneet keräävät huikan (finaalissa kaksi), samoin mukana olleet, jotka eivät ehtineet vastata. Huikat juodaan yhdessä juomatauoilla 5., 10. ja 15. kierroksen jälkeen (ks. Juomisen kesto). Juontaja saa jakaa bonushuikan, jos on itse oikeassa ja alle viidesosa katsojista osui. `!juoma lonkero` valitsee oman juoman (yhteinen kaikille peleille).
- **Ei turhaa odottelua:** kun kaikki edellisellä kierroksella vastanneet ovat vastanneet, vastausaika päättyy 3 s kuluttua (aikaisintaan 8 s + striimin viive; siirtyvissä seinissä vasta viimeisen asennon aikana). Sama koskee ajan loputtua odotettavaa viivevaraa: juontajaa ei silloin enää odoteta, koska hänen aikansa on jo ohi.
- **Chatin sabotaasit:** tarjolla yksi kerrallaan, vaihtuu juomataukojen kohdalla (järjestys arvotaan): `!sumu` peittää kartan sumuun, `!peili` kääntää kartan vasen oikealle kahdesti kesken kierroksen ja `!pimeys` sammuttaa valot, jolloin kaksi valokeilaa kiertää. Kolme katsojaa riittää (alle kuudella pelaajalla kaksi). Jos seuraava kierros ei sovi sabotaasiin, se odottaa sopivaa. Finaalia ei voi sabotoida.
- **Putki:** kaksi oikein peräkkäin pyyhkii yhden kerätyn huikan.
- **Chat vastaan juontaja:** chatin enemmistön vastaus vastaan juontajan vastaus joka kierroksella. Häviäjäpuoli saa huikan viimeiselle juomatauolle, tasapelissä ei kukaan.
- **Vihje:** Jos kaksi kierrosta peräkkäin menee huonosti, peli poistaa yhden väärän reitin kesken kierroksen.
- **Juontaja:** välilyönti etenee. Pisteet 100 + nopeusbonus enintään 50 (siirtyvissä seinissä viimeisestä asennosta, muistissa kysymyksestä), finaali tuplana, Labyrintin tietäjälista on oma, juomatilastot yhteiset.

Labyrintin koodi on kansiossa `js/labyrintti/`: `generaattorit.js` ja `generaattorit-uudet.js` (karttageneraattorit, puhdas logiikka ilman DOMia), `1-tila-ja-kierros.js`, `1b-kaari.js` (kaari, sabotaasit, putki, ottelu), `2-piirto.js`, `2b-uudet-kierrokset.js` (uusien tyyppien säännöt ja piirto) ja `3-tulos-ja-juomat.js`; tyylit `css/labyrintti.css`. Muokkaa tiedostoja suoraan, koontivaihetta ei ole. `node tyokalut/labyrintti/gen_test.cjs 60` tarkistaa riippumattomalla ratkaisijalla, että jokaisessa generoidussa kierroksessa on täsmälleen yksi oikea vaihtoehto (valinnaisesti vain tietyt tyypit: `gen_test.cjs 2000 laser,ice`). `node tyokalut/labyrintti/sisalto_testi.cjs` pelaa uudet tyypit, sabotaasit ja koko pelin selaimessa.

## Zoomikuva

`zoomikuva.html` (https://ilaris7777.github.io/joma/zoomikuva.html). Kuva alkaa todella läheltä ja loitontuu tasaisesti, kunnes koko kuva näkyy. Chat kirjoittaa kohteen nimen suomeksi (ei A–D-vaihtoehtoja).

- **Sarja:** 5, 10 (oletus), 15 tai 20 kuvaa, aikaa 20–90 s kuvaa kohden (oletus 40 s) ja striimin viive. Aihe: Sekoitus tai yksi aihe, valitaan aulassa ennen jokaista sarjaa (eläimet, ruoka ja juoma, esineet, kulkuneuvot, nähtävyydet, Suomi, kasvit ja sienet, liput, logot, julkkikset). Sama kuva ei toistu, ennen kuin suurin osa on nähty (`zoomikuva_nahdyt`).
- **Pisteet:** oikeasta 6 000 ja nopeudesta enintään 4 000 lisää. Ensimmäisen oikean jälkeen nopeuslisä säilyy 5 s ja pienenee sitten enintään puoleen, eikä katsojan aika voi olla juontajan jo kirjoittamaa oikeaa parempi. Väärä arvaus −500 saman kuvan pisteistä (ei alle nollan), putki +250 kuvaa kohden, enintään +1 000.
- **Paljastustavat** (`js/zoomikuva/3-paljastustavat.js`): noin joka kolmas kuva avautuu muuten kuin loitontumalla: pikselit, laatat, valokeila tai pyörre (sisäkkäiset kehät kiertyvät paikoilleen). Tavan nimi näkyy kuvan alussa. Liput aina loitontuvat. Kaikissa tavoissa koko kuva näkyy viimeiset 15 % ajasta. Vaikeus katsottiin silmin seitsemästä vaiheesta kuvaa kohden (tunnistettavissa noin 35–60 %:n kohdalla) ja mitattiin koneella 36 kuvasta (`tyokalut/zoomikuva/vaikeus.cjs`, MobileNet v2, mediaani: loitontuminen 60, laatat 75, pyörre 80, pikselit 85, valokeila 90 %). Kone on ihmistä heikompi peitetyissä ja karkeissa kuvissa, joten luku on yläraja; valokeilaa helpotettiin mittauksen jälkeen. Testissä tavan voi pakottaa: `&tapa=laatat,kehat`.
- **Hudit ja "Matti on lähellä"** (`js/zoomikuva/4-arvaukset.js`, sanat `data/zoomikuva/lisat.js`): viisi viimeisintä väärää arvausta kuvan vieressä. Katsojan omaa tekstiä ei näytetä koskaan, vain sanapankin sana. Henkilöt, liput ja logot näkyvät vain oman aiheensa kuvissa. Oikean nimen osia ja kirjoitusvirheitä ei näytetä. Puolet vääristäkin sanoista jää arvalla näyttämättä, joten puuttuva sana ei kerro oikeasta. Liian yleinen sana (kotka merikotkasta) tuo rivin "Matti on lähellä" ilman sanaa, eikä pelkästä yleisestä sanasta kerry huikkaa.
- **Chat vastaan juontaja:** chat saa pisteen, kun vähintään puolet arvanneista katsojista osui. Tilanne näkyy yläpalkissa paljastuksesta alkaen. Viimeisellä tauolla hävinnyt juontaja juo yhden huikan lisää, hävinneestä chatista jokainen vähintään yhden.
- **Kesken kuvan** näkyy muuten vain, ketkä ovat arvanneet, ei sitä menikö oikein. Kuva kestää aina koko ajan (juontaja voi lopettaa välilyönnillä).
- **Kuvan jälkeen:** oikea vastaus, nopein arvaaja ja pisteet näkyvät kuvan päällä. Arvanneet mutta väärin vastanneet keräävät huikan, ja 5 s:n laskuri seuraavaan kuvaan alkaa heti.
- **Juomatauko** joka viidennen ja viimeisen kuvan jälkeen (10 kuvassa kaksi): kerätyt huikat juodaan yhdessä (`!juotu`), tauolla enintään 2 katsojaa kohden. Tauon jälkeen näkyy hetken sarjan kärki.
- **Loppu:** tulostaulu (pisteet, oikein x/N, väärät, paras putki, nopein arvaus), erityismaininnat ja kaikkien aikojen listat.
- **Vastaussäännöt** (`js/zoomikuva/1-tunnistus.js`): isot kirjaimet, välilyönnit, väliviivat ja ääkköset eivät merkitse (`eiffeltorni`, `eiffel torni`). Kirjoitusvirheitä sallitaan nimen pituuden mukaan: 1–4 kirjainta 0, 5–7 kirjainta 1, 8–12 kirjainta 2, pidemmissä 3 (`eifeltorni` käy). Pelkkä osa ei käy (`torni`), eikä toisen kohteen nimi tai sitä lähempänä oleva arvaus (`merikotka` ei käy maakotkaksi). Julkkiksista riittää sukunimi, lipuista maan nimi tai "X:n lippu". Tavallinen juttelu ei ole arvaus. Arvausten välisellä tauolla kirjoitettu nimi tarkistetaan tauon jälkeen.
- **Kuvat:** Wikidatan pääkuvat (P18) Wikimedia Commonsista, ladataan valmiiksi aulasta alkaen (ks. Lataukset). Kohdelista on `tyokalut/zoomikuva/kohteet.txt` (`aihe|vastaus;muut nimet|tiedosto|leveys|korkeus`); muokkauksen jälkeen `python3 tyokalut/zoomikuva/kohteet.py` kirjoittaa `data/zoomikuva/kohteet.js`:n. Pelkkää tekstiä olevat logot ovat listassa `ZK_KARSITUT` (`lisat.js`), eikä niitä arvota.
- **Testit:** `node tyokalut/zoomikuva/match_test.cjs` (vastaussäännöt), `node tyokalut/zoomikuva/piste_testi.cjs` (pisteet ja se, ettei oikea paljastu kesken kuvan), `node tyokalut/zoomikuva/kulku_testi.cjs` (vaiheiden kulku), `node tyokalut/zoomikuva/sisalto_testi.cjs [katsojia] [leveys] [korkeus]` (paljastustavat, hudit, tauot, ottelu) ja `node tyokalut/zoomikuva/smoke.cjs` (3 kuvan sarja nopeutettuna). Testiparametrit: `?testi&nopea=4&kohde=Eiffel-torni,kissa`.

Koodi: `js/zoomikuva/1-tunnistus.js` (nimien vertailu), `3-paljastustavat.js`, `4-arvaukset.js` ja `2-peli.js` (ladataan viimeisenä), tyylit `css/zoomikuva.css`.

## Hinta oikein

`hinta.html` (https://ilaris7777.github.io/joma/hinta.html). Kymmenen oikeaa tuotetta kuvineen. Kuva ja nimi näkyvät heti, ja speksejä paljastuu tasaisesti arvausajan kuluessa (oletus 20 s, säädettävä 15–60 s). Chat valitsee neljästä hinnasta A–D. Lopuksi tulostaulu näyttää voittajan nimimerkillä.

- **Kategoriat:** Alko, Ruokakauppa (S-kaupat), Elektroniikka (Verkkokauppa.com), IKEA, Steam-pelit (normaalihinta) ja Tori.fi (myyjän pyytämä hinta). Lisäksi **Sekoitus**, jossa kategoriat jaetaan tasaisesti pakasta, ja **Chat äänestää**: pelin alussa jokainen katsoja äänestää omaa kategoriaansa numerolla 1–7 tai nimellä (myös Sekoitus käy), 15 s + striimin viive. Kymmenen tuotetta jaetaan äänten suhteessa: 10 % äänistä = 1 tuote, jäljelle jäävät paikat saavat ne, jotka ovat lähimpänä seuraavaa tuotetta (tasatilanteessa arvotaan). Juontaja äänestää näppäimillä 1–7, välilyönti sulkee kellon ja toinen painallus näyttää tuloksen.
- **Erikoiskierrokset (3 pelissä):** tuotteet 2–3, 5–6 ja 8–9, ei koskaan kahta peräkkäin eikä samaa tyyppiä kahdesti. Joka pelissä **Ostoskori** (kolmen tuotteen yhteishinta) ja **Kallein** (neljä tuotekuvaa, hinnat paljastuvat halvimmasta alkaen). Kolmantena vuorottelevat **Hintaluokka** (kolme maksaa esim. 25–35 €, mikä ei) ja **Hintaketju** (onko seuraava tuote kalliimpi vai halvempi, kaksi kertaa). Sekoituksessa tuotteet tulevat eri kategorioista. Mukaan kelpaa vain tuote, jonka pakkauskoko näkyy nimessä. Testeissä `?erikois=kori|kallein|outo|ketju`.
- **Chatin kassa:** jokainen katsojan oikea vastaus tuo euron. Kun rahaa on tarpeeksi ja 1–3 katsojaa pyytää samaa, seuraava tuote osuu juontajaan: `!kiire` (juontajalla vain 10 s) tai `!lasku` (juontaja juo huikan, jos ei osu). Katsojien aikaan tai pisteisiin ne eivät vaikuta.
- **Chat vastaan juontaja:** tilanne yläpalkissa. Viimeisestä tuotteesta ei kerätä huikkia, vaan ottelun hävinnyt puoli juo: juontaja yhden huikan lisää, katsojista ne, joilla ei vielä ole huikkaa.
- **Kaikki vastanneet:** kun kaikki kahden viime tuotteen aikana mukana olleet ja juontaja ovat vastanneet (aikaisintaan 8 s + viive), kierros loppuu 3 s:n päästä.
- **Loppuruutu:** "Illan yllättävin hinta" on hinta, johon harvin osui.
- **Pisteet:** oikea vastaus 200 + nopeusbonus enintään 100, joka pienenee tasaisesti arvausajan kuluessa. Vastausta saa vaihtaa, viimeisimmän aika ratkaisee. Paljastuksessa näkyvät kolme nopeinta oikein vastannutta.
- **Hinnat:** oikean hinnan sija 1–4 arvotaan tasaisesti, vaihtoehdot ovat halvimmasta kalleimpaan. Kaikki neljä ovat saman kategorian oikeita tuotehintoja, joten hinnan loppuosa ei paljasta vastausta (`node tyokalut/hinta/vaihtoehdot_testi.cjs`).
- **Juominen:** vain **kauimmas arvanneet** (väärä vaihtoehto, joka on suhteessa kauimpana oikeasta hinnasta) keräävät huikan. Huikat juodaan yhdessä juomatauoilla 5. ja 10. tuotteen jälkeen (baaripöytä, 5-4-3-2-1-KIPPIS!, `!juotu`).
- **Kulku:** paljastuksen jälkeen 5 sekunnin ajastin ja seuraava tuote alkaa itsestään. Välilyönti ohittaa. Juontaja vastaa näppäimillä 1–4 tai chattiin.
- **Valikoima (19.12.2026):** noin 7 350 tuotetta: Alko 288, IKEA 1 259, S-kaupat 2 200, Verkkokauppa.com 1 498, Steam 513, Tori.fi 1 595. Torista näytetään vain kunta ja maakunta, ja puhelinnumerot ja sähköpostit poistetaan kuvauksista. Kuvat haetaan suoraan kauppojen palvelimilta (ei tallenneta repoon).
- **Kuvat:** Ilarin tekemät kuvat ovat kansiossa `kuvat/hinta/` (kategoriakuvakkeet, tausta, logo, hintalappu, pokaali ja jalusta). Autot- ja Asunnot-kuvakkeet odottavat dataa (autot.tori.fi ja Oikotie eivät ole vielä mukana).
- **Tuotteet:** sama tuote ei toistu peräkkäisissä peleissä (muisti selaimessa). Jos tuotteen kuva ei lataudu, peli vaihtaa toiseen tuotteeseen.

Koodi `js/hinta/` (`1-tila-ja-chat.js`, `2-kierros.js`, `3-tulos-ja-juomat.js`, `4-erikoiskierrokset.js`, `5-chatin-valta.js`), tyylit `css/hinta.css`, tuotteet `data/hinta/<kategoria>-<n>.js` (`[nimi, hinta, kuva, [[otsikko, arvo], ...]]`) ja `data/hinta/hinnat.js` (kuvaosoitteiden alku, keruupäivä). Tuotteiden päivitys: `python3 tyokalut/hinta/keraa.py <lähde>` (ikea, skaupat, verkkokauppa, tori + tori_tiedot, steam) kirjoittaa `out/`-kansioon; Alkon lista `tyokalut/hinta/alko.tsv` haetaan selaimessa Alkon tuotehausta. Sen jälkeen `python3 tyokalut/hinta/rakenna_data.py <keruukansio>` kirjoittaa data-tiedostot ja päivittää skriptilistan `hinta.html`-sivulle. `rakenna_data.py --siivoa` siivoaa nykyisen datan ilman uutta keruuta. Testit: `node tyokalut/hinta/kierros_testi.cjs`, `node tyokalut/hinta/testi.cjs mix` (palvelin portissa 8650), koko peli ja erikoiskierrokset: `node tyokalut/hinta/sisalto_testi.cjs`.

## Jouheva eteneminen (ei ylimääräisiä painalluksia)

Kaikki pelit etenevät vaiheesta toiseen itsestään rauhallisella ajastimella. Juontaja voi silti viedä peliä heti eteenpäin isolla napilla tai välilyönnillä, ja Biisivisassa ja Wiki-visassa P pysäyttää ajastimen puhumisen ajaksi.

- Biisivisa ja Wiki-visa: asetus "Etene itsestään" on poistettu, eteneminen on aina päällä. Biisivisassa STOP tulee itsestään, kun biisiä on kuunneltu 60 s (juontaja voi painaa STOPia jo 30 s:n jälkeen).
- Ristinolla: kaavio avaa veikkauksen 9 s:n jälkeen (sääntöäänestyksessä viive + 9 s). Veikkaus päättyy etuajassa, kun turnauslaiset ja viimeksi veikanneet ovat veikanneet. Tulosnäkymä palaa kaavioon, kun kaikki juojat ovat kuitanneet `!juotu` (4 s) tai juoma-ajan jälkeen, ja jos kukaan ei juo, 8 s:n jälkeen.
- Megaruksi: tulos siirtyy aulaan samoin, ja aulasta seuraava matsi alkaa 15 s:n jälkeen, kun molemmissa tiimeissä on pelaaja. Illan ensimmäinen matsi aloitetaan napilla.
- Labyrintti: tulos siirtyy 5,5 s:n jälkeen (ennen juomataukoa 7 s) aina eteenpäin. Juomatauko on joka viidennen kierroksen jälkeen ja jatkuu itsestään juoma-ajan jälkeen.
- Napilla aloitetaan edelleen: pelin aloitus, ensimmäinen turnaus- tai matsiaula ja uusi peli lopputulosten jälkeen.
- Muutokset teki aikanaan `tyokalut/arkisto/yhteiset/apply_jouheva.py`; nyt ne ovat suoraan pelien moduuleissa.

## Reilu pisteytys

Kaikki pelit laskevat pisteet samalla säännöllä (`js/yhteiset/pisteet.js`, `JomaPisteet`):

- **Oma kello:** juontaja näkee kuvan heti, katsoja vasta striimin viiveen jälkeen. Viive vähennetään vain katsojilta, joten sama reaktioaika antaa samat pisteet.
- **Osaaminen ensin:** nopeuden osuus on enintään kolmannes (kuvapeleissä 40 %). Ensimmäiset 3 s ovat kaikille täydet.
- **Ajan loputtua** katsojia odotetaan viive + 2 s. Juontajan aika loppuu ajastimeen kaikissa peleissä, myös Ristinollan ja Megaruksin vuoroissa ja veikkauksissa sekä kaksintaistelussa.
- **Liiga:** kierroksesta 1 LP vastaamisesta ja 3–10 LP pisteiden suhteessa kierroksen parhaaseen. Ristinolla ja Megaruksi: voitto 10, häviö 2, turnauksen mestari +10, veikkaus oikein 4, väärin 1. Juontajan eri kirjoitusasut lasketaan yhteen.
- **Testi:** `node tyokalut/yhteiset/pisteet_testi.cjs`.

## Vastausaika ja striimin viive

Twitch-striimissä chat näkee kuvan viiveellä, joten kaikissa peleissä on reilusti aikaa ja aika on säädettävissä. Pelit muistavat valinnan.

- **Biisivisa ja Wiki-visa:** asetuksissa *Vastausaika* (Biisivisassa 5–90 s, oletus 5 s, koska vastata voi jo biisin aikana ja tämä on STOPin jälkeinen loppuaika; Wiki-visassa 10–90 s, oletus 20 s) ja *Striimin viive* (0–20 s, oletus 8 s). Viiveen ajan vastauksia otetaan vielä vastaan ajastimen jälkeen. Wiki-visan erikoiskierrokset saavat oman lisäaikansa tämän päälle.
- **Labyrintti:** aloitusruudulla *Vastausaika* (15–60 s, oletus 25 s) ja *Striimin viive* (oletus 8 s).
- **Ristinolla ja Megaruksi:** vuoroaika ja kokonaisaika (ks. Shakkikello), veikkausaika 10–60 s, oletus 25 s. Megaruksin tiimivalinnat kestävät 15–20 s ja chatin äänestys 22 s.
- **Juomisen kesto (kaikki pelit):** 5 s valmistautuminen ja 10 s juoma-aika. Sen jälkeen peli odottaa vielä striimin viiveen verran viimeisiä kuittauksia, tai jatkaa heti, kun kaikki ovat kuitanneet. Ajat: `JomaBaari.VALMIS` ja `AIKA` (`js/yhteiset/baaripoyta.js`), visoissa `JUO_VALMIS` ja `JUO_AIKA` (`js/visa/yhteiset.js`).
- **Juomakuittaus:** `!juotu` / `kippis` lasketaan kaikissa peleissä vasta, kun juomisen ajastin on käynnistynyt (ei juojien esittelyn tai lähtölaskennan aikana, eikä alle 2 s ajastimen alusta). Juomisaika mitataan ajastimen alusta.
- Striimin viive on yhteinen kaikille peleille (`joma_viive`), vastausaika pelikohtainen (`joma_aika_<peli>`).

## Molemmissa peleissä

- Alkuvalikon yläreunassa pelinvalinta (Biisivisa / Wiki-visa) ja koko näyttö -nappi.
- **Äänet:** peleissä ei ole ääniefektejä. Vain Biisivisan musiikki kuuluu, ja kanavalla nirmo Nirmon puhe (mykistys M). Äänenvoimakkuussäädin näkyy yläpalkissa vain, kun sivulla on ääntä.

## Tiedostorakenne (moduulit)

Pelit on pilkottu moduuleihin (Ilari 2026-12-19). Jokainen peli on kevyt HTML-sivu (pelkkä rakenne), joka lataa tyylit, datan ja logiikan erillisistä tiedostoista tavallisina `<script src>`-tiedostoina. Koontivaihetta ei ole: muokkaa tiedostoja suoraan, ja muutos näkyy heti (myös GitHub Pagesissa). Yksikään koodimoduuli ei ole yli 50 kt; isot tiedostot ovat pelkkää dataa.

Skriptit ladataan sivun järjestyksessä ja niillä on yhteinen globaali näkyvyys, joten pelin osa voi käyttää aiemmin ladatun osan muuttujia (`S`, `PREFS`, `$` …). Funktioita voi kutsua tiedostosta toiseen; latauksen aikana ajettava koodi saa käyttää vain aiemmin ladattuja tiedostoja. Kaksi tiedostoa samalla sivulla ei saa määritellä samaa nimeä (`const`, `let`, `function`), eikä nimeä `top`, `location` tai `document`.

**Yhteiset kaikille peleille** (`js/yhteiset/`)
- `valikkonappi.js` – Valikko-nappi ja kanavan muistaminen pelien välillä (`JomaNav`)
- `chat.js` – Twitch-, Kick- ja YouTube-chat, chat-tilit, chat-loki ja viestien siivous (`JomaChat`)
- `valitus.js` – `!valitus`-kaksintaistelu juontajaa vastaan (`JomaDuel`); arvauskysymykset lähteineen `data/kaksintaistelu.js` (105 kpl, sama kysymys palaa vasta kun kaikki on käyty läpi)
- `pisteet.js` – yhteinen pistesääntö (`JomaPisteet`): nopeuslisä, viiveen vähennys, viivevara
- `vastakkain.js` – chat vastaan juontaja -ottelu (`JomaVastakkain`): piste sille, kumpi osui; tilanne yläpalkissa, häviäjäpuoli juo huikan viimeisellä tauolla
- `kausi.js` – kausi ja liigataulukko (`JomaKausi`): kuukauden liigapisteet kaikista peleistä, `!sija` ja `!liiga` chatissa. Koko taulukko `liiga.html`
- `hiiri.js` – juontajan hiirivastaus (`JomaHiiri`): klikkaus = juontajan chattiviesti (`JomaChat.host`)
- `aanestys.js` + `css/aanestys.css` – chat äänestää (`JomaAani`): Biisivisan genre, Wiki-visan aihe ja kilpajuoksu, Hinta oikein -pelin kategoriat ja alkuvalikon peli. Samat säännöt kaikissa: viimeisin ääni on voimassa, ääneksi käy numero tai nimi, kello näyttää vain äänestysajan ja sen jälkeen odotetaan striimin viive luvut piilossa, tasatilanne arvotaan näkyvästi. Välilyönti sulkee kellon, toinen painallus näyttää tuloksen. Testi: `node tyokalut/yhteiset/aanestys_testi.cjs`
- `vaihtoehdot.js` + `css/vaihtoehdot.css` – vastausvaihtoehdot A–D (`JomaVaihto`), oletus kaikissa peleissä: allekkain oikeassa paneelissa heti kysymyksen alla, kaikki tulevat yhtä aikaa ja tekstit paljastuvat hitaasti (8 s) vasemmalta oikealle. Käytössä Biisivisassa, Wiki-visassa, Hinta oikeassa ja Humalazoomissa
- `juomat.js`, `juomat-tagit.js`, `juomat-sanasto.js`, `juomat-tunnistus.js` – Baari-70-juomat ja `!juoma`-tekstin tunnistus (`JuomaData`, `JuomaTags`)
- `juomat-paikat.js` – baaripöydän paikkajako (`BiisiSeats`), `juomat-chat.js` – `!juoma`-valinnat (`JuomaChat`)
- `baaripoyta.js` – Ristinollan, Megaruksin, Labyrintin, Zoomikuvan ja Hinta oikein -pelin sovitin yhteiseen pöytään (`JomaBaari`)
- `poyta/` – yhteinen modulaarinen baaripöytä kaikissa peleissä (`JomaPoyta`): `poyta.js`, `poyta.css`, kuvat `osat/` (sali, tiskin päädyt ja keskiosa, lasinalunen). Esimerkki: `poyta/index.html`. Biisivisan ja Wiki-visan kehys: `js/visa/baari.js`
- `ylapalkki.js` – Biisivisan ja Wiki-visan yläpalkki: pelinvalinta ja äänenvoimakkuus

**Biisivisa ja Wiki-visa** (`js/visa/yhteiset.js`, `css/visa-1…3.css`): visojen yhteiset funktiot (teemat, tilastot ja ennätykset, chat-yhteys, ajastin, baaripöydän jako, `!juotu`-kuittaus, `!juoma`-komento, juomamaininnat, taustakierto …) ja yhteinen ulkoasu. Pelin omat osat:
- `js/biisivisa/`: `1-alku.js` (asetukset, chat, YouTube, ajastin), `2-kierros.js` (genreäänestys, kysymys, äänestys, pisteet, paljastus), `3-baari.js` (juomapöytä ja `!juotu`), `4-tilastot-ja-visut.js` (taustakierto, `!juoma`-maininnat, BPM-visualisointi), `5-nirmo.js` (Nirmo AI -juontaja, äänet, käynnistys), `8-elokuvat.js` (Elokuvat ja Sarjat: jono, harhautukset, kysymystekstit), `9-erikoiset.js` (erikoiskierrokset), `10-huikat.js` (kerätyt huikat, juomatauot, putket, ottelu); tyylit `css/biisivisa.css`
- `js/wikivisa/`: `kysymykset-1…5.js` (kysymysgeneraattori `WQ`), `1-alku.js`, `2-kierros.js`, `3-wikipedia.js`, `4-erikoiskierrokset.js`, `4b-tauot.js` (huikat, tauot, ottelu), `4c-sabotaasit.js`, `4d-lisakierrokset.js`, `5-baari.js`, `6-tilastot-ja-visut.js`, `7-nirmo.js`; tyylit `css/wikivisa.css`; testi `node tyokalut/wikivisa/sisalto_testi.cjs`

**Muut pelit:** `js/ristinolla/` (ks. Ristinolla), `js/megaruksi/1-tila-ja-aula.js`, `2-siirrot-ja-kyvyt.js`, `3-juomat-ja-loppu.js`, `4-ruudut.js`, `5-chat-ja-teemat.js`, `js/labyrintti/` (ks. Labyrintti) ja tyylit `css/<peli>.css`. Alkuvalikko: `js/valikko/` (`0-tausta.js` valotehosteet yhdellä kankaalla, 20 ruutua/s, `1-areena.js` kortit ja näppäimet, `2-studio.js` Studio ja chat, `4-aanestys.js` pelin äänestys, `3-halli.js` Hall of Fame), tyylit `css/valikko.css` ja `css/valikko-efektit.css`.

**Data** (`data/`)
- `data/artistialiakset.js` – saman tekijän eri nimet (`ARTISTI_ALIAS`): eivät koskaan harhautuksia toisilleen
- `data/biisit/biisit-1…13.js` – Biisivisan biisit harhautuksineen (1–4: alkuperäiset 1 922; 5–13: Trance, 303 sekä Hardstyle/Hardcore vuosittain 2000–2026) (`globalThis.BIISIT`, järjestys säilyy osien välillä)
- `data/wiki/wiki-1…10.js` – Wiki-visan Wikidata-faktapankit (`globalThis.WIKI`), `data/maailmankartta.js` – karttakierroksen maailmankartta
- `data/nirmo-repliikit.js` – Nirmo-juontajan repliikit (sama molemmissa visoissa)

**Testit:** `node tyokalut/lataustesti.cjs` avaa kaikki pelit ja kertoo JS-virheet, puuttuvat tiedostot ja yli 50 kt:n koodimoduulit (ei tarvitse palvelinta). Muut selaintestit (`tyokalut/yhteiset/*.cjs`, `tyokalut/wikivisa/*_test.cjs`, `smoke2.cjs`) odottavat palvelinta `python3 -m http.server 8650` repojuuressa. `tyokalut/lataa.cjs` lataa sivun skriptit Nodeen (käyttävät `test_q.cjs` ja `harhautus_testi.cjs`).

## Kansiot

- `index.html`, `biisivisa.html`, `wikivisa.html`, `ristinolla.html`, `megaruksi.html`, `labyrintti.html`, `zoomikuva.html` – pelisivut (vain HTML-rakenne)

- `index.html`, `biisivisa.html`, `wikivisa.html`, `ristinolla.html`, `megaruksi.html`, `labyrintti.html`, `hinta.html` – pelisivut (vain HTML-rakenne)
- `js/`, `css/`, `data/` – pelien moduulit, tyylit ja data (ks. Tiedostorakenne)
- `omaquu/` – Omaquun hahmokuvat, liike ja esikatselu
- `baari/` – baaripöydän juomat ja näkymät
- `kuvat/` – genrekuvat ja esineet
- `nirmo/` – Nirmo-hahmon kuvat ja ääninäytteet sekä `puhe/`: paikallinen puhepalvelu (`nirmo_puhe.py`, portti 8643) ja asennus (`Asenna-aani.bat`)
- `tyokalut/` – biisien valinta (Deezer + YouTube), harhautukset, Wiki-visan Wikidata-haut ja faktapankin tiivistys sekä testit. Skriptien polut viittaavat rakennusympäristöön (`/tmp/bv`, `/tmp/wv`), joten ne ovat lähdettä ja dokumentaatiota. `tyokalut/arkisto/` – vanhat koonti- ja paikkausskriptit ajalta, jolloin pelit olivat yksittäisiä HTML-tiedostoja; niitä ei enää ajeta.

Biisit soitetaan YouTuben upotetulla soittimella; repossa ei ole musiikkitiedostoja.

## Megaruksi

`megaruksi.html` on Ristinollan toinen tila (tilavalinta ristinolla.html:ssä). 2 vs 2: `!pelaa1` Ristit, `!pelaa2` Nollat, kaksi pelaa ja muut jonoon. 20×20-lauta, viisi suoraan voittaa. Lauta arvotaan säännöillä joka matsiin (peilisymmetrinen; 1×2- ja L-palat, neljään jaetut ruudut `c4a`–`c4d`, kivet). Jokaisessa ruudussa on erikoisuus (voima, taika tai onni), joka tapahtuu heti vallattaessa; jos kohdetta ei ole, tiimi saa XP:tä. Vallatut ruudut antavat tiimin hahmolle XP:tä; tasolla 2 (3 XP) tiimi valitsee luokan (Ritari, Velho, Varas, Rakentaja), ja jokainen taso antaa lautaa muuttavan kyvyn (`kyky h7`). Esineet repussa (`pommi d5` jne.). Valintojen numerot vuorottelevat (1/2 ↔ 3/4, 1–4 ↔ 5–8), koska Twitch estää saman viestin kahdesti. Häviäjät, väärin veikanneet, baaritiski ja kirottu ruutu juottavat. Voittajat jatkavat, häviäjät jonon perälle. Juontaja: välilyönti etenee, L lopettaa illan. Testi: `megaruksi.html?testi` (window.MR.chat).

- **Vaikutus näkyy:** iso rivi laudan alla (`vaikutus()`), kehys osumaruuduissa ja katkoviiva ruudusta kohteeseen. Kuvakkeet `KUVAKE` (`4-ruudut.js`).
- **Uudet ruudut:** Magneetti (vetää kaukaisemman oman merkin viereen), Pyörre (viereiset merkit kiertävät myötäpäivään), Siemen (nuolen ruutu kasvaa omaksi 3 vuorossa, ellei vastustaja valtaa sitä) ja Aikapommi (3 vuoron päästä viereiset vastustajat pois).
- **Chatin tapahtumat:** katsojat äänestävät laudan alla kolmesta tapahtumasta, eikä peli pysähdy. Ensimmäinen äänestys 3. vuoron jälkeen, sitten joka 8. vuoro (`TAPAHTUMAT`). Vaikutus tapahtuu äänestyksen ja viivevaran jälkeen vuorojen välissä.
- **`!tsemppaa 1/2`:** kerran 4 vuorossa. Täysi mittari antaa tiimille chatin merkin, joka jatkaa kahden suoran kolmeksi. XP:ssä jäljessä olevan tiimin tsemppi lasketaan tuplana.
- **Matsin teema:** ensimmäinen matsi on Klassikko, sitten kahdeksan teemaa vuorotellen (`TEEMAT`). Lause näkyy veikkauksessa ja matsin alussa.
- **Aloittaja** vaihtuu joka matsissa. Toisena aloittava saa chatin merkin valmiiksi ja 2 XP:tä.
- **Testit:** `node tyokalut/megaruksi/sisalto_testi.cjs` ja tasapainosimulaatio `node tyokalut/megaruksi/simu.cjs 600 [teema]` (botit pelaavat oikealla koodilla ilman selainta).

## Lataukset: peli ei pysähdy

Yhteinen lataaja `js/yhteiset/lataaja.js` (JomaLataa) hoitaa pelien kuvat:

- Enintään kaksi latausta kerralla, tärkein ensin. Seuraavat kierrokset ladataan ja puretaan valmiiksi edellisten aikana, kuvapeleissä jo aulasta alkaen.
- Jos vuorossa oleva kuva on kesken, tilalle vaihtuu jokin jo ladattu. Jos mikään ei ole valmiina, Zoomikuva ja Humalazoom käyttävät pelin omia juomakuvia (`data/varakuvat.js`).
- Jos palvelin rajoittaa (429), siihen pidetään 5–40 s tauko. Tauko on yhteinen kaikille samassa selaimessa auki oleville peleille.
- Wikimedia antaa pienoiskuvia vain leveyksillä 250, 330, 500, 960, 1280, 1920 ja 3840. Muut leveydet palauttavat virheen, joten osoitteet tehdään aina `JomaLataa.wiki(tiedosto, leveys)` -funktiolla.
- Biisivisa: jos YouTube ei soita 20 sekuntiin, peli vaihtaa biisin itse.
- Biisivisa: YouTuben mainos näytetään ja sen voi ohittaa YouTuben omalla napilla. Lähtölaskenta ja kuunteluaika odottavat mainoksen loppuun, eikä biisi vaihdu sen takia (`Mainos`, `js/biisivisa/1-alku.js`). Testi: `node tyokalut/yhteiset/mainos_testi.cjs`.
- Testi: `node tyokalut/yhteiset/lataus_testi.cjs <zoomikuva|nirmopelit|hinta> <ok|hidas|raja|esto|poikki> [pelejä yhtä aikaa]`.

## Nirmopelit: Humalazoom

`nirmopelit.html`: kuva loitontuu yksityiskohdasta ja heiluu, sumenee ja tuplaantuu kuin humalassa. Taso (Hiprakka, Humala, Kännissä) valitaan aulassa.

- Vastaus: nimi chattiin tai vaihtoehto (`a`, `!a`, `a?`, `vastaus a`, `1`–`4`), kun vaihtoehdot tulevat 40 %:n kohdalla. Vain ensimmäinen vastaus lasketaan.
- Pisteet: oikea 12 000 + nopeus enintään 8 000. Nimi ennen vaihtoehtoja +25 %, kirjain puolet, viimeinen kuva tuplana.
- Väärä nimi lukitaan, kun se on jokin vaihtoehdoista, saman aiheen kohde tai muu kuvapankin nimi. Tavallinen jutustelu (`PUHE`-lista) ohitetaan. Vastanneet-listalla näkyy kesken kuvan jokainen nimeltä näyttävä viesti, myös tuntematon, jotta lista ei paljasta oikeaa (`nayta`).
- `!valitus`-kaksintaistelu odottaa kuvan loppuun: peli asettaa `JomaDuel.esta`-funktion, ja `JomaDuel.auki()` pysäyttää automaattisen etenemisen.
- Huikat: väärästä vastauksesta kertyy huikka. Ne juodaan yhdessä joka viidennen kuvan jälkeen ja lopussa, enintään 3 tauolla (`kerryta`, `isBreak`).
- Chat vastaan juontaja (`otteluKierros`): chatin vastaus on yleisin valinta. Häviäjä saa viimeiselle tauolle yhden huikan lisää, samaan 3 huikan kattoon.
- Erikoiskuvat (`1-erikoiset.js`), 3 kymmenestä, ei ensimmäinen eikä viimeinen: Kaksoiskuva, Silmät kiinni, Väärin päin, Baarin peili, Tuopin pohja. Liput eivät koskaan ole väärin päin tai peilattuina. Kaksoiskuvassa pelkkä toinen kohde ei ole vastaus, molempien nimeäminen kelpaa. Testi: `?testi&erikois=peili` (0 = ei yhtään).
- `!huikka` (`1-huikkamittari.js`): kerran katsojaa ja kuvaa kohden. Mittari täyttyy, kun noin kolmannes katsojista osallistuu, ja kuva humaltuu 5 sekunniksi, enintään kahdesti kuvaa kohden. Viiveen takia myöhästyneet huikat siirtyvät seuraavaan kuvaan.
- Kuvapankki: `tyokalut/humalazoom/kohteet.txt` → `python3 tyokalut/humalazoom/kohteet.py` → `data/humalazoom/kohteet.js`. Ei alastomuutta (striimialustat).
- Silmällä tarkistettavat tarkennuskohdat: `tyokalut/humalazoom/tarkista.txt`.
- Testit: `smoke.cjs`, `korjaus_testi.cjs` ja `sisalto_testi.cjs` kansiossa `tyokalut/humalazoom/`.
