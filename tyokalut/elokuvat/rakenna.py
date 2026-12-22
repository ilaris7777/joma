# Elokuvat ja Sarjat -genren data: valitut.json (keruu) + luokat.py (lajityypit) -> data/biisit/elokuvat.js
# Aja repojuuresta: python3 tyokalut/elokuvat/rakenna.py
import json, os, re
from luokat import L, T
D = os.path.dirname(os.path.abspath(__file__)); d = json.load(open(D + '/valitut.json'))
NIMI = {'Four Weddings and a Funeral': 'Neljät häät ja yhdet hautajaiset', 'Legally Blonde': 'Blondin kosto', 'The Princess Diaries': 'Prinsessapäiväkirjat',
  'Woman in Red': 'Nainen punaisissa', '10 Things I Hate About You': '10 asiaa, joita inhoan sinussa', 'Passion of the Christ': 'The Passion of the Christ', "70's Show": "70's Show"}
VUOSI = {'Monty Pythonin lentävä sirkus': 1969, 'Benny Hill Show': 1969}
# teossarjat: saman sarjan osat eivät ole vastakkain (paitsi b = Bond ja ff = Fast & Furious, joilla on omat tunnuskappaleensa)
FR = [('ff', r'^(Hurjapäät|2 Fast|Fast & Fur)'), ('hp', r'^(Harry Potter|Ihmeotukset)'), ('lotr', r'^(Taru sorm|Hobitti)'), ('sw', r'^(Star Wars|Tähtien sota|Imperiumin|Jedin|Rogue One|The Mandalorian|Andor)'),
  ('pir', r'^Pirates'), ('bat', r'^(Batman|The Batman|Yön ritari)'), ('spi', r'Spider-Man'), ('av', r'^(Avengers|Iron Man|Captain Am|Thor|Guardians|Black Panther)'), ('dead', r'^(Deadpool|Logan|X-Men)'),
  ('kum', r'^Kummisetä'), ('ter', r'^Terminator'), ('ind', r'^(Indiana|Kadonneen aart)'), ('jur', r'Jurassic'), ('rok', r'^(Rocky|Creed)'), ('ram', r'^Rambo'), ('twi', r'^Twilight'), ('nal', r'^Nälkäpeli'),
  ('mi', r'^Mission: Imp'), ('fif', r'^Fifty Shades'), ('shr', r'^Shrek'), ('toy', r'^Toy Story'), ('fro', r'^Frozen'), ('ilk', r'^(Itse ilk|Kätyrit)'), ('ali', r'^Alien'), ('die', r'^Die Hard'), ('bad', r'^Bad Boys'), ('bhk', r'^Beverly Hills kyt'),
  ('kar', r'^Karate Kid|^Cobra'), ('tra', r'^Transformers'), ('top', r'^Top Gun'), ('btf', r'^Paluu tulev'), ('mum', r'^Muumio'), ('med', r'^Medusan'), ('aus', r'^Austin'), ('nar', r'^Narnian'), ('mad', r'^Mad Max'), ('br', r'^Blade Runner'), ('dyy', r'^Dyyni'),
  ('sui', r'Suicide Squad'), ('twis', r'^Twister'), ('str', r'^Star Trek'), ('sta', r'^(Stargate|Tähtiportti)'), ('csi', r'^C\.S\.I'), ('got', r'^(Game of Thr|House of the Dr)'), ('bb', r'^(Breaking Bad|Better Call)'), ('oek', r'^Olipa kerran'), ('fam', r'^(Family Guy|American Dad)')]
# sama musiikki soi molemmissa: ei koskaan vastakkain
SAMA = [('Arrival', 'Suljettu saari'), ('Reservoir Dogs', 'Guardians of the Galaxy'), ('Dazed and Confused', 'Armageddon'), ('50 First Dates', 'Face/Off'), ('Donnie Darko', 'The Lost Boys'), ('Borat', 'Leningrad Cowboys Go America'), ('Matrix', 'Blade'), ('48 tuntia', 'The Expendables'),
  ('Scream', 'Hellboy'), ('Platoon – nuoret sotilaat', 'Elefanttimies'), ('Risky Business', 'Alvin ja pikkuoravat'), ('Pretty Woman', 'Dumb'), ('Unelmien sielunmessu', 'Taru sormusten herrasta: Kaksi tornia'), ('Shaft', 'Jackie Brown'), ('Super Fly', 'Jackie Brown')]
