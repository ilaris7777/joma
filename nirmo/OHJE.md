# Nirmon käyttöönotto

## Pelaa ilman lisäasennuksia

Avaa Joman tavallinen versio tai `Kaynnista.bat`. Valitse testitila, **Nirmo → Mukana** ja **Kokeile**. Sivulla näkyy kultanaamio ja suomenkielinen tekstitys. Paikallinen selainääni riippuu laitteestasi. Pelissä on 16 erilaista baarivitsiä myös ilman mallipalvelua.

## Uudet tekoälykuittaukset

Käytä Node.js 22:ta tai uudempaa. Avaa PowerShell projektin juuressa. Aseta käyttämäsi palvelun tarkka Chat Completions -osoite ja mallin nimi. Alla olevat arvot ovat esimerkkejä omaa paikallispalvelinta varten.

```powershell
$env:NIRMO_CHAT_URL = 'http://127.0.0.1:1234/v1/chat/completions'
$env:NIRMO_MODEL = 'oma-malli'
node nirmo/palvelin.cjs
```

Avaa [paikallinen peli](http://127.0.0.1:8643/biisivisa.html). Mallipalvelimen on oltava käynnissä erikseen. Palvelin lähettää JSON-pyynnön kentillä `model` ja `messages` ja lukee vastauksen kentästä `choices[0].message.content`. Jos käytät ulkoista palvelua, käytä HTTPS:ää ja anna mahdollinen `NIRMO_KEY` vain paikallisen palvelinprosessin ympäristöön. Älä lisää avainta selaimeen, lähdekoodiin, ZIP-tiedostoon tai GitHubiin.

Kielimalli saa baarivitsiin valmiin lukumäärän, aiheen ja enintään kuusi aiempaa vitsin loppuosaa. Nimimerkki lisätään selaimessa. Jos malli antaa samanlaisen vastauksen, sille valitaan toinen aihe. Yrityksillä on yhteinen 4,2 sekunnin aikaraja. Paikallinen vararepliikki toimii myös yhteysvirheessä. Muisti on pelikohtainen eikä sitä kirjoiteta tilastoihin.

## Nirmolle osoitetut chat-kysymykset

Nimikysymys toimii aina paikallisesti. Muuhun vapaaseen keskusteluun aseta ennen palvelimen käynnistystä `$env:NIRMO_CHAT = '1'` ja avaa pelin asetuksista **Lähetä Nirmolle osoitetut kysymykset kielimallille**. Tällöin kysymyksen teksti välittyy valitsemaasi palveluun. Kerro asiasta katsojille. Mallipalvelu voi veloittaa pyynnöistä. Pidä valinta pois päältä, jos et halua välittää tekstiä. Ääni ja vastaukset esitetään pelissä. Peli ei kirjoita Twitchiin.

Mallin tekstiä rajataan pituuden ja sisällön perusteella. Sanasuodatin ei tunnista kaikkia sopimattomia ilmauksia. Testaa valittu malli ja äänet omassa testipelissä ennen julkista lähetystä. Ruksi hahmon yläkulmassa mykistää sen. Mykistyksen voi poistaa asetuksista.

## Matala suomalainen miesääni

Valinnainen Piper käyttää synteettistä [Harri medium -ääntä](https://huggingface.co/rhasspy/piper-voices/blob/main/fi/fi_FI/harri/medium/MODEL_CARD). Avaa samassa PowerShellissä Python-ympäristö ja lataa malli ennen palvelimen käynnistämistä. Käytä Python 3.12:ta. Pysäytä aiempi palvelin ensin Ctrl+C:llä.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r nirmo/requirements.txt
.\.venv\Scripts\python.exe nirmo/puhu.py --lataa
$env:NIRMO_PIPER = (Resolve-Path .\.venv\Scripts\python.exe).Path
node nirmo/palvelin.cjs
```

Malli ladataan `nirmo/mallit/`-kansioon. Tiedostojen tarkistussummat tarkistetaan latauksessa. Palvelin pitää yhden puhesyntetisaattorin käynnissä ja käyttää sitä koko repliikkiin. Jos ääntä ei saada, peli kokeilee laitteen paikallista suomiääntä. Tekstitys jää näkyviin myös ilman ääntä.

## Tarkistus

Aja projektin juuressa `node --test nirmo/testi.cjs`. Testit toimivat ilman mallia, kirjautumista ja Twitch-yhteyttä. Voit tarkistaa palvelimen valinnat avaamalla [tilatiedot](http://127.0.0.1:8643/nirmo/status). Valinnat kertovat, mitä on määritetty. Ne eivät varmista yhteyttä ulkoiseen palveluun.
