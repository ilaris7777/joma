# Joma · Nirmon jatko-ohje Claudelle

Työskentele repossa `ilaris7777/joma`. Jos muutosehdotusta ei ole vielä yhdistetty, avaa haara `codex/nirmo-baariputki` tai ota sen muutokset omaan työhaaraasi. Tarkista työpuun tila ennen muokkausta. Lue `README.md`, `nirmo/OHJE.md` ja `nirmo/testi.cjs`. Käytä pelin nykyistä Nirmoa. Säilytä myös muiden tekemät muutokset.

## Toteutus

- Pelattava tiedosto on `biisivisa.html`. Sen pelilogiikka on lohkon sisällä. Anna Nirmolle tarvittavat tiedot `createNirmoHost`-rajapinnan ja nykyisten kutsujen kautta. Vanhat `tyokalut/`-mallit eivät sisällä kaikkia nykyisen pelin toimintoja. Tarkista erot ennen sivun mahdollista uudelleenluontia.
- Pelivalinnan lyhyt nimi on **Nirmo**, Twitch-tunnus on **nirmo** ja hahmon oma nimi on täsmälleen **nirmoAIsketsipukki**. Kysymykseen ”Kuka olet?” vastataan ”Mie oon nirmoAIsketsipukki, Biisivisan tekoälyjuontaja.” Säilytä nimi tässä kirjoitusasussa. Ääntä varten AI voidaan tavata. Hahmo on kuvitteellinen tekoälyjuontaja.
- Käytä nykyisen Twitch-yhteyden `onChat`-käsittelijää ja pelin hyväksymiä ääniä. Säilytä `!juoma`, `!drink`, `!juotu`, `!vastaa`, tavalliset vastaukset ja pelin pisteytys. Älä avaa toista Twitch-yhteyttä tai kirjoita viestejä kanavalle.
- `revealTally` kutsuu `Nirmo.reveal` vasta julkistuksen kohdalla. Anna sille kaikki `seatPeople()`-paikat joka kierroksella, myös tyhjä lista, kun kukaan ei joutunut pöytään. Älä laske isännän vastaamatta jäänyttä paikkaa vääräksi arvaukseksi. `nirmo/putki.js` ylläpitää yhden pelin muistia tunnisteittain. Oikea vastaus tai välistä jätetty ratkaistu kysymys katkaisee putken. Pelin tai kanavan vaihto tyhjentää muistin.
- `toTable` ja `Bar.current()` ohjaavat kuittausta. Valitse näkyvistä sallituista nimistä pisin putki ja tasatilanteessa pisimpään vuoroaan odottanut. Säilytä sivukohtainen esto sekä keskeytys pöydän tai vaiheen vaihtuessa. Anna jonossa olevalle peliselostukselle etusija. Älä puhu musiikintunnistuksen aikana.
- Malli saa putken pituuden, aiheen ja aiemmat nimettömät loppukaneetit. Peli lisää tarkistetun nimen ja lukumäärän. Tarkista toisto myös välimerkkejä ja isoja kirjaimia vaihdettaessa. Pyydä tarvittaessa toinen versio ja käytä vaihtuvaa paikallista varavitsiä, jos malli ei vastaa ajoissa. Vitsi koskee arvausta ja tilannetta. Ei solvaamista, painostusta, henkilökohtaisia väitteitä eikä juomiskehotuksia.
- Palvelin on `nirmo/palvelin.cjs`. Avaimet pysyvät prosessin ympäristössä. Chat-kysymysten lähetys vaatii erillisen palvelinvalinnan ja juontajan luvan. Älä lähetä raakaa chat-virtaa, käyttäjätunnisteita tai piilotettuja vastauksia mallille. Pidä puhe ja tekstitys keskeytettävinä. Yläoikea on baarissa varattu videolle.

## Tarkista ennen luovutusta

Aja `node --test nirmo/testi.cjs`. Testaa testitilassa saman tunnisteen väärä, väärä, väärä, oikea ja väärä vastaus. Odotetut luvut ovat 1, 2, 3, 0 ja 1. Tarkista pöydän vaihto, sama nimimerkki eri tunnisteilla, nimikielto, tyhjä kierros, keskeytynyt mallipyyntö, kanavan vaihto sekä mykistys. Kokeile myös valintaa ja esittelyä puhelimella. Kerro, mitkä testit ajoit oikealla mallilla, puheäänellä ja Twitchillä ja missä käytit simulaatiota.