FI = {'Uuno Turhapuro', 'Hevi reissu', 'Mies vailla menneisyyttä', 'Tuntematon sotilas', 'Leningrad Cowboys Go America', 'Metsolat', 'Reinikainen', 'Tankki täyteen', 'Kotikatu', 'Hovimäki', 'Kummeli', 'Salatut elämät'}
# teoksen nimi lauletaan musiikissa: enintään yksi tällainen peliä kohden
LAULU = set('''Ghostbusters|007 ja kuoleman katse|Erittäin salainen|No Time to Die|Wild Wild West|Fame|Flash Gordon|Emmanuelle|Space Jam|Wayne's World|Footloose|Päättymätön tarina|Shaft|Super Fly|Men in Black|Skyfall|007 ja kultainen silmä|Elä ja anna toisten kuolla|Timantit ovat ikuisia|Kuuraketti|Kun maailma ei riitä|007 ja lupa tappaa|007 vaaran vyöhykkeellä|Kuolema saa odottaa|007 ja kultainen ase|Huominen ei koskaan kuole|Never Say Never Again|Hurjapäät: Tokyo Drift|Stand by Me|Blue Velvet|Bohemian Rhapsody|Pretty Woman|La Bamba|Purple Rain|Xanadu|Weird Science|Demolition Man|St. Elmo's Fire|Against All Odds|Yhdeksästä viiteen|Speed – kuoleman kyydissä|Arthur|Mortal Kombat|Naapurini Totoro|Kaunotar ja hirviö|School of Rock|Itse ilkimys|Addams Family|Straight Outta Compton|Burlesque|Vanilla Sky|Oopperan kummitus|Gran Torino|Tappava ase|Uuno Turhapuro|Liisa Ihmemaassa|Hair|Jesus Christ Superstar|Big Trouble in Little China|They Call Me Trinity|Jali ja suklaatehdas|
Teletapit|Family Guy|Paavo Pesusieni|Pokémon|Turtles|Ankronikka|Nanny|Inspector Gadget|Muumilaakson tarinoita|Maija Mehiläinen|Puuha-Pete|Ryhmä Hau|Pipsa Possu|Power Rangers|The Muppet Show|Darkwing Duck|Chip 'n Dale: Pelastuspartio|Kummikarhut|My Little Pony|Adventure Time|Bel-Airin prinssi|Maailman ympäri 80 päivässä|American Dad!|Late Lammas|Metsolat|South Park|Simpsonit|Hannah Montana'''.replace('\n', '').split('|'))
TUTUT = {l.split('|')[0] + l.split('|')[1] for l in open(D + '/tutut.txt', encoding='utf8').read().split('\n') if l}
out = []
for k, avain, M in (('e', 'elokuvat', L), ('s', 'sarjat', T)):
    cls = {}
    for c, v in M.items():
        for i in v.split(): cls.setdefault(int(i), set()).add(c)
    for i, x in enumerate(d[avain]):
        n = x['n']; r = {'g': 'Elokuvat ja Sarjat', 'k': k, 'n': NIMI.get(n, n), 'y': VUOSI.get(n, x['y']), 't': re.sub(r'^(Metsolat|Hovimäki|Kotikatu|Tankki täyteen|Reinikainen|Kummeli|Salatut elämät) (tunnusmusiikki|tunnari)$', 'Tunnusmusiikki', x['t']), 'a': x['a'], 'id': x['id'], 'c': ''.join(sorted(cls[i]))}
        fr = next((f for f, rx in FR if re.search(rx, n)), None)
        if fr: r['fr'] = fr
        if n in FI: r['kot'] = 1
        if n in LAULU: r['h'] = 1
        if k == 'e' and n + str(x['y']) not in TUTUT: r['p'] = 2
        out.append(r)
nimet = {x['n'] for x in out}
for n in LAULU:
    if n and NIMI.get(n, n) not in nimet: print('LAULU ei listalla:', n)
sama = [[NIMI.get(a, a), NIMI.get(b, b)] for a, b in SAMA if a in nimet and b in nimet]
j = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
os.makedirs('data/biisit', exist_ok=True)
with open('data/biisit/elokuvat.js', 'w', encoding='utf8') as f:
    f.write('// Elokuvat ja Sarjat (koottu: tyokalut/elokuvat/rakenna.py). k: e = elokuva, s = sarja; n = teos; t, a = musiikki ja esittäjä; c = lajityypit; fr = teossarja; h = teoksen nimi lauletaan; p 2 = harvinaisempi\n')
    f.write('(globalThis.BIISIT ||= []).push(...[\n' + ',\n'.join(map(j, out)) + '\n]);\n')
    f.write('globalThis.ELOKUVA_SAMA = ' + j(sama) + ';\n')
    f.write('// kotimaisten kysymysten lisäharhautukset (ei omaa musiikkia listalla)\nglobalThis.ELOKUVA_KOT = ' + j({'e': [['Häjyt', 1999], ['Pahat pojat', 2003], ['Levottomat', 2000], ['Rare Exports', 2010], ['Napapiirin sankarit', 2010], ['Mielensäpahoittaja', 2014], ['Tali-Ihantala 1944', 2007], ['Kummeli kultakuume', 1997], ['Vääpeli Körmy ja marsalkan sauva', 1990], ['Häräntappoase', 1989], ['Talvisota', 1989], ['Arvottomat', 1982]],
      's': [['Pulkkinen', 1999], ['Vintiöt', 1994], ['Tabu', 1986], ['Hynttyyt yhteen', 1991], ['Kyllä isä osaa', 1994], ['Blondi tuli taloon', 1994], ['Ruusun aika', 1990], ['Pasila', 2007], ['Siunattu hulluus', 1975], ['Rintamäkeläiset', 1972], ['Kotirappu', 1987], ['Puhtaat valkeat lakanat', 1993]]}) + ';\n')
print(len(out), os.path.getsize('data/biisit/elokuvat.js'), sum('h' in x for x in out), sum(x.get('p') == 2 for x in out))
from collections import Counter
print([n for n, c in Counter((x['n'], x['k']) for x in out).items() if c > 1], [n for n, c in Counter(x['id'] for x in out).items() if c > 1])
print([(x['n'], x['t']) for x in out if not x['a']])
