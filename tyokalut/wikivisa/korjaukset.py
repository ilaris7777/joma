# Käsin tehdyt korjaukset Wikidatasta haettuihin pankkeihin (2026-12-24). Avaimena Q-tunnus tai nimi; menevät aina haetun arvon edelle.
POIS = set(); NIMI = {}; ARVO = {}; MAA_ALA = {'Tanska': 43000}; KORKEIN = {}; KUNTA_ALA = {}
VUORI_MAAT = {'K2': ['Pakistan', 'Kiina'], 'Kazbek': ['Georgia', 'Venäjä'], 'Beluha': ['Venäjä', 'Kazakstan'], 'Monte San Giorgio': ['Sveitsi', 'Italia'], 'Hkakabo Razi': ['Myanmar', 'Kiina', 'Intia'], 'Piz Bernina': ['Sveitsi', 'Italia'], 'Siinainvuori': ['Egypti'], 'Weisshorn': ['Sveitsi'], 'Mount Erebus': [], 'Kanchenjunga': ['Intia', 'Nepal'], 'Monte Pissis': ['Argentiina', 'Chile'], 'Kinabalu': ['Malesia']}
SYVYYS = {'Kaspianmeri': 1025, 'Kuollutmeri': 298, 'Tanganjikajärvi': 1470, 'Titicaca': 281, 'Vanjärvi': 451, 'Genevenjärvi': 310, 'Bodenjärvi': 251, 'Balkašjärvi': 26, 'Comojärvi': 410, 'Qinghaijärvi': 32, 'Nasserjärvi': 0, 'Winnipegjärvi': 36, 'Pangongjärvi': 0, 'Athabascajärvi': 0, 'Qarunjärvi': 0, 'Managuajärvi': 0, 'Nicaraguajärvi': 0, 'Loch Ness': 230, 'Mjøsa': 453, 'Taupōjärvi': 186, 'Peipsijärvi': 15, 'Lac d’Annecy': 82, 'Tonle Sap': 0, 'Inarijärvi': 92, 'Volta': 75, 'Malebon allas': 0, 'Dongtingjärvi': 0, 'IJsselmeer': 0}
EI_SAARI = set()
OHJAAJA = {}; VUOSI = {}; EI_BANDI = set(); BANDI_VUOSI = {}; BANDI_MAA = {}; SEURA_VUOSI = {}; SEURA_KAUP = {}
TAPAHTUMAT_LISAA = []; TAPAHTUMA_VUOSI = {}; EI_TAPAHTUMA = r'^$'
YRITYS_VUOSI = {}; YRITYS_MAA = {}; EI_YRITYS = set(); KIRJAT_LISAA = []; KIRJA_VUOSI = {}; KIRJAILIJA = {}; EI_KIRJA = set(); MAALAUKSET_LISAA = []
EI_RAKENNUS = set(); RAK_KAUP = {}; RAK_KORK = {}; RAK_VUOSI = {}
VIRAT = {'Q29558': 'Suomen tasavallan presidentti', 'Q11696': 'Yhdysvaltain presidentti', 'Q14211': 'Yhdistyneen kuningaskunnan pääministeri', 'Q191954': 'Ranskan tasavallan presidentti', 'Q19546': 'paavi', 'Q218295': 'Venäjän presidentti', 'Q4970706': 'Saksan liittokansleri', 'Q687075': 'Ruotsin pääministeri', 'Q839078': 'Kanadan pääministeri'}
def johtajat(sparql, nimet, yr):
    rows = sparql('SELECT ?o ?p ?s ?e WHERE { VALUES ?o {wd:Q11696 wd:Q29558 wd:Q14211 wd:Q191954 wd:Q19546 wd:Q218295 wd:Q4970706 wd:Q687075 wd:Q738695 wd:Q839078 wd:Q1048744 wd:Q732513} ?p p:P39 ?st. ?st ps:P39 ?o; wikibase:rank ?k. FILTER(?k != wikibase:DeprecatedRank) OPTIONAL{?st pq:P580 ?s} OPTIONAL{?st pq:P582 ?e} }')
    N = nimet({r['p'] for r in rows} | {r['o'] for r in rows})
    print(sorted({(r['o'], N[r['o']][0]) for r in rows}))
    return sorted([[N[r['o']][0], N[r['p']][0], yr(r.get('s')), yr(r.get('e'))] for r in rows if N[r['p']][0]], key=lambda x: (x[0], x[2] or 0))
