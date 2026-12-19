/* Genrejen tietoruudut ja esikuuntelun tunnusbiisit (Ilari 2026-12-19). Teksti: Ilarin 303-kuvaus, kohdat 1–6. */
globalThis.GENRETIETO = {
  '303': {
    otsikko: 'Mikä on 303?',
    kicker: 'Roland TB-303 · acid-soundi',
    lyhyt: 'Rolandin pieni bassokone, jonka vinkuva, pulputtava ja kiemurteleva ääni on acid-musiikin tunnus.',
    ingressi: [
      '303-soundi on analoginen, monofoninen, erittäin elävä ja jatkuvasti muotoaan muuttava syntetisaattoriääni. Sen tunnusomaisia piirteitä ovat kumimainen joustavuus, nestemäinen soljuvuus, resonanssin muodostama metallinen vinkuna, rytminen pulputus ja särön tuottama aggressiivinen murina.',
      'Ääni voi liikkua pehmeästä, syvästä ja hypnoottisesta bassosta erittäin kirkkaaseen, läpitunkevaan, kirkuvaan ja lähes hallitsemattomaan acid-soundiin.'
    ],
    ryhmat: [
      { h: '1. Äänen perusrakenne (Oscillator)', lista: [
        ['Sawtooth – saha-aalto', 'Kirkas, suriseva, terävä, harmonisesti rikas ja aggressiivinen ääni.'],
        ['Square – kanttiaalto', 'Ontto, nasaalinen, kumimainen, hieman puhallinmainen ja pulputtava ääni.'],
        ['Monofonisuus', 'Yksi nuotti soi kerrallaan, mikä mahdollistaa erittäin sulavat nuottien väliset liu\u2019utukset.']] },
      { h: '2. Liikkuva filtteri (Filter Modulation)', p: [
        'Liikkuva resonanssifiltteri on 303-soundin keskeisin ominaisuus. Se saa äänen tuntumaan elävältä, hengittävältä ja orgaanisesti muuttuvalta.',
        'Filtterin avautuessa ääni kirkastuu, terävöityy ja muuttuu aggressiivisemmaksi. Sulkeutuessaan ääni painuu takaisin syväksi, tummaksi ja pehmeäksi bassoksi.'],
        taulu: { otsikot: ['Filtteri', 'Äänen luonne'], rivit: [
          ['Low-pass (LPF)', 'Klassinen 303-filtteri. Poistaa korkeita taajuuksia ja tuottaa tunnusomaisen acid-liikkeen.'],
          ['Diode Ladder LPF', 'Alkuperäisen TB-303:n nelinapainen dioditikasfiltteri. Orgaaninen, epäsymmetrinen ja omaleimaisesti resonoiva.'],
          ['12 dB/oct LPF', 'Loivempi, avoimempi ja ilmavampi vaihtoehto.'],
          ['18 dB/oct LPF', 'Usein 303-tyylisissä emulaatioissa käytetty, pureva ja liikkuva suodatus.'],
          ['24 dB/oct LPF', 'Jyrkkä, voimakkaasti värittyvä ja tumma suodatus.'],
          ['Band-pass (BPF)', 'Kapea, nasaalinen, puhuva, lasersädemäinen ääni.'],
          ['High-pass (HPF)', 'Ohut, kirkuva, metallinen ja jännitystä kasvattava ääni.'],
          ['Notch', 'Ontto, vaiheistuneelta kuulostava ja psykedeelisesti liikkuva ääni.']] },
        huom: 'Alkuperäinen TB-303 käyttää resonanssillista alipäästösuodatinta. Muut filtterityypit sopivat moderniin acid-äänisuunnitteluun.' },
      { h: '3. Resonanssi (Resonance)', p: ['Resonanssi korostaa filtterin rajataajuuden ympärillä olevia taajuuksia.'], lista: [
        ['Matala', 'Pehmeä, lämmin ja pyöreä basso.'],
        ['Keskitaso', 'Kumimainen, märkä ja pulputtava acid.'],
        ['Korkea', 'Nasaalinen, pureva, viheltävä ja sähköinen ääni.'],
        ['Erittäin korkea', 'Kirkuva, laserin kaltainen, metallinen ja läpitunkeva ääni.']],
        huom: 'Korkealla resonanssilla liikkuva filtteri muodostaa vaikutelman äänen sisällä liikkuvasta toisesta, korkeammasta äänestä.' },
      { h: '4. Drive, Overdrive & Distortion', p: ['Drive on erityisen tärkeä osa aggressiivista acid-soundia. Se lisää harmonisia taajuuksia, tiivistää ääntä, pyöristää tai leikkaa äänihuippuja ja korostaa filtterin liikettä.'], lista: [
        ['Soft saturation', 'Lämmin, paksu ja analoginen.'],
        ['Overdrive', 'Karhea, muriseva, sähköinen ja pureva.'],
        ['Distortion', 'Raaka, aggressiivinen, metallinen ja repivä.'],
        ['Fuzz', 'Likainen, rikkonainen, räjähtävä ja voimakkaasti suriseva.'],
        ['Hard clipping', 'Terävä, brutaali ja mekaaninen.']],
        huom: 'Drive voi olla ennen filtteriä, filtterin sisäisessä mallinnuksessa tai filtterin jälkeen. Erityisesti filtterin jälkeinen särö saa resonanssipiikit muuttumaan kirkuvaksi, rätiseväksi ja harmonisesti rikkaaksi acid-soundiksi. Alkuperäisessä TB-303:ssa ei ole erillistä Drive-säädintä, mutta ulkoinen särö on olennainen osa monia tunnettuja acid-soundeja.' },
      { h: '5. Liike ja artikulaatio', taulu: { otsikot: ['Parametri', 'Vaikutus'], rivit: [
        ['Cutoff', 'Äänen kirkkaus ja tummuus.'],
        ['Resonance', 'Vinkunan, purevuuden ja nestemäisyyden voimakkuus.'],
        ['Envelope Modulation', 'Kuinka voimakkaasti jokainen nuotti avaa filtteriä.'],
        ['Decay', 'Kuinka nopeasti filtterin avautuminen vaimenee.'],
        ['Accent', 'Yksittäisten nuottien voimakkaampi, kirkkaampi ja purevampi isku.'],
        ['Slide / Glide', 'Portaattomasti nuotista toiseen liukuva sävelkorkeus.'],
        ['Drive', 'Harmoninen aggressiivisuus, karheus ja särö.'],
        ['LFO', 'Automaattinen, syklinen filtterin tai muun parametrin liike modernissa toteutuksessa.']] } },
      { h: '6. Millainen 303-soundi voi olla?', sanat: [
        ['Liquid', 'Nestemäinen, valuva, soljuva.'], ['Squelchy', 'Märkä, litisevä, puristuva.'], ['Rubbery', 'Kumimainen, joustava, pomppiva.'],
        ['Bubbly', 'Kupliva ja pulputtava.'], ['Growling', 'Muriseva ja uhkaava.'], ['Screaming', 'Kirkuva ja läpitunkeva.'],
        ['Hypnotic', 'Toistuva, transsimainen ja vangitseva.'], ['Metallic', 'Metallinen, kylmä ja resonoiva.'], ['Psychedelic', 'Aaltoileva, avaruudellinen ja arvaamaton.'],
        ['Mechanical', 'Konemainen, tarkka ja rytminen.'], ['Organic', 'Hengittävä ja jatkuvasti elävä.'], ['Dirty', 'Likainen, säröytynyt ja rosoinen.'],
        ['Alien', 'Epäinhimillinen, puhuva ja ulkoavaruudellinen.']] }
    ]
  }
};
// Esikuuntelun tunnusbiisit: [esittäjä, nimi]. Puuttuva = genren suosituin biisi.
globalThis.GENRE_TUNNUS = {
  '303': ['Phuture', 'Acid Tracks'], 'Trance': ['Tiësto', 'Adagio For Strings'], 'Hardstyle': ['Headhunterz', 'Dragonborn'], 'Hardcore': ['Angerfist', 'Riotstarter']
};
