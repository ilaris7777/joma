/* Zoomikuvan harhat: nimiä ja sanoja, joita EI pidetä oikean vastauksen kirjoitusvirheenä (js/zoomikuva/1-tunnistus.js, sääntö 8).
   nimet = oikeita nimiä, jotka eivät ole pelin kohteita (slovenia ≠ Slovakia, myyrä ≠ mäyrä), sanat = tavallisen puheen sanoja (missä ≠ kissa).
   Kohteen oma nimi (tyokalut/zoomikuva/kohteet.txt) voittaa aina nämä listat. Lisää vapaasti: nimet erotetaan |-merkillä, sanat välilyönnillä. */
globalThis.ZK_HARHAT = {
  nimet: `20th century fox|50 cent|737|7up|a320|a350|abu dhabi|acer|activision|acura|adam smith|afganistan|afganistanin|afrikan|afrikka|agave|ahma|ahtisaari|air france|airbus|airbus a310|airbus a320|
  airbus a330|airbus a340|airbus a350|ajastin|aki kaurismäki|akku|akseli gallen-kallela|al pacino|al-aqsa|albatrossi|albert edelfelt|alcatraz|aleksander barkov|aleksis kivi|alepa|alfa romeo|
  algeria|algerian|alligaattori|alma|aloe|alttoviulu|alus|american express|amos rex|ampiainen|amy winehouse|anakonda|andorra|andorran|angkor wat|angola|angolan|ankkapuisto|antelope canyon|
  antilooppi|antti rinne|antti tuisku|apina|aprikoosi|arabia|arabiemiraatit|arabiemiraattien|ari vatanen|ariana grande|arja koriseva|armani|armenia|armenian|armi kuusela|asics|asos|
  astianpesukone|aston martin|asuntoauto|asuntovaunu|asus|atari|atria|aulangon näkötorni|aulanko|auringon pyramidi|aurinkokello|avain|avaruusalus|avaruusasema|ayrton senna|azerbaidzan|
  azerbaidzanin|bach|backgammon|bahama|bahaman|bahrain|bahrainin|bangladesh|bangladeshin|barbados|barbadosin|barkov|barrakuda|bataatti|bauhaus|bbc|belize|belizen|benin|beninin|bentley|
  berliinin muuri|berliinin tv-torni|bershka|bethesda|betoniauto|biisoni|bill clinton|bill cosby|bill murray|bill nye|billie holiday|billie jean|billie joe armstrong|blizzard|bluesky|boa|
  bob dole|bob dylan|bob ross|boeing|boeing 737|boeing 757|boeing 777|boeing 787|bolivia|bolivian|bolognese|bomfunk mc's|bonsai|boris johnson|bosch|bosnia|bosnian|botswana|botswanan|brave|
  bridgestone|britannic|british airways|britney spears|broileri|brooklyn bridge|bruce lee|bruce willis|brunei|brunein|bruno mars|bryce canyon|budapestin parlamentti|budweiser|bugatti|
  burj al arab|burma|burman|burundi|burundin|cadillac|calvin klein|carbonara|carl lewis|cartier|cashew|cashewpähkinä|casio|castro|cd-levy|celine dion|charles darwin|checkpoint charlie|cheek|
  cher|chili|chopin|chris rock|christina aguilera|chrysler|chrysler building|cisco|citroen|clas ohlson|claude monet|clint eastwood|cnn|cola|continental|copan|corona|corvette|costa rica|
  costa rican|crepe|crepes|curry|cusco|dacia|daihatsu|dalai lama|damian marley|danske bank|dartsi|david bowie|debian|deezer|delfoi|delta|denzel washington|design museo|desmond tutu|dhl|
  diego maradona|dingo|dior|disneyland|dodge|dominikaaninen-tasavalta|dominos|don johnson|donitsi|dr dre|dr pepper|drake|dreamworks|dromedaari|drooni|dubai|dumpling|dwayne wade|ecuador|
  ecuadorin|ed harris|eddie murphy|edge|edinburghin linna|edvard munch|efesos|eino leino|el salvador|el salvadorin|electrolux|eliel saarinen|emirates|emu|epic games|eremitaasi|eric clapton|
  ericsson|eritrea|eritrean|esko aho|esplanadi|espoon tuomiokirkko|esso|estonia|etelä-sudan|etiopia|etiopian|etna|eukalyptus|euroopan|euroopan-unioni|evander holyfield|fagotti|fajita|fanta|
  farkut|fasaani|fbi|fedex|fernando alonso|ferrero|fettuccine|fidel castro|fidzi|fidzin|fifa|fila|firenzen tuomiokirkko|formula 2|formula 3|formula e|forssell|forum romanum|freddie mercury|
  fudge|färsaaret|färsaarten|fööni|gabon|gabonin|galileo galilei|gambia|gambian|gaselli|gekko|george bush|george clooney|george harrison|george washington|ghana|ghanan|gibbon|gigantti|gillette|
  gina tricot|glen kamara|globen|gmc|gnocchi|gnu|golf|golfmaila|gondoli|goodyear|gorbatsov|grand central|grand teton|greippi|grillimakkara|grönholm|grönlannin|grönlanti|guanako|guatemala|
  guatemalan|guess|guinea|guinean|guinness|guyana|guyanan|haahka|haapa|haarniska|haikara|haiti|haitin|hakaniemi|halonen|halosenniemi|halti|hame|hammaslanka|hammastahna|hamsteri|hanhi|
  hank williams|hapero|haperot|harakka|harava|harbour bridge|haribo|harja|harppi|harrison ford|harry kane|hartwall|hartwall areena|hasselpähkinä|hattu|haukilahden vesitorni|haukka|havis amanda|
  haydn|hbo|hedelmä|heikki kovalainen|heinz|heinäsirkka|hella|helsinki|herhiläinen|herkkusieni|hermes|hernekeitto|herukka|hevosvaunut|hifk|hillary clinton|hilleri|hillo|himos|hinaaja|hiomakone|
  hirssi|hissi|hitachi|hitler|hiustenkuivaaja|hiustenkuivain|hodari|hollywood boulevard|honduras|hondurasin|hongkong|hongkongin|horsma|housut|huawei|hugo boss|huilu|huivi|hulu|hummus|
  hunajameloni|hvitträsk|hyasintti|hyde park|hyeena|hylly|hyttynen|hyypiä|hämähäkki|härkä|hävittäjä|höylä|höyrylaiva|ibm|ice cube|iguaani|iguassun putoukset|ihminen|iiris|iisakin kirkko|
  ilmalaiva|ilmapuntari|ilmatyynyalus|ilves|imatran valtionhotelli|imuri|inari|indycar|infiniti|inkivääri|internet explorer|ios|irak|irakin|irwin goodman|isuzu|ivanka trump|j.r.r. tolkien|
  jack johnson|jack nicholson|jackie collins|jackie kennedy|jaden smith|jahti|jakkara|jakki|jalapeno|jalava|jalkapallo|janet jackson|janne ahonen|jare tiihonen|jari kurri|jari sillanpää|
  jari-matti latvala|jasmiini|jason statham|jay-z|jeeppi|jeff bezos|jeltsin|jemen|jemenin|jenni haukio|jennifer lopez|jermaine jackson|jerusalem|jesse jackson|jet li|jfk|jim morrison|
  jimmy carter|jimmy fallon|jimmy page|jj lehto|joe biden|joe frazier|joel pohjanpalo|jogurtti|johanneksenkirkko|johdinauto|john cena|john kennedy|john travolta|john wayne|johnny cash|
  johnny depp|johto|jokerit|jope ruonansuu|jordania|jordanian|jos verstappen|joulupukin pajakylä|joulupukki|joulutorttu|joutsen|jugoslavia|jugoslavian|jugurtti|juha kankkunen|juha sipilä|
  juhani tamminen|julian lennon|juna-auto|juolukka|justin bieber|justin timberlake|juustokakku|jvg|jyrki katainen|jyrä|jysk|jyväskylä|jäkälä|jälkiruoka|jänis|jätkänsaari|jääkarhu|
  jäävuorisalaatti|k-rauta|kaali|kaappi|kahvakuula|kaimaani|kaisaniemi|kaiutin|kajaanin linna|kakadu|kakao|kakku|kala|kalapuikko|kalapuikot|kalastusalus|kalasääski|kalle rovanperä|kallio|
  kallion kirkko|kalmari|kambodza|kambodzan|kamerun|kamerunin|kampela|kampin kappeli|kamppi|kanahaukka|kaneli|kanerva|kani|kankkunen|kansallismuseo|kansallisooppera|kansallisteatteri|kantele|
  kanye west|kappa|kappahl|karahvi|karakali|karamelli|karhunvatukka|kari tapio|karim benzema|karitsa|karkki|karl marx|karnak|karpalo|karppi|karvarousku|karviainen|kasari|kassi|kastelholma|
  kastelholman linna|kastelukannu|kastemato|kataja|katamaraani|katana|kate middleton|kate winslet|katedraali|katkarapu|katsomo|kattokruunu|katy perry|kauha|kaulaliina|kaulin|kauluspaita|
  kauppahalli|kauris|kaurismäki|kawasaki|kebnekaise|kefrenin pyramidi|kehys|keihäs|keilailu|keilapallo|keinutuoli|keith richards|keitto|keke rosberg|kela|kelloggs|kennedy|keppi|kerimäen kirkko|
  kerma|kesäkurpitsa|kesäranta|ketjusilta|keuruun vanha kirkko|kevätkääryle|khefrenin pyramidi|khl|kick|kid rock|kiekko|kiikari|kiikarit|kikherne|kili|kilimanjaro|kilpa-auto|kimalainen|kinkku|
  kinkkupiirakka|kirgisia|kirgisian|kirkko|kirsikkatomaatti|kissakala|kissankello|kitkat|kivääri|kiwi|klarinetti|klarna|klementiini|klipsi|klm|knorr|kobe bryant|kobra|koff|koivisto|koivu|
  kojootti|kolme seppää|kondomi|kondori|kongo|kongon|kongressi|konjakki|konna|konttilaiva|kookospalmu|korea|korean|koripallo|korit|korkinavaaja|korppi|korppikotka|korvakoru|korvasieni|kosovo|
  kosovon|kotipizza|kotkansiipi|kottarainen|kovakuoriainen|kovalainen|kovalevy|kristuspatsas|kronenbourg|krookus|krysanteemi|ksylofoni|ktm|kuala lumpur|kuha|kuivausrumpu|kukkaruukku|kukko|
  kumivene|kuningas charles|kuningatar margareeta|kuningatar viktoria|kuohuviini|kuokka|kuopio|kuopion tuomiokirkko|kuormuri|kuppi|kuppikakku|kurki|kurri|kurt cobain|kuusamo|kuusela|
  kuusiston linna|kuwait|kuwaitin|kylie minogue|kynsileikkurit|kynsisakset|kynttilänjalka|kyy|kyyhky|käki|kännykkä|kärppä|kärpänen|kärry|kärryt|käsipaino|kävelykeppi|käyrätorvi|käärme|köysirata|
  laatikko|lacoste|lada|lady gaga|lahna|lahti|laine|lakana|lammas|lammassaari|lampaankääpä|lanka|lanttu|laos|laosin|lapin kulta|lapio|lapua|las vegas|lasi|laskiaispulla|laskin|laskukone|
  laskuvarjo|lasta|laturi|lauri ylönen|lautanen|lautapeli|lays|led-lamppu|lehmus|lehti|lehtikaali|lehtikuusi|leikkuupuimuri|leivos|leluauto|lemuri|lenin|lenkkimakkara|lentolaiva|lentopallo|
  lentotukialus|lepakko|leppä|lesotho|lesothon|levy|lewis hamilton|lexus|liberia|liberian|libya|libyan|liechtenstein|liechtensteinin|liesi|lihapiirakka|lihapulla|lihapullat|lihis|liiga|liima|
  liito-orava|lilja|lime|limu|limusiini|lindex|linna|linssi|linssit|linus torvalds|lipasto|lippis|lisko|litsi|logitech|lohi|lohkoperunat|loiri|lokki|london|london bridge|lonkero|lontoo|loreal|
  lossi|louvren pyramidi|lucasfilm|lukas hradecky|lumiaura|lumikko|lumilauta|lumileopardi|lumme|lunni|luotsi|lupiini|lusitania|luumu|luuta|luxor|lyhty|lyijykynä|lämpömittari|maaorava|
  maastopyörä|maasturi|macos|madagaskar|madagaskarin|made|maggie smith|magic johnson|majava|makaki|makedonia|makedonian|malawi|malawin|malcolm x|malediivien|malediivit|malesia|malesian|mali|
  malin|maljakko|mandariini|mandoliini|mangusti|manhattan bridge|mankka|mannerheimin ratsastajapatsas|mannerheimintie|manteli|marabou|marakatti|marcus grönholm|margaret thatcher|margariini|
  mariah carey|marie curie|mark zuckerberg|marmeladi|marsu|martin luther|martti ahtisaari|marvel|maserati|matkahuolto|matkalaukku|mato|matt damon|matti ja teppo|matti nykänen|matti vanhanen|
  matto|mauno koivisto|mauritania|mauritanian|mauritius|mauritiusin|maya temppeli|mclaren|medina|medvedev|mehu|mekka|mekko|melania trump|meloni|menkauren pyramidi|meri|merihevonen|merileijona|
  merinorsu|messenger|metrojuna|metso|metsäkauris|michael bay|michael douglas|michael johnson|michael jordan|michael keaton|michael phelps|michelangelo|michelle obama|mick jagger|
  mick schumacher|miekkakala|miekkavalas|miele|mies|mika myllylä|mikael forssell|mikkelin tuomiokirkko|mikko koivu|mikko rantanen|milanon tuomiokirkko|millennium bridge|minibussi|minkki|
  minna canth|mitta|mittanauha|mlb|mls|mobil|mobilepay|moldova|moldovan|monaco|monacon|monkey|monni|monorail|mont blanc|montenegro|montenegron|moottorisaha|moottorivene|mopo|mopoauto|moppi|
  mosambik|mosambikin|motogp|motorola|moulin rouge|mount blanc|mount cook|mount mckinley|mount rainier|mount st helens|mr bean|msi|muffini|muistitikku|muki|munakello|munakoiso|munkki|muovikassi|
  musiikkitalo|musta|musta pantteri|mustamakkara|mustapekka|mustatorvisieni|mustekala|mutteri|muuli|muurahaiskarhu|muuri|muusi|myanmar|myanmarin|myyrä|mäkinen|mäntyniemi|naakka|naali|naantali|
  naantalin kylpylä|nacho|nachot|nakit|nakki|nakkisämpylä|nallikari|namibia|namibian|napapiiri|nappi|narsissi|nascar|naula|nauris|neilikka|nektariini|neliapila|nelonen|nelson|neste|nestle|neula|
  neuvostoliiton|neuvostoliitto|new balance|new york|nfl|nicaragua|nicaraguan|nico rosberg|nicolas cage|niger|nigerin|niki lauda|nikola tesla|nissan|nivea|nojatuoli|nokia areena|nokian renkaat|
  nokkahuilu|nokkonen|nordea|norsunluurannikko|norsunluurannikkon|norsunluurannikon|norwegian|nosturi|nougat|novak djokovic|nukke|nuoli|nuotio|nuppineula|nurmi|nutella|nuuksio|nykänen|
  nyrkkeilysäkki|näkkileipä|näppäimistö|näsinneula|näyttö|näätä|oboe|ohra|okapi|olavi virta|oliivipuu|olivia newton-john|olvi|olympia|olympiaterminaali|olympic|oman|omanin|omega|omenamehu|
  omenapuu|ompelukone|one world trade center|oneplus|onnibus|oodi|ooppera|oopperatalo|opel|opera|opossumi|oracle|oranki|oravivuori|oreo|oriental pearl|origin|orkidea|orvokki|oslon ooppera|
  osteri|oulu|oulun tuomiokirkko|paarma|paasikivi|paavo lipponen|paavo nurmi|paavo nurmi patsas|painonnosto|paistinpannu|paita|paju|pakastin|pakettiauto|paku|palenque|palestiina|palestiinan|
  pallas|pallo|panama|panaman|panasonic|pannacotta|pannu|pannukannu|panssariauto|pantheon|pantteri|papaija|papu|papua-uusi-guinea|paraguay|paraguayn|paramount|pariisi|paris|paristo|parsa|
  pasianssi|passionhedelmä|pasteija|pasuuna|patja|patonki|patrik laine|patsas|patti smith|paul newman|paul walker|paulig|paviaani|pavut|peili|peippo|peitto|pekka rinne|pekoni|pele|pelikaani|
  pellava|penaali|pendolino|penkki|penne|pentagon|perhonen|persia|persikka|peruna|perunamuusi|perunat|perävaunu|pesto|pestoa|pesäpallo|pesäpallomaila|peter jackson|petteri orpo|petäjävesi|
  peugeot|peura|pharrell williams|philips|picasso|piccadilly circus|pieni merenneito|pieni panda|pienlentokone|pihdit|pihlajasaari|piikkisika|piippu|piirakka|piisami|pikajuna|pikkupanda|
  pilvenpiirtäjä|pinaatti|pingispallo|pinsetit|pioni|pipari|piparkakku|pipo|piraija|pirelli|pisa|pispala|pistaasi|pistaasipähkinä|pistoke|pistooli|pitaleipä|pohjois-irlannin|pohjois-irlanti|
  pohjois-korea|pohjois-korean|pohjois-makedonia|pohjois-makedonian|polkuauto|poni|pontiac|porvoo|porvoon tuomiokirkko|posti|potkulauta|powerpark|prada|prahan linna|presidentinlinna|prince|
  pringles|prinsessa diana|prinssi charles|puhelin|puhveli|puimuri|puku|pulkka|pullo|pullonavaaja|pultti|pulu|punainen|punainen panda|punainen tori|punajuuri|punapanda|punasipuli|punatulkku|
  punikkitatti|punkaharju|punkki|purjelaiva|purjo|purkka|purkki|puskutraktori|pussihiiri|puuhamaa|puukko|pyhä|python|pyyhe|pyyhekumi|pyökki|pyöriäinen|päijänne|päivänkakkara|pässi|päärynä|
  pääskynen|pölynimuri|pöytä|pöytälamppu|qatar|qatarin|qualcomm|quesadilla|quiche|raaseporin linna|radio|rafael nadal|rahka|rahtilaiva|raita|ralf schumacher|ramen|rannekoru|rantakäärme|rantanen|
  rattikelkka|rauma|rausku|ravioli|razer|red square|rei'itin|rei'itys|reichstag|relander|rembrandt|remedy|repovesi|retiisi|rieska|rihanna|riippuliidin|riksa|ringo starr|risto ryti|
  robbie williams|robert de niro|robin|robin williams|rockefeller center|rockstar|rocky marciano|rolls|rolls-royce|roman eremenko|rommi|ronaldinho|ronaldo nazario|rooma|rosberg|roska-auto|rotta|
  rouskut|rovio|ruanda|ruandan|ruiskaunokki|ruislimppu|ruka|rummut|rumpu|ruohonleikkuri|ruotsinlaiva|rupikonna|rusakko|rusetti|rusina|ruskeasanta|ruukku|ruusukaali|ruutana|ruutu|ruuvi|ryanair|
  ryhävalas|s-pankki|saab|saana|saarinen|saarni|sacre coeur|safari|saha|sahanterä|saimaa|saippua|sakaali|saksanhirvi|saksanpähkinä|saku koivu|salaatti|salamanteri|salami|salibandy|
  salibandymaila|salkku|sam smith|sambia|sambian|sami hyypiä|sammal|samoa|samoan|samppanja|samuel l jackson|san francisco|san marino|san marinon|sandels|sanko|sanomalehti|santa claus village|
  sapeli|sashimi|sateenvarjo|satelliitti|satsuma|saukko|sauvasekoitin|savonlinna|savonlinnan tuomiokirkko|savuke|scan burger|scania|schönbrunn|sean lennon|seat|seattle|sebastian vettel|sega|
  seiko|selleri|sello|senegal|senegalin|serval|servali|setri|seurasaari|seychellien|seychellit|shampoo|shanghai tower|sharp|sibelius museo|sibeliustalo|siemens|sieni|sierra leone|sierra leonen|
  sigmund freud|signal|siideri|siika|siirappi|sikari|sikstuksen kappeli|silakka|silja line|sillanpää|silli|silta|simpukka|singapore|singaporen|sininen moskeija|sinivuokko|sipsi|sipsit|sipuli|
  sirkka|sitra|sitruuna|skandinavia|skoda|skotlannin|skotlanti|skype|slack|slovenia|slovenian|snapchat|snooker|sodankylän vanha kirkko|sokos|somalia|somalian|sonni|sopuli|sormus|sotalaiva|
  soundcloud|soutuvene|spede pasanen|sprite|squash-pallo|sri lanka|sri lankan|st1|stalin|starbucks|stella artois|stereot|steve ballmer|steve harvey|steve martin|steve wozniak|stockmann|
  ståhlberg|sudan|sudanin|sudenkorento|suihku|suihkukone|sukat|sukellusvene|sulkapallomaila|suomenlahti|suopursu|supi|supikoira|suppilovahvero|supreme|surikaatti|suriname|surinamen|
  suurennuslasi|suzanne innes-stubb|svinhufvud|swatch|swazimaa|swazimaan|switch|sydney|sydneyn silta|symbaali|syntetisaattori|sypressi|syreeni|sytytin|syyria|syyrian|sähköauto|sähköjuna|
  sähköpotkulauta|säiliöauto|särki|särkänniemi|säyne|t-paita|taateli|tabletti|taco bell|tadzikistan|tadzikistanin|tagliatelle|tahko|taidehalli|taimen|taipei 101|taistelulaiva|taiwan|taiwanin|
  takka|takki|talikko|talitiainen|tallink|taltta|talvipalatsi|tamminiemi|tammisaari|tampere|tampere-talo|tampereen rautatieasema|tandem|tankkeri|tansania|tansanian|tapiiri|tapio rautavaara|
  tarantella|tarja halonen|tarja turunen|tarra|taskukello|taskurapu|tasmanian|taulu|taunus|tavarajuna|teboil|teepannu|teeri|tehosekoitin|teippi|telegram|telia|telkkä|temppeli|tempura|
  tennismaila|tequila|termometri|termos|termospullo|tero pitkämäki|texaco|thomas edison|threads|tiainen|tidal|tiekarhu|tietokone|tiimalasi|tiira|tikari|tikkari|tila-auto|tim cook|tippaleipä|
  tipu|tissot|tivoli|toblerone|tofu|togo|togon|tokmanni|tokyo torni|tokyo tower|tom brady|tom hanks|tom hardy|tom holland|tommi mäkinen|tommy hilfiger|tonga|tongan|tonnikala|tony blair|topkapi|
  torakka|torni|toronto|tortilla|torvalds|torvi|toshiba|toukka|tower of london|trafalgar square|trinidad|trinidadin|triumph|troija|trolli|trukki|tsad|tsadin|tuborg|tuhatjalkainen|tuhkakuppi|
  tuholainen|tulitikku|tulostin|tunisia|tunisian|tuomas holopainen|tuomi|tupac|tupakka|turkmenistan|turkmenistanin|turku|tursas|turska|turun rautatieasema|tuuba|tuukka rask|tykki|tyyny|
  täytekakku|tölkki|ubisoft|ubuntu|uganda|ugandan|ukonsieni|ukulele|ulmin tuomiokirkko|ulpukka|umbro|under armour|undulaatti|unikko|universal|ups|urheiluauto|uruguay|uruguayn|urut|usb-tikku|
  uspenski|uspenskin katedraali|uuni|uzbekistan|uzbekistanin|vaahterasiirappi|vaaka|vaalea|vadelma|vahvistin|valas|valio|valko-venäjä|valko-venäjän|valkokärpässieni|valkovuokko|valtiopäivätalo|
  valve|vanha auto|vanhankaupunginkoski|vanukas|varaani|variksenmarja|varis|varjoliidin|varpunen|varsa|varsijousi|vasikka|vatikaani|vatikaanin|vatkain|vaunut|vene|veneen|venetsia|venezuela|
  venezuelan|venus williams|verho|verkkokauppa|versace|vesa-matti loiri|vesi|vesijetti|vesikko|vesimeloni|vesipuisto|vesiskootteri|vesitaso|vespa|vesuvius|vetoketju|viaplay|victorian putoukset|
  videokamera|vihannes|vihko|viikinkilaiva|viikuna|viila|viili|viina|viineri|viipurin linna|viiriäinen|viivain|viking line|vikunja|ville valo|villikissa|vimeo|vin diesel|vinyyli|virta|vivaldi|
  vodka|voi|voikukka|voitatti|vompatti|vuori|vyö|vyötiäinen|väinö linna|wales|walesin|wallabi|wayne newton|wayne rooney|wendys|whitney houston|wiener|wii|will ferrell|willie nelson|willis tower|
  windsorin linna|wokki|world trade center|wrangler|wrc|xiaomi|yellowstone|yksiraiteinen|ylläs|yoko ono|zeppeliini|ziggy marley|zimbabwe|zimbabwen|äiti teresa|ämpäri|äyriäinen`.split(/\s*\|\s*/),
  sanat: `aamiainen aatto agenttina ahkeria aila ainainen aineet ainoa ainoaa aito aitoja akat akka akut akuutti alettu alitti alle alta alto american americans americas ample ankarat ankaria ankea 
  annas annat annettava annettavaa annettavan anon antelias antia anttila apinat apollo arin arka arkinen arven asetti asta asuneet asuvilla aterian attila auki aukko aukot aura austria 
  austrian auta automaatit automaatti barin barley barton basilika bates bernstein biisi blaming blogi bollywood calle cannon canton canyon capital capitalism cello channel chapel chaplain 
  charley coffee colossal concede conclude conserve convert converted converter converts covers dates debra dekkari demari dieetti diili discard dokkari dokkarin edustusta eipä eivät ekana 
  elegantti elementti elias elina elivät eliza ellis eloisa elsa elves elävältä empress enkä eppu epstein erilainen erilaiset erkka erkkilä esineet esko essi esti etikka etsineet etuna etäältä 
  eukko everett express fatty fleming foods formaatti framing games garner gases geologian georgen glorian goods gotlannin haarat haava hacking haha haiman hakala hakanen hakeminen haki 
  hakkerit hakkuiden hakulinen haley halki hamaan hamburg hampuri hanat hankala hanki hankki harha harkiten harkitsi harmaan harmonia harmoniaa hartley harva harvey hates haukat haukku hauska 
  hauskat hauta haven hayley heikkilä heikkilän heikkinen heillä heinonen heinosen helkkarin hell hello hellästi helmut henkeen henkien henkinen henkkarit heppu here hetkinen hetkonen hiekka 
  hiili hiipi hikinen hilda hilma himaan himanen hirsi hirvee hirveä hitti hoida hokkanen huimaan hungarian huoli huomen huppari hurley huuhaa huuhaata huulilla huuma huusi hyvönen häirikkö 
  häiritsi häkki häkkiin hälle hällä hänninen härkönen härski ihanalta ihanin iikka iina iitti ikinä ikävältä ikävästä ilja illat india indian intend intends interest interests intoa intra 
  inverse irja iron isketty iski islamiin islamin islandin isompana issa isäksi isännän itsekin iäkkäät iäksi iästä jahka jakavan jaksa jaksan jakson jarin jatka jatkopaikka jengien jengit 
  jeniä jeopardy jokia joksi jonka jotka jouluksi joulukuu joulukuun joulukuuta jouni junttila jussi juuso jäivät jämäkkä jännittävä jätit jätti jättivät jääkiekkoilija jääkäri jääpallo kaada 
  kaapeli kaappaa kaarina kaava kahvilat kaija kaikissa kaikkina kaikkonen kaila kaipa kaistan kaiva kaivat kakarat kakka kakkonen kakkosen kakkuja kaksi kaksikon kaksonen kalaa kalat kalkkia 
  kalla kalle kallo kaloja kalpa kalua kama kamaa kamat kanaa kanava kanavan kannattaa kannattaja kannattava kannattavaa kannattavan kannattavat kannattavia kannatti kannatus kannustava 
  kansalaiset kanssani kanssasi kantilta kantti kanttia kara karin karja karkotti karu karua kaskinen kassa kasvaneet kasvatti kasvi katja katsoneet kattavat katti kauaa kauhu kaukainen 
  kaukonen kaula kauniainen kauppa kausi kautta kehut keikan keikka keikkojen keksineet kelpo kemia kemian kenkiä kenttiä kentän kentät kerroksen kerttu keski keskinen kesti kesto ketju ketjut 
  ketkä ketonen kiero kiersivät kiima kiira kiitä kiitän kikka kilo kimpassa kipinä kipinän kira kireä kirjeet kirka kisaa kisat kisko kitka kittilä kittilän kivet kivi klubia koetti koettu 
  koita koitti kokkonen kokkosen kokoukset kola kolmio kolumni kolumnin kolumnit komeasti kommari kompakti kompastui konkari konkarit konsuli kontti kookas kopla koria korkeana korkki korot 
  korotti koska kosketti kossu kota kotelo kotia kotiinsa kotio kotkassa kotoa kotti koura kranaatti krapula kriisi kristian kuala kuitti kuivilla kukkanen kukkonen kultti kulutti kumpa kunkku 
  kuola kuolan kuoli kuosi kurikka kurissa kurja kurttila kusi kuula kuulan kuulet kuuli kuuma kuuman kuuta kuvilla kylttiä kyniä kysyneet kähkönen kämpässä käpylä kärpissä kärpistä kärsineen 
  kärsineet kärsivät käsien käsite käsitteet käsitti kätilö kätilöt käveli kävelit kävi käyneet käypä käyrä käytettävä käyttivät kääriä laaja laakkonen laatta laella lafka laiha laila laina 
  lainat laineet lait laita laitat lajit lakia lakko lakot lama lamaa lammi lankinen lappu laput laskut last lasti lataa lattia lattian lattiat latva laukka laukut lauma laura lauta lautaa lava 
  lavalta lavat leia leikkasi leikkuri leila leima leinon leivonta lelut lemppari lenkkiä lennän lentoon leonard leonardo leonessa letku lewis liikanen liina liitti liivi likka limainen limbo 
  linked linkin linkkien lisa litrainen logot lokka lori luennon luettu luettua luettuaan luettuani luettuna luetut lukio lukiot lukkari luola luolan luot lutka luukku luulit luusto luvuilla 
  lämpö länttä läpät läskit löivät maailmansota maalta maata maatilat macbook macin mahda maija maikki mailta main maisa maita makaavat makkonen maksa maksamat maksan maksavat malja maljan 
  malmi mandy manila manin manly many mara maran margaret margin market markin maroon marsin marssi marta martin marty marvin marxin maryn maski massit mata mates matikka matin matka matti 
  mattila mattilan maxin maya mccarthy meikki meikän meitsi melkonen mennyt menty meriläinen merkkien messu michaelin michel michele michelle micro mielin miikka miina mikaelin miki mikkelin 
  mikko mikkonen miko mikon miksi mila miljardi miljardia miljardin miljardit milla miltä mimmi mirja miro missa missi missit mitalia mitchellin mittari mokia monopolia monty moods muisteli 
  muistin mukaani mukainen mukaiset muksu mulla mullat multa mummi muru musiikit musiikki musiikkia mustilla mustissa mustista mutkat muukalainen muuriin muurilla muurin muurit muusikon muutti 
  mäellä mäkin mäntän määrin määritä määrä määrälle määrällä määrät määtän mökki naama nahka naimaan naivat napolin narkkari nasta nauha naura neal niinä niitti niittää nikki nixon nokka nopea 
  nopeat nora norma norman nousi nousu nousut nussi näille näitä näköinen nätit nätti näytä nörtit nörtti olennon omalta omana omina opasta orja orjan osaksi osama oskari otava paeta pahinta 
  pahvi paidat paikat paikkana paikkani paikkasi paikkojen painat paineet paino paistaa pakarat pakasta pakastaa paketti pakka pakkanen pakki pakosta pakostakin palauta palaute palautuu 
  palaveri palikat pallot palsta palstan paluu palveli pankista pankki pankkien panna pano paola papal pardon parikan parikka parin parkkinen parkkonen parta partion paska paskiainen pata 
  patistaa patron patrons patti patton patty paukku pehkonen pekka pekonen pelkkien pelkkä pelkkänä pelkonen pello pellot pelätty penkit penkkiin penttilä peppi peppu persu perä pesi pesti 
  pestin pestä pesun petin petoja petä piazza pihi piina piiri pikkarit pila pilko pillit pilvet pilvi pino pipsa pirkkala pirun pissa pistein pistä pistän pitaa pitikö pitkä pitkänen pito 
  pitoa pitä pitäjä pitäs plantation poikana poirot poistan pokkaa pokkana polo poltto pomot porkkalan porras portaali portaalin portit porton portti porukan porukat porukka porukkaa porukkaan 
  porvarit potin prima pubin puheilla puhki puilla puki pukin pula pulaa pullot pullukka pulma puoli puolikas puolilla puolueet puolusta puolustat purin purki purkin puski pussi pussit putki 
  puukolla puulla puuta päistä päivillä päivä päivät pätkä pääkallo pääkkönen päällä päässäni päässäsi päästä päätä päätön rachelin rahkonen raiskaa raiskasi raiskata raiskaus rajut rakastan 
  rakkaat rambo rankan rankat rankka ranskalle rant rates rauta ravit reaktori reikä rekkojen relevantti rennon retro revi riikonen riina rikki rikkoen riski romaaniin romaanin romaanit romain 
  rulla runkkari rupla ruudut ruuhkaa ryhmä räppäri rätti saama saamarin saannin saapuvat saisi saivat sakari sakea salainen salaiset salsa samainen sananen sanat sandy sannin sanominen sanon 
  sasi satsi saukkonen sauva savut scoop seam sekin seksi selena sell senaattori sera seura shall shift shokki siinä siipi siiri siksi silja silla sillat sinisessä siperian siren smell soiva 
  somen soppa soppari sora soraa sorta spell stadiin stadin station stem stora stream studion subset sulaa sulla sunset suola suolaa suolan suolen suoli suora suosi supermarket supermarkets 
  suurilla swell synnyit säkki säkä tahoa tahra tahti taidon taika taikka taimi taipuu taisi taisin taisit taito taivaan taivalta taka takainen takasi takit takoi taktinen tami tampa 
  tamperelainen tamperelaiset tango tanskalaisen tanskalaiset tapani tarkin tarkistan tarkkana tarkki tarton tasapeli taskinen tason tatli tauti tavalla tavallaan tavasta tavata team tekin tela 
  televised teorian tepsi tessa testi testin tiili tiina tikissä tilkka timantit timantti tiukka toikka tolppaan tommi toppari toppi torilla torppa totti traitor traitors tuhka tukka tukkani 
  tukki tuli tulit tulivuori tulkin tulkki tulla tulli tunnettava tuokin tupla turin turvin tuskin tutkin tutti tuuli tuurilla tytti tytön työn työtä tädit tälle tältä tämähän tänä tästä täysi 
  täytenä täytti täältä törkeänä uikkarit uintia ukki ukko ukot ulla uudet uusi uusilla uusitalo vaahtoa vaara vaiva vaivat vakka valakari valle valvo vankka vasta vauva vehviläinen veisi 
  veivät veren veron vetäjä vien viinan viinistä viisi viitsi viittasi viivi villa villit vilma viran vissi vitamin vitsi vitsin vuodet vuoret vuosi vuoti välineet vältä värin västra väsyneet 
  väsätä vääpeli wagner wanda warmer werner westin while widows willis witch words yates ykkönen yksikön ylitti ystävältä äiskä ääliö`.split(/\s+/)
};