# tunnettuja nimiä, jotka jäävät haun rajojen (kieliversioiden määrä, luokka, monta maata) ulkopuolelle
IHM_LISAA = 'Q216904 Q137997 Q267644 Q276317 Q332256 Q462180 Q550677 Q653126 Q935577 Q1068841 Q1339500 Q1364561 Q1386535 Q1673308 Q1705347 Q2034544 Q2483380 Q2521389 Q2526624 Q2631010 Q2638245 Q2678115 Q3183562 Q3734633 Q3735273 Q4040512 Q4349538 Q4801574 Q5229200 Q5485816 Q5540624 Q5998567 Q6276148 Q22340531'.split()
SYNT = {'Q1048': [-100]}; KUVAUS_AMM = ['liikemies', 'poliitikko', 'hallitsija', 'fyysikko', 'matemaatikko', 'aktivisti', 'tutkimusmatkailija', 'keksijä', 'paavi', 'muusikko', 'kirjailija', 'filosofi', 'taidemaalari', 'sotilas']
KAUP_LISAA = 'Los Angeles|Yhdysvallat|3898747|Q65;Miami|Yhdysvallat|442241|Q8652;Philadelphia|Yhdysvallat|1603797|Q1345;Manchester|Iso-Britannia|552000|Q18125;Sevilla|Espanja|684234|Q8717;Valencia|Espanja|791413|Q8818;Kalkutta|Intia|4496694|Q1348;Bangkok|Thaimaa|8305218|Q1861;Frankfurt am Main|Saksa|764104|Q1794'
SELO_LISAA = 'Mies vailla menneisyyttä|2002|Aki Kaurismäki|Q944984;Le Havre|2011|Aki Kaurismäki|Q736498;Rare Exports|2010|Jalmari Helander|Q1256208;Tom of Finland|2017|Dome Karukoski|Q28047662'
ELO_LISAA = 'Dirty Dancing – kuuma tanssi|1987|Emile Ardolino|Q253978;Grease|1978|Randal Kleiser|Q267721'
SBAND_LISAA = 'Hurriganes|1971|Q2499735;Dingo|1982|Q2569194;CMX|1985|Q4349546;Don Huonot|1989|Q627203;Neljä Ruusua|1982|Q1336294;Zen Café|1992|Q189437;Sielun Veljet|1983|Q2284253;JVG|2009|Q881813'

# artikkelit, joiden otsikko ei ole sama kuin meidän nimemme
Q = {'gorilla': 'Q737838', 'tietokonehiiri': 'Q7987', 'Hubble-avaruusteleskooppi': 'Q2513', 'Pepsi': 'Q47719', 'Rosetta': 'Q48572', 'Juno-luotain': 'Q48546', 'Giotto-luotain': 'Q660356', 'Magellan-luotain': 'Q466932', 'Galileo-luotain': 'Q182008', 'Hayabusa2': 'Q2113134', 'Messenger': 'Q182539', 'Deep Impact': 'Q208231', 'Dawn': 'Q48558', 'Gaia': 'Q767805', 'Parker-luotain': 'Q899091', 'Crew Dragon Demo-2': 'Q47246047', 'Tesla': 'Q478214', 'Vauxhall': 'Q59187', 'Lincoln': 'Q216796', 'Catanin uudisasukkaat': 'Q17271', 'Risk': 'Q12541', 'Iivana Julma': 'Q7996', 'Nikolai I': 'Q130734', 'Fredrik X': 'Q1004037', 'Puyi': 'Q185152', 'Isabella I': 'Q45859', 'Marmarameri': 'Q35367', 'Tuntematon sotilas': 'Q1788243', 'Puhdistus': 'Q1401127', 'YouTube': 'Q866', 'TikTok': 'Q48938223', 'Harley-Davidson': 'Q192814', 'Subway': 'Q244457', 'Heineken': 'Q180855', 'Pompidou-keskus': 'Q178065', 'Huuto': 'Q471379', 'surströmming': 'Q778396', 'bortš': 'Q4551', 'ramen': 'Q234646', 'moussaka': 'Q206918', 'pierogi': 'Q697800', 'blini': 'Q815898', 'sacherkakku': 'Q131442', 'crème brûlée': 'Q312839'}
EURO_2026_V = '\n2026|Dara|Bangaranga|Bulgaria'; EURO_2026_M = ''; EURO_2026_S = ''; EI_SULAMISTA = set(); EI_ELAIN = {'neandertalinihminen', 'heidelberginihminen'}
ELAIMET_LISAA = 'kissa|Felis catus|nisäkäs;koira|Canis familiaris|nisäkäs;hevonen|Equus caballus|nisäkäs;nauta|Bos taurus|nisäkäs;sika|Sus domesticus|nisäkäs;lammas|Ovis aries|nisäkäs;vuohi|Capra hircus|nisäkäs;kana|Gallus gallus domesticus|lintu;gorilla|Gorilla gorilla|nisäkäs|länsigorilla;poro|Rangifer tarandus tarandus|nisäkäs;dingo|Canis dingo|nisäkäs'
ELAIN_NIMI = {}; ELAIN_KUVA = {}; MUUT_MERKIT = ['Austin', 'Morris', 'Triumph', 'Plymouth', 'Oldsmobile', 'Mercury', 'Rover', 'NSU', 'Wartburg', 'Acura', 'DAF', 'Hillman', 'AMC', 'Maybach', 'De Tomaso', 'Ariel']
N_ = ['Nintendo Entertainment Analysis and Development', 'Nintendo Research & Development 1', 'EAD Tokyo Group No. 2', 'Nintendo Entertainment Planning & Development']
KEHITTAJA = {'Atari, Inc.': 'Atari', **{n: 'Nintendo' for n in N_}, 'Digital Illusions CE': 'DICE', 'Bioware': 'BioWare', 'Bungie Studios': 'Bungie', 'EA Jawbreaker': 'EA Black Box', 'Id Software': 'id Software', 'Disney Online Studios Canada': 'New Horizon Interactive'}
PELI_KEH = {'Minecraft': 'Mojang', 'Grand Theft Auto V': 'Rockstar North', 'Grand Theft Auto IV': 'Rockstar North', 'Grand Theft Auto': 'DMA Design', 'Tetris': '', 'Pokémon GO': 'Niantic', 'Red Dead Redemption 2': 'Rockstar Games', 'Call of Duty 4: Modern Warfare': 'Infinity Ward', 'Call of Duty: Modern Warfare 2': 'Infinity Ward', 'Call of Duty 2': 'Infinity Ward', 'Call of Duty: World at War': 'Treyarch', 'Call of Duty 3': 'Treyarch', 'Call of Duty: Advanced Warfare': 'Sledgehammer Games', 'Call of Duty: WWII': 'Sledgehammer Games', 'Call of Duty: Modern Warfare 3': '', 'Undertale': 'Toby Fox', 'Deltarune': 'Toby Fox', 'Doom': 'id Software', 'Doom 3': 'id Software', 'Quake': 'id Software', 'Wolfenstein 3D': 'id Software', 'The Sims 3': 'Maxis', 'The Sims 4': 'Maxis', 'Age of Empires II: The Age of Kings': 'Ensemble Studios', 'Age of Empires III': 'Ensemble Studios', 'Age of Mythology': 'Ensemble Studios', 'Far Cry 3': 'Ubisoft Montreal', 'Far Cry 4': 'Ubisoft Montreal', 'Far Cry 5': 'Ubisoft Montreal', 'Assassin’s Creed III': 'Ubisoft Montreal', 'Assassin’s Creed IV: Black Flag': 'Ubisoft Montreal', 'Assassin’s Creed Origins': 'Ubisoft Montreal', 'Tom Clancy’s Rainbow Six: Siege': 'Ubisoft Montreal', 'The Legend of Zelda': 'Nintendo', 'The Legend of Zelda: Breath of the Wild': 'Nintendo', 'The Legend of Zelda: Ocarina of Time': 'Nintendo', 'Donkey Kong': 'Nintendo', 'Terraria': 'Re-Logic', 'Left 4 Dead': '', 'Halo: Combat Evolved': 'Bungie', 'Stardew Valley': 'ConcernedApe', 'Civilization IV': 'Firaxis Games', 'The Elder Scrolls IV: Oblivion': 'Bethesda Game Studios', 'God of War': 'Santa Monica Studio', 'God of War II': 'Santa Monica Studio', 'God of War III': 'Santa Monica Studio', 'Apex Legends': 'Respawn Entertainment', 'Star Wars Jedi: Fallen Order': 'Respawn Entertainment', 'Mass Effect': 'BioWare', 'Horizon Zero Dawn': 'Guerrilla Games', 'Resident Evil 2': 'Capcom', 'Sonic the Hedgehog': 'Sega', 'Rome: Total War': 'Creative Assembly', 'Hogwarts Legacy': 'Avalanche Software', 'Silent Hill': 'Team Silent', 'Max Payne 3': 'Rockstar Games', 'Heavy Rain': 'Quantic Dream', 'EVE Online': 'CCP Games', 'Death Stranding': 'Kojima Productions', 'Batman: Arkham City': 'Rocksteady Studios', 'BioShock Infinite': 'Irrational Games', 'Bloodborne': 'FromSoftware', 'Mafia III': 'Hangar 13', 'Tomb Raider II': 'Core Design', 'Need for Speed: Underground 2': 'EA Black Box', 'Need for Speed: Carbon': 'EA Black Box', 'Need for Speed: ProStreet': 'EA Black Box', 'Need for Speed: Most Wanted': 'EA Black Box', 'Prince of Persia': 'Jordan Mechner', 'Harry Potter ja viisasten kivi': '', 'FIFA 18': 'EA Vancouver', 'FIFA 20': 'EA Vancouver', 'FIFA 23': 'EA Vancouver', 'Spacewar': '', 'Mafia': 'Illusion Softworks', 'Uncharted 4: A Thief’s End': 'Naughty Dog', 'Roblox': 'Roblox Corporation'}
PELI_VUOSI = {'Mario Bros.': 1983, 'Grand Theft Auto': 1997, 'Tetris': 0, 'Factorio': 0}
EI_PELI = {'Grand Theft Auto VI', 'Chess.com', 'Kakuro', 'Taistelu Wesnothista', 'Tamagotchi', 'Miinaharava', 'Hattrick', 'GeoGuessr'}
# valmistajan rajoitin tai useita versioita: ei yhtä oikeaa huippunopeutta
EI_NOPEUTTA = {'Lamborghini Sián FKP 37', 'Lamborghini Aventador', 'Nissan Juke', 'Mercedes-Benz EQC'}

NIMI_PELI = {'Fallout: A Post Nuclear Role Playing Game': 'Fallout'}

# --- viimeiset korjaukset nimen mukaan (kokoa2.py kutsuu): pois jäävät rivit, varmat arvot ja listojen valinta (kasin_listat.py)
import re, unicodedata, kasin_listat as KL
nz = lambda s: re.sub(r'[^a-z0-9åäö]', '', ''.join(c for c in unicodedata.normalize('NFKD', re.sub('[åÅ]', '\1', re.sub('[äÄ]', '\2', re.sub('[öÖ]', '\3', s)))) if not unicodedata.combining(c)).replace('\1', 'å').replace('\2', 'ä').replace('\3', 'ö').lower())
J = lambda s: set(s.split('|'))
EI = {
 'vuoret': J('Amsterdamsaari|Île Saint-Paul|Vulcano|Inaccessible|Mehetia|Hanish|Ambrym|Yellowstonen kaldera|Sanqingshanin kansallispuisto|Herzl-vuori|Scopusvuori|Temppelivuori|Lakagigar|Grímsvötn|Soufrière Hills|Mount Hamiguitan|Hieivuori|La Soufrière|Garisiminvuori|Hermonvuori'),
 'joet': J('Biwa|Wadi Rum|Jamuna|Haijoki|Shebele|Morava|Kabul|Padma|Kali Gandaki|Narvanjoki'),
 'jarvet': J('Vostok|Poyangjärvi|Dongtingjärvi|Nakurujärven kansallispuisto|Agassiz-jääjärvi|Venetsian laguuni|Karavastan laguuni|Oderinhaffi|Roopkund|Karatšai|Lop Nur|Salar de Uyuni|Chott el Djerid|Chott Melrhir|Texcocojärvi|Kah’ovkan tekojärvi|Malebon allas|Syvaš|Urmia|Xihu'),
 'sjarvet': J('Iisvesi–Virmasvesi–Rasvanki|Kynsivesi–Leivonvesi|Vaskivesi–Visuvesi'),
 'saaret': J('Yhdistynyt kuningaskunta|Mikronesian federaatio|Pohjois-Kyproksen turkkilainen tasavalta|Sealand|Färsaaret|Cookinsaaret|Kingmanin riutta|Palmyran atolli|Johnstonin atolli|Bikinin atolli|Funafuti|Tarawa|Kookossaari|Kavaratti|West Island|Länsimaa|Terschelling|Schiermonnikoog|Clippertoninsaari|Utøya|Seram|Kiritimati|Aleksanterinsaari|Diego Garcia|Saint-Martin|Sint Maarten'),
 'elokuvat': J('Rock Dog|Kansakunnan synty|Leijonakuningas 2 – Jylhäkallion ylpeys|Laulava porsas: Suuri seikkailu'), 'selokuvat': J('9. komppania|Mindhunters|The Look of Silence|Beau Is Afraid|Arytmia|Girls Lost|Nimet marmoritaulussa|Melanijan tie|4 X 4|1984|Auringon lapset|Susi|Yön lapsi|Kaksi tarinaa rakkaudesta|Sebastian|Rikos ja rangaistus|Musta jää'),
 'bandit': J('Burzum|Metropolitan-ooppera|Pariisin ooppera|MCND|Mayhem|Pussy Riot'), 'sbandit': J('Satanic Warmaster|Clandestine Blaze|Mistreat|Horna|Goatmoon|The Dø|Savages|Brazen Abbot|Divinefire|Pihasoittajat|Edea|Daniel Lioneye|Super8 & Tab'),
 'albumit': J('Strictly 4 My N.I.G.G.A.Z...'), 'salbumit': J('Night of the Unholy Flames|Sudentaival|Both Ways Open Jaws|A Mouthful|Suomi Finland Perkele'),
 'seurat': J('Real Madrid|FC Barcelona B|FK Sūduva|FK Kauno Žalgiris|FK Panevėžys|FK Riteriai|FK Banga|FC Hegelmann|FA Šiauliai|FC Džiugas|DFK Dainava|FK Jonava|FK Nevėžis|FK Palanga|FK Transinvest|FK Atlantas|FC Stumbras|The New Saints FC|FC Vaduz|F91 Dudelange'),
 'tapahtumat': J('Amerikan vallankumous|Kaukasian sota|Intiaanisodat|Luettelo osmanien Euroopassa käymistä sodissa|Rooman–Persian sodat|Münchenin verilöyly|American Airlinesin lento 11|Orlandon yökerhoampuminen|Bostonin maratonin pommi-isku|Charlie Hebdon isku|Beslanin koulukaappaus|Oklahoma Cityn pommi-isku|Lockerbien pommi-isku|Tokion metron sariinikaasuisku|Haymarketin tapaus|Khioksen verilöyly|Arabikevät|Terrorisminvastainen sota|Darfurin konflikti|Tarawih'),
}
NIMET = {'joet': {}, 'bandit': {'Abba': 'ABBA'}, 'kaupungit': {'Brysselin kaupunki': 'Bryssel', 'Novgorod': 'Veliki Novgorod', 'México': 'México'}, 'vuoret': {'Ólympos': 'Olympos', 'Fuji': 'Fuji'},
 'seurat': {'FK Žalgiris': 'FK Žalgiris'}, 'jarvet': {}, 'saaret': {'Sjælland': 'Själlanti'}}
TAP = {('Afganistanin sota', 1979): 'Neuvostoliiton sota Afganistanissa', ('Afganistanin sota', 2001): 'Yhdysvaltain johtama sota Afganistanissa', ('Kiinan–Japanin sota', 1894): 'Ensimmäinen Kiinan–Japanin sota', ('Kiinan–Japanin sota', 1937): 'Toinen Kiinan–Japanin sota',
 ('Italian–Etiopian sota', 1894): 'Ensimmäinen Italian–Etiopian sota', ('Italian–Etiopian sota', 1935): 'Toinen Italian–Etiopian sota', ('Tyynenmeren sota', 1879): 'Chilen, Perun ja Bolivian välinen Tyynenmeren sota', ('Sudanin sota', 1881): 'Mahdilaissota Sudanissa', ('Helmikuun vallankumous', 1917): 'Venäjän helmikuun vallankumous', ('Helmikuun vallankumous', 1848): 'Ranskan helmikuun vallankumous',
 ('Tannenbergin taistelu', 1410): 'Tannenbergin eli Grunwaldin taistelu', ('Poitiers’n taistelu', 732): 'Toursin ja Poitiers’n taistelu', ('Israelin itsenäisyyssota', 1948): 'Israelin itsenäisyyssota', ('Kiinan–Japanin sota', 1): '', ('Kreikan–Turkin sota', 1919): 'Kreikan ja Turkin sota Vähässä-Aasiassa'}
TAP_VUOSI = {'Kylmä sota': (1947, 1991), 'Itärintama': (1941, 1945), 'Kashmirin konflikti': (1947, None), 'Saksan vallankumous': (1918, 1919), 'Napoleonin sodat': (1803, 1815), 'Irakin–Iranin sota': (1980, 1988), 'Valkoinen vallankumous': (1963, 1979)}
V = { # vuodet
 'bandit': {'Kraftwerk': 1970, 'Green Day': 1987, 'Paramore': 2004, 'Red Hot Chili Peppers': 1983, 'Evanescence': 1995, 'Accept': None, 'Santana': 1966, 'Wham!': 1981, 'Europe': 1979, 'The Roop': 2014, 'Bee Gees': 1958, 'Status Quo': None, 'Chicago': 1967, 'The Jackson 5': 1964, 'Interpol': 1997, 'Lynyrd Skynyrd': 1964, 'Pantera': 1981, 'Oasis': 1991, 'The Supremes': 1959, 'Limp Bizkit': 1994, 'Slipknot': 1995, 'Van Halen': None, 'Rush': 1968, 'Simon & Garfunkel': 1956, 'Black Eyed Peas': 1995, 'Three Days Grace': None, 'TVXQ': 2003, 'Tame Impala': 2007, 'The Everly Brothers': None, 'Crosby, Stills, Nash': 1968, 'Venom': None, 'Good Charlotte': 1996, 'Pet Shop Boys': 1981, 'The Animals': 1963, 'Sum 41': 1996, 'One Direction': 2010},
 'sbandit': {'Tarot': None, 'Waltari': 1986, 'Studio Killers': 2011, 'Leningrad Cowboys': 1989, 'Killer': None, 'Pepe Deluxé': 1996},
 'elokuvat': {'300': 2006, 'Saw': 2004, 'The Hurt Locker': 2008}, 'albumit': {'Violator': 1990},
 'seurat': {'Manchester City FC': None, 'Oklahoma City Thunder': None, 'Sacramento Kings': None, 'Detroit Pistons': None, 'Carolina Hurricanes': None, 'VfL Bochum 1848': None, 'Philadelphia 76ers': None, 'Los Angeles Lakers': 1947, 'Utah Jazz': 1974, 'SPAL 2013': None, 'Bologna FC 1909': 1909, 'FCSB': 1947, 'Deportivo Alavés': 1921, 'KAA Gent': None, 'FC Pjunik Jerevan': None, 'Al-Sadd': None, 'Coventry City FC': 1883, 'Sheffield Wednesday FC': 1867, 'Gamba Osaka': 1980, 'Vissel Kobe': None, 'US Lecce': 1908, 'AC Siena': 1904, 'FK Vojvodina': 1914, 'Brooklyn Nets': 1967, 'VfL Wolfsburg': 1945, 'Dynamo Dresden': 1953, 'Yokohama F. Marinos': 1972, 'FC Viktoria Plzeň': 1911},
}
SEURA_K = {'Aston Villa FC': 'Birmingham', 'Tottenham Hotspur FC': 'Lontoo', 'West Ham United FC': 'Lontoo', 'SS Lazio': 'Rooma', 'Fenerbahçe SK': 'Istanbul', 'Athletic Bilbao': 'Bilbao', 'Cagliari Calcio': 'Cagliari', 'AS Monaco FC': 'Monaco', 'RCD Espanyol': 'Barcelona', 'Nottingham Forest FC': 'Nottingham', 'Bolton Wanderers FC': 'Bolton', 'AS Saint-Étienne': 'Saint-Étienne', 'Rosenborg BK': 'Trondheim', 'Stade Rennais FC': 'Rennes', 'AEK Ateena FC': 'Ateena', 'Montpellier Hérault SC': 'Montpellier', 'FK BATE': '', 'SK Brann': 'Bergen', 'SC Bastia': 'Bastia', 'Hammarby IF Fotboll': 'Tukholma', 'New York Red Bulls': '', 'Qarabağ FK': '', 'New York Rangers': 'New York', 'Ottawa Senators': 'Ottawa', 'Brooklyn Nets': 'New York', 'RSC Anderlecht': 'Bryssel', 'Inter Miami CF': 'Miami', 'Olympique de Marseille': 'Marseille', 'Olympique Lyonnais': 'Lyon', 'Lille OSC': 'Lille', 'FC Nantes Atlantique': 'Nantes', 'RC Lens': 'Lens', 'FC Girondins de Bordeaux': 'Bordeaux', 'Stade de Reims': 'Reims', 'Montreal Canadiens': 'Montreal', 'Vancouver Canucks': 'Vancouver', 'Brøndby IF': '', 'TSG 1899 Hoffenheim': '', 'Mamelodi Sundowns FC': 'Pretoria', 'Olympiakos FC': 'Pireus', 'Boston Bruins': 'Boston', 'FC Midtjylland': 'Herning', 'Gamba Osaka': '', 'FK Šah’tar Donetsk': 'Donetsk', 'Villarreal CF': '', 'New Jersey Devils': 'Newark', 'Golden State Warriors': 'San Francisco', 'VfL Bochum 1848': 'Bochum'}
BAND_MAA = {'Kino': 'Neuvostoliitto', 'Laibach': 'Slovenia', 'Dead Can Dance': 'Australia', 'Exo': 'Etelä-Korea', 'Bee Gees': '', 'Fleetwood Mac': '', 'The Pretenders': '', 'Ha*Ash': '', 'Il Divo': '', 'Boney M.': 'Saksa'}
OHJ = {'Kourallinen dollareita': ['Sergio Leone'], 'Tuulen viemää': ['Victor Fleming'], 'Ihmemaa Oz': ['Victor Fleming'], 'Slummien miljonääri': ['Danny Boyle'], 'Viidakkokirja': None, 'Bohemian Rhapsody': ['Bryan Singer'], 'Tulitikkuja lainaamassa': ['Leonid Gaidai', 'Risto Orko'], 'Sin City': ['Robert Rodriguez', 'Frank Miller']}
ELO_MAA = {'Metropolis': 'Saksa', 'Oldboy': 'Etelä-Korea', 'Get Out': 'Yhdysvallat', 'Lost in Translation': 'Yhdysvallat', 'Parasite': 'Etelä-Korea', 'Panssarilaiva Potemkin': 'Neuvostoliitto', 'Pan’s Labyrinth': '', 'Amélie': 'Ranska', 'Cinema Paradiso': 'Italia', 'Muiden elämä': 'Saksa', 'Perikato': 'Saksa', 'Kaikki äidistäni': 'Espanja', 'The Fifth Element – puuttuva tekijä': 'Ranska', 'Kwai-joen silta': '', 'The Artist': 'Ranska'}
JOET = {'Chenab': 974, 'Fraser': 1375, 'Kuban': 870}; VUORET = {'Fuji': 3776, 'Mauna Kea': 4207, 'Merapi': 2910, 'Pico Cristóbal Colón': 5700, 'Aconcagua': 6961, 'Damavand': 5610, 'Mount Hood': 3429}
KORK_POIS = J('Australia|Alankomaat|Tanska|Bahrain|Senegal|Kuwait|Mali|Bahama|Antigua ja Barbuda|Kiribati|Tuvalu|Marshallinsaaret|Kosovo|Nauru|Guinea-Bissau|Mikronesia|Vatikaani')
SAARET = 'Islanti|102775|Q189;Madagaskar|587041|Q1019;Kuuba|105806|Q241;Sri Lanka|65610|Q854;Jamaika|10991|Q766;Kypros|9251|Q229;Malta|246|Q233;Sisilia|25711|Q1460;Sardinia|24090|Q1462;Korsika|8680|Q14112;Tasmania|68401|Q34366;Hispaniola|76192|Q1165;Seram|17100|Q239113'
POISTETUT = []
PLANEETTA_SADE = {'Maa': 6378100, 'Mars': 3396200, 'Saturnus': 60268000, 'Neptunus': 24764000, 'Pluto': 1188300} # päiväntasaajalta kaikille, Wikidatassa sekaisin keski- ja napasäteitä
def lopuksi(W, liita, arvot, nimet, ren):
    pois = lambda k, r: r[0] in EI.get(k, ())
    for k in EI: POISTETUT.extend(f'{k}: {r[0]}' for r in W[k] if pois(k, r)); W[k] = [r for r in W[k] if not pois(k, r)]
    for k, d in NIMET.items():
        for r in W[k]: r[0] = d.get(r[0], r[0])
    for k, d in V.items():
        i = 3 if k == 'seurat' else 1 if k != 'albumit' else 2
        for r in W[k]:
            if r[0] in d: r[i] = d[r[0]]
    for r in W['seurat']: r[2] = SEURA_K.get(r[0], r[2])
    for r in W['bandit']: r[2] = BAND_MAA.get(r[0], r[2])
    for b in ('bandit', 'sbandit'): W[b] = [r for r in W[b] if r[1] or b == 'bandit']
    W['albumit'] = [a[:1] + ['ABBA' if a[1] == 'Abba' else a[1]] + a[2:] for a in W['albumit']]
    for r in W['maat']:
        if r[0] in KORK_POIS: r[7] = ''
        if r[0] == 'Vatikaani': r[4] = .44
        if r[0] == 'Kreikka': r[7] = 'Olympos'
    for r in W.get('planeetat', []): r[3] = PLANEETTA_SADE.get(r[0], r[3])
    for r in W['ihmiset']: # yhdistetty ei ole maastohiihtoa
        if r[11] in ('Q738922', 'Q711167'): r[7], r[12] = 'yhdistetty', 0
    for r in W['kunnat']:
        if r[0] == 'Vöyri' and r[2] < 3000: r[2] = 6300
    for r in W['kaupungit']:
        if r[0] in KAUP_VAKI: r[2] = KAUP_VAKI[r[0]]
    from wd import kuvat
    L = {k: [x.split('|') for x in s.split(';')] for k, s in (('kaupungit', KAUP_LISAA), ('selokuvat', SELO_LISAA), ('elokuvat', ELO_LISAA), ('sbandit', SBAND_LISAA))}
    LQ = [x[-1] for v in L.values() for x in v]; LN = nimet(LQ); LK = kuvat(LQ); xy = arvot([x[3] for x in L['kaupungit']], 'P625')
    for n, m, p, q in L['kaupungit']: x, y = re.match(r'Point\((\S+) (\S+)\)', xy[q][0][0]).groups(); W['kaupungit'].append([n, m, int(p), LN[q][3], LK.get(q, ''), q, [round(float(y), 3), round(float(x), 3)]])
    for n, v, o, q in L['selokuvat']: W['selokuvat'].append([n, int(v), [o], 'Suomi', LN[q][3], q])
    for n, v, o, q in L['elokuvat']: W['elokuvat'].append([n, int(v), [o], 'Yhdysvallat', LN[q][3], q, 0, 0])
    for n, v, q in L['sbandit']: W['sbandit'].append([n, int(v), LN[q][3], LK.get(q, ''), q])
    for k, i in (('kaupungit', 3), ('selokuvat', 4), ('elokuvat', 4), ('sbandit', 2)): W[k].sort(key=lambda r: -r[i])
    for r in W['elokuvat']: r[0] = {'Tohtori Outolempi eli: kuinka lakkasin olemasta huolissani ja opin rakastamaan pommia': 'Tohtori Outolempi'}.get(r[0], r[0])
    for r in W['sjarvet']:
        if r[0] == 'Saimaa': r[1] = 1377.0  # 4400 km² on koko Suur-Saimaa
        if r[0] == 'Kallavesi': r[4] = 0
    # sama nimi kahdella ihmisellä: jää tunnetumpi; ennen vuotta 1915 syntyneet, joilta puuttuu kuolinvuosi, pois
    W['ihmiset'] = eka([p for p in W['ihmiset'] if p[0] not in MYOS_POIS['ihmiset'] and (p[2] is not None or p[1] >= 1915)], 'x')
    W['kaupungit'] = [k for k in eka(W['kaupungit'], 'x') if k[0] not in ('Vatikaani', 'Kuwait')]
    for r in W['joet']: r[1] = JOET.get(r[0], r[1])
    for r in W['vuoret']: r[1] = VUORET.get(r[0], r[1])
    for r in W['jarvet']: r[6] = r[6] if r[6] <= 1700 else 0
    # samannimiset järvet, joet ym.: jää tunnetuin; Suomen samannimiset järvet pois kokonaan (kumpi Pyhäjärvi?), paitsi kaksi tunnettua
    for k in ('joet', 'jarvet', 'vuoret', 'saaret', 'bandit', 'sbandit', 'seurat', 'rakennukset', 'tapahtumat'): 
        if k != 'tapahtumat': W[k] = eka(W[k], 'x')
    for r in W['sjarvet']:
        if r[0] == 'Pyhäjärvi' and abs(r[1] - 155.2) < 1: r[0] = 'Säkylän Pyhäjärvi'
        if r[0] == 'Vesijärvi' and abs(r[1] - 107.5) < 1: r[0] = 'Lahden Vesijärvi'
    W['sjarvet'] = eka(W['sjarvet'], 'kaikki')
    S = [x.split('|') for x in SAARET.split(';')]; N = nimet([x[2] for x in S]); W['saaret'] = eka(sorted([r for r in W['saaret'] if r[0] not in {x[0] for x in S}] + [[n, float(a), '', N[q][3], q] for n, a, q in S], key=lambda r: -r[3]), 'x')
    # elokuvat
    for k in ('elokuvat', 'selokuvat'):
        out = []
        for r in W[k]:
            if r[0] in OHJ and OHJ[r[0]]: r[2] = OHJ[r[0]]
            r[3] = ELO_MAA.get(r[0], r[3]); r[3] = {'Weimarin tasavalta': 'Saksa', 'Britannia': 'Iso-Britannia'}.get(r[3], r[3])
            if k == 'elokuvat':
                if r[6] < 1e6: r[6] = 0
                if r[7] < 1e5: r[7] = 0
                if r[1] >= 2026: continue
            if r[1] < 2026 and r[2]: out.append(r)
        W[k] = eka(out, 'nimi+vuosi' if k == 'elokuvat' else 'x')
    n = {}
    for r in W['elokuvat']: n.setdefault(nz(r[0]), []).append(r)
    W['elokuvat'] = [r for r in W['elokuvat'] if n[nz(r[0])][0] is r]  # uusi ja vanha Leijonakuningas: jää tunnetumpi
    # tapahtumat: nimessä vuosiluku tai kaksi samannimistä -> pois, ellei nimeä ole tarkennettu
    T = []
    for r in W['tapahtumat']:
        r[0] = TAP.get((r[0], r[1]), r[0]); r[1], r[2] = TAP_VUOSI.get(r[0], (r[1], r[2]))
        if r[0] and not re.search(r'\d', r[0]) and not (r[2] is not None and r[2] < r[1]): T.append(r)
    W['tapahtumat'] = eka(T, 'kaikki')
    KUVI = J('Olivia Marsdin|Quentin Trembley|Phil Baker|David|Erland|Thorbjörn Fälldin?')
    VI = {'Paavi': 'paavi'}; W['johtajat'] = [[VI.get(v, v), n, a, b] for v, n, a, b in W['johtajat'] if a and n not in KUVI and (not b or b >= a) and not v.startswith('Luettelo') and not (n == 'William Pitt nuorempi' and (a, b) == (1783, 1806))]
    # käsin valitut listat
    W['kirjat'] = [[r[0], r[1], r[2], r[3], r[4]] for r in valitse(W['kirjat'], KL.KIRJAT, 4, liita, lambda o, t: [t[0], t[2] or o[1], int(t[1]), o[3], o[4]], lambda t, q, sl, im: [t[0], t[2], int(t[1]), sl, q] if t[2] else None, KL.KIRJA_NIMI)]
    W['yritykset'] = valitse(W['yritykset'], KL.YRITYKSET, 5, liita, lambda o, t: [t[0], int(t[1]) if t[1] else None, t[2], t[3], o[4], o[5]], lambda t, q, sl, im: [t[0], int(t[1]) if t[1] else None, t[2], t[3], sl, q])
    W['syritykset'] = valitse(W['syritykset'], KL.SYRITYKSET, 3, liita, lambda o, t: [t[0], int(t[1]), o[2], o[3]], lambda t, q, sl, im: [t[0], int(t[1]), sl, q])
    KM = {k[0]: k[1] for k in W['kaupungit']}; luku = lambda s: int(s) if s else None
    W['rakennukset'] = valitse(W['rakennukset'], KL.RAKENNUKSET, 5, liita, lambda o, t: [t[0], t[1], 'Israel' if o[2] == 'Palestiina' else o[2], luku(t[2]), o[4], luku(t[3]), o[6], o[7]], lambda t, q, sl, im: [t[0], t[1], 'Suomi' if t[1] == 'Savonlinna' else KM.get(t[1], ''), luku(t[2]), im, luku(t[3]), sl, q])
    for r in W['rakennukset']:
        if r[0] in ('Al-Aqsa',): r[2] = ''
    W['rakennukset'] = [r for r in W['rakennukset'] if r[2] or r[1]]
    M = [m for m in W['maalaukset'] if m[0] not in KL.EI_MAALAUS]; u = [x.split('|') for x in KL.MAALAUKSET.split(';')]
    M += [[t[0], t[1], im, sl, q] for t, q, sl, im in liita(u, 2, 'maalaukset') if q and im and t[0] not in KL.EI_MAALAUS]; W['maalaukset'] = eka(sorted(M, key=lambda m: -m[3]), 'x')
    for k, i in (('kirjat', 3), ('yritykset', 4), ('syritykset', 2), ('rakennukset', 6)): W[k] = eka(sorted(W[k], key=lambda r: -r[i]), 'x')
KAUP_VAKI = {'Bryssel': 1235192, 'Kuala Lumpur': 1982112, 'Dhaka': 10278882, 'Beirut': 433000, 'Nairobi': 4397073}
MYOS_POIS = {'ihmiset': {'Margaret', 'Antti Niemi', 'Elisabet', 'Anna', 'William', 'Kaarle I', 'Leopold I', 'Albert II', 'Henrik IV', 'Joseph Goebbels', 'Josef Mengele', 'Reinhard Heydrich', 'Rudolf Höss', 'Rudolf Hess', 'Eva Braun', 'Martin Bormann', 'Albert Speer', 'Pol Pot', 'Idi Amin', 'Osama bin Laden'}}
def eka(L, tapa):
    """samannimiset: 'x' jättää ensimmäisen (tunnetuimman), 'kaikki' poistaa molemmat, 'nimi+vuosi' vertaa myös vuotta"""
    n = {}; av = (lambda r: (nz(r[0]), r[1])) if tapa == 'nimi+vuosi' else (lambda r: nz(r[0]))
    for r in L: n[av(r)] = n.get(av(r), 0) + 1
    if tapa == 'kaikki': return [r for r in L if n[av(r)] == 1]
    on = set(); return [r for r in L if not (av(r) in on or on.add(av(r)))]
def valitse(rivit, lista, n, liita, vanha, uusi, nimet={}):
    d = {}
    for r in rivit: d.setdefault(nz(r[0]), r)
    out = []; puuttuu = []
    for l in re.split('[;\n]', lista):
        if not l.strip(): continue
        t = (l.split('|') + [''] * n)[:n]; o = d.get(nz(nimet.get(t[0], t[0]))) or d.get(nz(t[-1] or '?'))
        if o: out.append(vanha(o, t))
        else: puuttuu.append(t)
    for t, q, sl, im in liita(puuttuu, n - 1, 'lista ' + (puuttuu[0][0] if puuttuu else '')):
        r = uusi(t, q, sl, im) if q else None
        if r: out.append(r)
        else: print('listalta puuttuu:', t)
    return out
