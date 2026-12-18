/* Joma: kuvallinen baaripöytä kaikkiin peleihin (Ilari 2026-12-18). Rakennettu: tyokalut/yhteiset/build_baari.py – älä muokkaa käsin. */
if (!globalThis.BiisiSeats) {
/* Baari/juomat.js */
// Stem, caption, scale, baseline fraction.
globalThis.JuomaData = [
  ["15-Greippilonkero","Greippilonkero",1.08,0.0175],
  ["16-Viski","Viski",0.77,0.0399],
  ["17-Whiskey-Sour","Whiskey Sour",0.8,0.0463],
  ["18-Tumma-rommi","Tumma rommi",0.82,0.059],
  ["19-Cuba-Libre","Cuba Libre",1.07,0.0303],
  ["20-Mojito","Mojito",1.13,0.0199],
  ["21-Gini","Gini",0.78,0.0335],
  ["22-Gin-Tonic","Gin & Tonic",1.2,0.0215],
  ["23-Negroni","Negroni",0.78,0.0694],
  ["24-Salmari","Salmari",0.52,0.0885],
  ["25-Omenasiideri","Omenasiideri",1.06,0.0175],
  ["26-Kossuvissy","Kossuvissy",0.99,0.0144],
  ["27-Jallukola","Jallukola",0.91,0.0343],
  ["28-Minttukaakao","Minttukaakao",0.96,0.0255],
  ["29-Lakkalikööri","Lakkalikööri",0.68,0.0447],
  ["30-Valkovenäläinen","Valkovenäläinen",0.79,0.0431],
  ["31-Spritz","Aperol Spritz",1.22,0.0215],
  ["32-Margarita","Margarita",0.98,0.0223],
  ["33-Espresso-Martini","Espresso Martini",1.02,0.0263],
  ["34-Glögi","Glögi",0.85,0.0207],
  ["35-Koskenkorva","Koskenkorva",0.58,0.0439],
  ["36-IPA","IPA",1.08,0.0263],
  ["37-NEIPA","NEIPA",1.14,0.0207],
  ["38-Tequila","Tequila",0.72,0.0566],
  ["39-Tequila-Sunrise","Tequila Sunrise",1.24,0.0167],
  ["40-West-Coast-IPA","West Coast IPA",1.16,0.0359],
  ["41-DIPA","DIPA",1.13,0.0247],
  ["42-TIPA","TIPA",1.02,0.0263],
  ["43-Punaviini","Punaviini",1.21,0.0486],
  ["44-Valkoviini","Valkoviini",1.22,0.0518],
  ["45-Kilju","Kilju",0.9,0.0183],
  ["46-Konjakki","Konjakki",0.84,0.0638],
  ["47-Konjakki-Kola","Konjakkikola",0.87,0.0463],
  ["48-Konjakki-Fanta","Konjakki + Fanta",0.87,0.0343],
  ["49-Konjakki-Sprite","Konjakki + Sprite",0.87,0.0247],
  ["50-Viski-Kola","Viskikola",0.82,0.0518],
  ["51-Viski-Fanta","Viski + Fanta",0.82,0.0455],
  ["52-Viski-Sprite","Viski + Sprite",0.82,0.0654],
  ["53-Rommi-Kola","Rommikola",1.18,0.0295],
  ["54-Rommi-Fanta","Rommi + Fanta",1.18,0.0263],
  ["55-Rommi-Sprite","Rommi + Sprite",1.18,0.0423],
  ["56-Gini-Kola","Ginikola",1.14,0.0327],
  ["57-Gini-Fanta","Gini + Fanta",1.14,0.0367],
  ["58-Gini-Sprite","Gini + Sprite",1.14,0.0351],
  ["59-Kossu-Kola","Kossukola",1.04,0.0399],
  ["60-Kossu-Fanta","Kossu + Fanta",1.04,0.0303],
  ["61-Kossu-Sprite","Kossu + Sprite",1.04,0.0391],
  ["62-Tequila-Kola","Tequilakola",0.94,0.0319],
  ["63-Tequila-Fanta","Tequila + Fanta",0.94,0.0383],
  ["64-Tequila-Sprite","Tequila + Sprite",0.94,0.0407],
  ["65-Päärynäsiideri","Päärynäsiideri",1.02,0.0175],
  ["66-Marjasiideri","Marjasiideri",1.09,0.0191],
  ["67-Vesi","Vesi",0.89,0.0606],
  ["68-Kahvi","Kahvi",0.7,0.0784],
  ["69-Tee","Tee",0.81,0.0646],
  ["70-Maito","Maito",0.94,0.0638],
  ["71-Kola","Kola",1.06,0.0159],
  ["72-Appelsiinimehu","Appelsiinimehu",0.96,0.0231],
  ["73-Energiajuoma","Energiajuoma",1.03,0.0247],
  ["74-Marjasmoothie","Marjasmoothie",1.1,0.0319]
];
/* Baari/tagit.js */
// Edit these visual aliases or add more. Each number is the prefix of a drink file.
globalThis.JuomaTags = {
  3: {"category":"Oluet","tags":["olut","bisse","birra","kalja","oluet","kaljat","oluita","kaljoja","kaljan","oluen","olusia","keppana","keskiolut","keppis","bisseä","olutta","kaljaa","bira","huurteinen","vaalea","kolmonen","kolmosolut","kolmoskalja","nelonen","nelosolut","neloskalja","täysolut","vahva olut","tölkkiolut","hanaolut","hanalager","tuoppi","pint","pintti","pieni tuoppi","iso tuoppi","saunaolut","saunakalja","alkoholiton olut","nollaolut","gluteeniton olut","lager","light lager","golden lager","pale lager","helles","pils","pilsner","pilsener","pilsu","pilssi","kellerbier","kukko","karhu","karjala","koff","lapin kulta","lappari","sandels","santtu","olvi","auran olut","aura","lahden sininen","lahden erikoinen","keisari","saku","a le coq","tuborg","carlsberg","bud","karhu iii","kepari","tölkki karhua","mexican lager","asahi super dry","birra moretti","lagerolut","olutta kiitos","heineken","corona extra","modelo","kronenbourg","peroni","budweiser","stella artois","bud light","estrella","asahi","sapporo","tsingtao","becks","beer","bier","öl","ljus öl","cerveza","bière","øl","olut 0.0","radler","shandy","ginger beer","inkivääriolut","kotikalja","sahti","mallasjuoma","malt beer","🍻","🍺"]},
  4: {"category":"Shotit","tags":["punainen shotti","punashotti","marjanapsu","cosmopolitan","cosmo","karpaloshotti","vadelmashotti","puolukkashotti","mustikkashotti","mansikkashotti","red shot","berry shot","cranberry shot","hottis","fisu","fishermans friend","kalashotti","pasunetti","tequilapaukku punainen","kirsikkalikööri","puolukkalikööri","karpalolikööri","vadelmalikööri","campari shot","sourz raspberry","hot shot punainen"]},
  5: {"category":"Oluet","tags":["tumma","tumma tuoppi","musta olut","tumma lager","stout","dry stout","milk stout","coffee stout","imperial stout","pastry stout","oatmeal stout","guinness","porter","portteri","baltic porter","baltic porter olut","koff porter","dark beer","dark lager","irish stout","schwarzbier","dunkel","dunkelbier","brown ale","bock","doppelbock","mörk öl","black ipa"]},
  6: {"category":"Shotit","tags":["sinishotti","sininen enkeli","sininen kossu","sininen vodka","mustikkasnapsi","blue shot","blueberry shot","blue curaçao","blue lagoon","blue hawaii","sininen laguuni","smurffi shotti","turkinpippuri sininen"]},
  7: {"category":"Shotit","tags":["limetti","lime shotti","limenapsu","lime shot","lime sourz","hapan shotti","sourz apple","omena sourz","omenashotti","limoncello","sitruunashotti","lemon drop","lemon drop shot","kamikaze","caipirinha","caipiroska","gimlet"]},
  8: {"category":"Oluet","tags":["vehnä","vehnis","vehnäkalja","vehnäbisse","weizen","weissbier","weiss","hefeweizen","vehnäoluen","belgian wit","hefe","dunkelweizen","weißbier","weizenbier","wit","witbier","blanche","wheat beer","wheat ale","belgian white","white beer","paulaner","erdinger","hoegaarden","franziskaner","karhu vehnä","vehnäolutta","veteöl"]},
  9: {"category":"Väkevät","tags":["viski jäillä","viski jäiden kanssa","viski jäällä","viski jääpaloilla","bourbon jäillä","whiskey on the rocks","whisky on ice","whiskey with ice","on the rocks","scotch rocks","whisky rocks","old fashioned","godfather","rusty nail","manhattan","sazerac","black russian","mustaryssä"]},
  10: {"category":"Shotit","tags":["kerrospaukku","kerros shotti","kerrossnapsi","b52","b 53","b 54","layered shot","baby guinness","hot shot","galliano hot shot","tuplakerros","irish flag","baileys shotti","aivoverenvuoto"]},
  11: {"category":"Virvoitusjuomat","tags":["karpalolimonadi","karpalolimsa","karpalomehu","puolukkamehu","punainen mehu","vadelmamehu","viinimarjamehu","mustaherukkamehu","mustikkamehu","marjamehu","mansikkamehu","kirsikkamehu","punaherukkamehu","granaattiomenamehu","rypälemehu","sekamehu","mehukatti","pillimehu","trip","marjaliemi","herukkamehu","cranberry juice","cranberry soda","berry juice","raspberry soda","lingonberry juice","tranbärsjuice","saft","mehukeitto","marjakeitto","mustikkakeitto","vadelmalimu","muumilimu","smurffilimu","smurffilimsa","smurffi","pommac punainen","grenadiini","shirley temple","verigreippimehu","punainen booli","holiton booli","tomaattimehu","bloody mary","clover club","singapore sling","karpalovodka","kossukarpalo","vodka cranberry","rose lemonade"]},
  12: {"category":"Shotit","tags":["minttushotti","minttusnapsi","minttu","piparminttu","minttuviina","piparminttulikööri","vihreä shotti","green shot","mint shot","minttu peppermint","minttu ice","minttu black","absintti","absinthe","chartreuse","melonilikööri","midori","sammakko"]},
  15: {"category":"Lonkerot","tags":["lonkero","lonkkerro","lonkkero","lonks","lonkero greippi","lonkkulasi","lonkeero","lonkeroo","lonkeroa","lonkku","lonkkuu","lonku","lonksu","lonkski","lonkeroinen","lonkeri","lonero","lonker","harmaa","harmaa juoma","harmaata","ginilonkero","pinkki lonkero","mustikkalonkero","keltainen lonkero","valkoinen lonkero","gin grape","greippi original","olvi gin grapefruit","sandels long drink","harmaa lonkero","lonqu","long drink","gin long drink","gin grapefruit","grape long drink","original long drink","original","hartwall original long drink","hartwall lonkero","hartwall original","hartwall gin","hartsu","olvi lonkero","aito lonkero","gin lonkero","greippi","greippilimsa","greippimehu","grape","greippi lonkku","greippilimu","karpalolonkero","ananaskero","ananaslonkero","mangolonkero","gin greippi","hard seltzer","seltzer","brandy long drink","finnish long drink","pomelo","grapefruit soda","grapefruit juice"]},
  16: {"category":"Väkevät","tags":["viskiä","viski raakana","viski ilman jäitä","visku","whisky","whiskey","whiski","whiskey neat","whisky straight","uiski","bourbon","scotch","rye","rye whiskey","ruisviski","savuviski","mallasviski","single malt","blended whisky","irish whiskey","tennessee whiskey","japanilainen viski","jameson","jami","jim beam","makers mark","jack daniels","jack","jd","jack daniel","johnnie walker","johnny walker","black label","red label","chivas","chivas regal","ballantines","glengoyne","glenfiddich","glenlivet","macallan","laphroaig","lagavulin","ardbeg","talisker","highland park","bushmills","wild turkey","woodford reserve","fireball","hunajaviski","kyro malt","teerenpeli viski","🥃"]},
  17: {"category":"Cocktailit","tags":["whisky sour","viskisour","viski sour","bourbon sour","boston sour","new york sour","pisco sour","amaretto sour","sour","gin sour","rommi sour","tequila sour","disaronno sour","keltuainen sour"]},
  18: {"category":"Väkevät","tags":["rommi","rommia","romppu","rommi raakana","vaalea rommi","valkoinen rommi","kultainen rommi","maustettu rommi","merimiesrommi","rum","rhum","ron","dark rum","light rum","white rum","black rum","spiced rum","gold rum","añejo","plantation","planteray","bacardi","bacardi carta blanca","havana club","kapteeni","kapu","capu","captain morgan","captain morgan spiced","kraken","diplomatico","zacapa","barcelo","st rosa","malibu","kookosrommi","stroh","cachaça","overproof rum"]},
  19: {"category":"Cocktailit","tags":["kuuba libre","cuba libre","cubalibre","kuubalibre","libre","rommikola limellä","rommikola limetillä","rum coke lime","rum and coke with lime","ron con cola y lima","cuba limón"]},
  20: {"category":"Cocktailit","tags":["mohito","moijito","mojitto","mojitoo","klassinen mojito","virgin mojito","mansikkamojito","vadelmamojito","passionmojito","raspberry mojito","mint julep","southside","hugo","hugo spritz","alkoholiton mojito","no jito","nojito","minttulimonadi","minttulime","mocktail"]},
  21: {"category":"Väkevät","tags":["gin","giniä","gin raakana","kuiva gini","helsinki dry gin","helsinki gin","dry gin","london dry gin","sloe gin","pink gin","džinni","dzinni","katajanmarjaviina","napue","kyro","kyro gin","kyrö napue","bombay sapphire","bombay","tanqueray","beefeater","gordons","hendricks","monkey 47","roku gin","martini","dry martini","dirty martini","gin martini","vodka martini","vermutti","vermouth"]},
  22: {"category":"Cocktailit","tags":["gin tonic","gin and tonic","gini tonic","gini ja tonic","gin toonic","gt","g&t","g n t","gtee","gee tee","gin tonikki","gin tonicia","gin tonic kurkulla","gin ja schweppes","gin fizz drinkki","napue tonic","gin fizz","tom collins","john collins","ramos gin fizz","gin soda","gin sour fizz","gin basil smash","pink gin tonic","alkoholiton gt"]},
  23: {"category":"Cocktailit","tags":["negroni","negroni sbagliato","campari","americano cocktail","boulevardier","garibaldi","campari orange","aperitivo","katkero drinkki","rosso","bitter orange"]},
  24: {"category":"Shotit","tags":["salmari","salmiakki","salmiakkikossu","salmikossu","salmiakkiviina","salmiakkilikööri","salmiakki koskenkorva","lakushotti","lakritsishotti","lakritsilikööri","laku","turkinpippuri","turkish pepper","salmiak","salty licorice","salmiakki shot","musta shotti","mustashotti","jägermeister","jäger","jäykkä","jekku","jekkushotti","fernet branca","yrttilikööri","unicum","underberg"]},
  25: {"category":"Siiderit","tags":["siideri","siideriä","sidukka","sidu","sidukkaa","siidu","siddu","siider","sider","cider","apple cider","hard cider","dry cider","dry apple","omena","omena siideri","omenasidukka","omppusiideri","omppusidukka","omppusidu","omenasidu","omenacider","omena cider","kuiva siideri","kuiva omena","kuiva omenasiideri","kuiva sidukka","äppelcider","strongbow","somersby","upcider","golden cap","crowmoor","crowmoor dry apple","happy joe","happy joe dry apple","angry orchard","magners","bulmers","kopparberg","rekorderlig","cidre","omenaviini"]},
  26: {"category":"Cocktailit","tags":["kossuvichy","kossuvissi","kossuvissyä","kossu ja vissy","koskenkorva vichy","kossusooda","kossu soda","kossu kivennäisvesi","vodka soda","vodka sooda","vodka vissy","vodka vichy","vodka lime soda","vodka tonic","viinavissy","viina vissyllä","skinny bitch","kossuvesi","moscow mule","moskovan muuli","ranch water","hard soda"]},
  27: {"category":"Sekoitukset","tags":["jallu kola","jallucola","long island iced tea","long island ice tea","jägercola","jekkukola","jägerbomb","jäger bomb","jekkupommi","jägermeister red bull","jägermeister cola","jägermeister ja cola","long island","cuba libre ilman limeä","jekku ja kokis","jekku kola","jallukokis","jallu coke","jallu pepsi","jallu kolalla","jaloviina kola","jaloviina kolalla","brandy cut cola","jaloviina ja cola","jallu cocis","jallu ja kokis","jallu ja kola","jaloviina ja kolaa","jallukolalla"]},
  28: {"category":"Kuumat juomat","tags":["minttu kaakao","minttukaakaota","minttusuklaa","mint chocolate","mint cocoa","kaakao","kuuma kaakao","kaakaota","kuumaa kaakaota","hot choc","kermakaakao","vaahtokarkkikaakao","kuuma suklaa","hot chocolate","hot cocoa","kakao","cocoa","chocolat chaud","oboy","kaakaojuoma","lumumba","rommikaakao","baileys kaakao","kaakao mintulla","kaakao kermavaahdolla","irish coffee","irkku kahvi","baileys coffee","lumikenttien kutsu"]},
  29: {"category":"Väkevät","tags":["lakkalikööri","hillalikööri","lakka","lakka likööri","cloudberry","cloudberry liqueur","lapponia","likööri","liqueur","hunajalikööri","appelsiinilikööri","amaretto","galliano","triple sec","cointreau","grand marnier","calvados","disaronno","drambuie","licor 43","vaniljalikööri","mesimarjalikööri","mustikkalikööri"]},
  30: {"category":"Cocktailit","tags":["valkovenäläinen","valkovenalainen","valkoinen venäläinen","valkovenkku","white russian","white russia","maitodrinkki","baileys","baileys jäillä","irish cream","kermalikööri","amarula","kahlua maito","piña colada","virgin colada","coco loco","malibu maito","pina colada","coconut cocktail","mudslide","brandy alexander","grasshopper","lumipallo","lassi drinkki"]},
  31: {"category":"Cocktailit","tags":["aperol","spritz","sprits","aperoli","aperol spritsi","aperol spritz","campari spritz","limoncello spritz","veneziano","bellini","mimosa","rossini","venetsialainen","passion spritz","orange spritz","spritzer","aperol sour"]},
  32: {"category":"Cocktailit","tags":["margarita","margariitta","marguerita","frozen margarita","tommy's margarita","spicy margarita","klassinen margarita","mezcal margarita","daiquiri","daiquiri lime","frozen daiquiri","sidecar","last word","aviation","french 75","lemon drop martini","pornstar martini"]},
  33: {"category":"Cocktailit","tags":["espresso martini","espressomartini","expresso martini","kahvimartini","kahvidrinkki","coffee martini","kahlua","kahvilikööri","tia maria","coffee cocktail","espressotini","espresso vodka","cold brew martini"]},
  34: {"category":"Kuumat juomat","tags":["glögiä","glogi","glogg","glögg","jouluglögi","marjaglögi","punaglögi","vaalea glögi","kuuma glögi","alkoholiton glögi","joulumausteinen mehu","glögi kossulla","glögia","punaviiniglögi","alkoholiton glögi","glogi 0.0","glögii","glökiä","glöki","terästetty glögi","blossa","glühwein","mulled wine","mulled cider","vin chaud","gløgg","mausteviini","hehkuviini","kuuma mehu","kuuma marjamehu","kuuma mustaherukkamehu","kuuma rommi","grog","hot toddy","totit","toti"]},
  35: {"category":"Shotit","tags":["koskenkorva viina","kossu","kossua","koskenkorvaa","koskenkorva shot","kossushotti","kossu raakana","kosanderi","koskenlaskija viina","koskenkorva 38","korva","kossupaukku","vodka","vodkaa","votka","wodka","vodka shot","viina","viinaa","kirkas","kirkkaita","snapsia","schnaps","kirkasta","kirkas viina","tiukka","viinashotti","suomalaista viinaa","kossuvodka","leijona","kossusnapsi","leijonaviinaa","marskin ryyppy","raakana","leijona viina","suomi viina","finlandia","absolut","smirnoff","grey goose","stolichnaya","polugar","akvaviitti","aquavit","ouzo","grappa","sambuca","soju","sake","pontikka","pirtu","snapsi","snaps","schnapps","shotti","shot","ryyppy","paukku","terävä"]},
  36: {"category":"Oluet","tags":["ipa","ipaa","ipa olut","ipa beer","india pale ale","india ale","session ipa","american ipa","english ipa","red ipa","cold ipa","sour ipa","brut ipa","milkshake ipa","rye ipa","belgian ipa","ipanen","hoppy ale","apa","american pale ale","pale ale","ale","amber ale","sour beer","hapanolut","fruit sour","saison","gose","lambic","belgiolut","tripel","karhu ipa","olvi ipa","bisse ipa","punk ipa","brewdog","craft beer","pienpanimo-olut"]},
  37: {"category":"Oluet","tags":["neipa","ne ipa","neipaa","new england ipa","new england india pale ale","hazy ipa","hazy pale ale","hazy","hazy ale","samea ipa","sumea ipa","sumuipa","mehuipa","east coast ipa","juicy ipa","ddh neipa","session neipa","fruit ipa","mango ipa","humalamehu"]},
  38: {"category":"Shotit","tags":["tequila","tequilaa","tekila","tekilaa","tequilla","tequlia","tequila shot","tequilashotti","tequila blanco","tequila reposado","tequila gold","tequila silver","tequila anejo","mezcal","mescal","jose cuervo","olmeca","patrón","sierra tequila","don julio","agaveviina"]},
  39: {"category":"Cocktailit","tags":["tequila sunrise","tekila sunrise","sunrise","tequila sun rise","tequila sunset","sunrise drinkki","paloma","tequila orange","tequila greippi","mexican sunrise","sex on the beach","maitai","mai tai","zombie","hurricane","planters punch","tropical punch","rommipunch","hedelmäbooli","rum punch","vodka sunrise"]},
  40: {"category":"Oluet","tags":["west coast ipa","westcoast","west coast","wcipa","wc ipa","west coast india pale ale","länsirannikon ipa","west coast pale ale","westcoastipa","california ipa","west coast pils"]},
  41: {"category":"Oluet","tags":["double ipa","dipa","d ipaa","dipaa","tupla ipa","kaksois ipa","imperial ipa","iipa","double india pale ale","double neipa","tupla neipa","double west coast ipa","ddh dipa","hazy dipa","imperial india pale ale"]},
  42: {"category":"Oluet","tags":["triple ipa","tipa","tipaa","tripla ipa","kolmois-ipa","triple india pale ale","iiipa","triple neipa","tripla neipa","triple west coast ipa","hazy tipa","quad ipa","qipa"]},
  43: {"category":"Viinit","tags":["punaista","punkku","punkkua","punaviiniä","viini","viintä","viiniä","viinilasi","lasillinen punaista","red wine","red vino","vino rosso","vino tinto","vin rouge","rödvin","wine","merlot","cabernet","cabernet sauvignon","pinot noir","syrah","shiraz","malbec","chianti","barolo","amarone","zinfandel","bordeaux","tempranillo","rioja","primitivo","sangiovese","portviini","port wine","sangria","marjaviini","mustikkaviini","kotiviini","hanaviini","🍷"]},
  44: {"category":"Viinit","tags":["valkkari","valkkaria","valkoviiniä","vaalea viini","kuiva valkoviini","white wine","vin blanc","vino blanco","vino bianco","vitt vin","vitvin","chardonnay","riesling","pinot gris","pinot grigio","sauvignon blanc","gewürztraminer","moscato","kuohuviini","kuohari","skumppa","skumppaa","kupliva","samppanja","shamppanja","samppa","shampanja","champagne","cava","prosecco","crémant","spumante","sparkling wine","rosé","rosee","roseviini","roseeviini","rosé wine","rose wine","sherry","🍾","🥂"]},
  45: {"category":"Muut","tags":["kiljua","kiljuu","kiltsi","kiljujuoma","kotikilju","kotipolttoinen kilju","sokeriviini","perinteinen kilju","rusinakilju","kotikäyminen","sima","kotisima","vappusima","hunajaviini","mead","mjöd","vesikefiiri","kvass","kaljankorvike"]},
  46: {"category":"Väkevät","tags":["konjakki","konjakkia","konjamiini","konu","konjami","konjak","cognac","brandy","armagnac","viinatisle","hennessy","martell","courvoisier","rémy martin","monopol","leijona konjakki","vsop","xo","jaloviina","jallu","jaloviinaa","jallua","yhden tähden jallu","kolmen tähden jallu","tähtijallu","leikattu konjakki"]},
  47: {"category":"Sekoitukset","tags":["konjakki kola","konjakki cola","konjakki coke","konjakki kokis","konjakki cokis","konjakki coca-cola","konjakki pepsi","konjakki pepsi max","konjakki kolalla","konu kola","konu cola","konu coke","konu kokis","konu cokis","konu coca-cola","konu pepsi","konu pepsi max","konu kolalla","cognac kola","cognac cola","cognac coke","cognac kokis","cognac cokis","cognac coca-cola","cognac pepsi","cognac pepsi max","cognac kolalla","brandy kola","brandy cola","brandy coke","brandy kokis","brandy cokis","brandy coca-cola","brandy pepsi","brandy pepsi max","brandy kolalla","hennessy kola","hennessy cola","hennessy coke","hennessy kokis","hennessy cokis","hennessy coca-cola","hennessy pepsi","hennessy pepsi max","hennessy kolalla","rémy martin kola","rémy martin cola","rémy martin coke","rémy martin kokis","rémy martin cokis","rémy martin coca-cola","rémy martin pepsi","rémy martin pepsi max","rémy martin kolalla"]},
  48: {"category":"Sekoitukset","tags":["konjakki fanta","konjakki fantalla","konjakki jaffa","konjakki orange soda","konjakki appelsiinilimu","konu fanta","konu fantalla","konu jaffa","konu orange soda","konu appelsiinilimu","cognac fanta","cognac fantalla","cognac jaffa","cognac orange soda","cognac appelsiinilimu","brandy fanta","brandy fantalla","brandy jaffa","brandy orange soda","brandy appelsiinilimu","hennessy fanta","hennessy fantalla","hennessy jaffa","hennessy orange soda","hennessy appelsiinilimu","rémy martin fanta","rémy martin fantalla","rémy martin jaffa","rémy martin orange soda","rémy martin appelsiinilimu"]},
  49: {"category":"Sekoitukset","tags":["konjakki sprite","konjakki spritellä","konjakki 7up","konjakki seven up","konjakki sitruunalimu","konu sprite","konu spritellä","konu 7up","konu seven up","konu sitruunalimu","cognac sprite","cognac spritellä","cognac 7up","cognac seven up","cognac sitruunalimu","brandy sprite","brandy spritellä","brandy 7up","brandy seven up","brandy sitruunalimu","hennessy sprite","hennessy spritellä","hennessy 7up","hennessy seven up","hennessy sitruunalimu","rémy martin sprite","rémy martin spritellä","rémy martin 7up","rémy martin seven up","rémy martin sitruunalimu"]},
  50: {"category":"Sekoitukset","tags":["viski kola","viski cola","viski coke","viski kokis","viski cokis","viski coca-cola","viski pepsi","viski pepsi max","viski kolalla","whisky kola","whisky cola","whisky coke","whisky kokis","whisky cokis","whisky coca-cola","whisky pepsi","whisky pepsi max","whisky kolalla","whiskey kola","whiskey cola","whiskey coke","whiskey kokis","whiskey cokis","whiskey coca-cola","whiskey pepsi","whiskey pepsi max","whiskey kolalla","bourbon kola","bourbon cola","bourbon coke","bourbon kokis","bourbon cokis","bourbon coca-cola","bourbon pepsi","bourbon pepsi max","bourbon kolalla","scotch kola","scotch cola","scotch coke","scotch kokis","scotch cokis","scotch coca-cola","scotch pepsi","scotch pepsi max","scotch kolalla","jack daniels kola","jack daniels cola","jack daniels coke","jack daniels kokis","jack daniels cokis","jack daniels coca-cola","jack daniels pepsi","jack daniels pepsi max","jack daniels kolalla","jameson kola","jameson cola","jameson coke","jameson kokis","jameson cokis","jameson coca-cola","jameson pepsi","jameson pepsi max","jameson kolalla","jim beam kola","jim beam cola","jim beam coke","jim beam kokis","jim beam cokis","jim beam coca-cola","jim beam pepsi","jim beam pepsi max","jim beam kolalla","jd kola","jd cola","jd coke","jd kokis","jd cokis","jd coca-cola","jd pepsi","jd pepsi max","jd kolalla"]},
  51: {"category":"Sekoitukset","tags":["viski fanta","viski fantalla","viski jaffa","viski orange soda","viski appelsiinilimu","whisky fanta","whisky fantalla","whisky jaffa","whisky orange soda","whisky appelsiinilimu","whiskey fanta","whiskey fantalla","whiskey jaffa","whiskey orange soda","whiskey appelsiinilimu","bourbon fanta","bourbon fantalla","bourbon jaffa","bourbon orange soda","bourbon appelsiinilimu","scotch fanta","scotch fantalla","scotch jaffa","scotch orange soda","scotch appelsiinilimu","jack daniels fanta","jack daniels fantalla","jack daniels jaffa","jack daniels orange soda","jack daniels appelsiinilimu","jameson fanta","jameson fantalla","jameson jaffa","jameson orange soda","jameson appelsiinilimu","jim beam fanta","jim beam fantalla","jim beam jaffa","jim beam orange soda","jim beam appelsiinilimu","jd fanta","jd fantalla","jd jaffa","jd orange soda","jd appelsiinilimu"]},
  52: {"category":"Sekoitukset","tags":["viski sprite","viski spritellä","viski 7up","viski seven up","viski sitruunalimu","whisky sprite","whisky spritellä","whisky 7up","whisky seven up","whisky sitruunalimu","whiskey sprite","whiskey spritellä","whiskey 7up","whiskey seven up","whiskey sitruunalimu","bourbon sprite","bourbon spritellä","bourbon 7up","bourbon seven up","bourbon sitruunalimu","scotch sprite","scotch spritellä","scotch 7up","scotch seven up","scotch sitruunalimu","jack daniels sprite","jack daniels spritellä","jack daniels 7up","jack daniels seven up","jack daniels sitruunalimu","jameson sprite","jameson spritellä","jameson 7up","jameson seven up","jameson sitruunalimu","jim beam sprite","jim beam spritellä","jim beam 7up","jim beam seven up","jim beam sitruunalimu","jd sprite","jd spritellä","jd 7up","jd seven up","jd sitruunalimu"]},
  53: {"category":"Sekoitukset","tags":["rommi kola","rommi cola","rommi coke","rommi kokis","rommi cokis","rommi coca-cola","rommi pepsi","rommi pepsi max","rommi kolalla","rum kola","rum cola","rum coke","rum kokis","rum cokis","rum coca-cola","rum pepsi","rum pepsi max","rum kolalla","bacardi kola","bacardi cola","bacardi coke","bacardi kokis","bacardi cokis","bacardi coca-cola","bacardi pepsi","bacardi pepsi max","bacardi kolalla","tumma rommi kola","tumma rommi cola","tumma rommi coke","tumma rommi kokis","tumma rommi cokis","tumma rommi coca-cola","tumma rommi pepsi","tumma rommi pepsi max","tumma rommi kolalla","vaalea rommi kola","vaalea rommi cola","vaalea rommi coke","vaalea rommi kokis","vaalea rommi cokis","vaalea rommi coca-cola","vaalea rommi pepsi","vaalea rommi pepsi max","vaalea rommi kolalla","kapu kola","kapu cola","kapu coke","kapu kokis","kapu cokis","kapu coca-cola","kapu pepsi","kapu pepsi max","kapu kolalla","captain morgan kola","captain morgan cola","captain morgan coke","captain morgan kokis","captain morgan cokis","captain morgan coca-cola","captain morgan pepsi","captain morgan pepsi max","captain morgan kolalla","havana club kola","havana club cola","havana club coke","havana club kokis","havana club cokis","havana club coca-cola","havana club pepsi","havana club pepsi max","havana club kolalla","malibu kola","malibu cola","malibu coke","malibu kokis","malibu cokis","malibu coca-cola","malibu pepsi","malibu pepsi max","malibu kolalla"]},
  54: {"category":"Sekoitukset","tags":["rommi fanta","rommi fantalla","rommi jaffa","rommi orange soda","rommi appelsiinilimu","rum fanta","rum fantalla","rum jaffa","rum orange soda","rum appelsiinilimu","bacardi fanta","bacardi fantalla","bacardi jaffa","bacardi orange soda","bacardi appelsiinilimu","tumma rommi fanta","tumma rommi fantalla","tumma rommi jaffa","tumma rommi orange soda","tumma rommi appelsiinilimu","vaalea rommi fanta","vaalea rommi fantalla","vaalea rommi jaffa","vaalea rommi orange soda","vaalea rommi appelsiinilimu","kapu fanta","kapu fantalla","kapu jaffa","kapu orange soda","kapu appelsiinilimu","captain morgan fanta","captain morgan fantalla","captain morgan jaffa","captain morgan orange soda","captain morgan appelsiinilimu","havana club fanta","havana club fantalla","havana club jaffa","havana club orange soda","havana club appelsiinilimu","malibu fanta","malibu fantalla","malibu jaffa","malibu orange soda","malibu appelsiinilimu"]},
  55: {"category":"Sekoitukset","tags":["rommi sprite","rommi spritellä","rommi 7up","rommi seven up","rommi sitruunalimu","rum sprite","rum spritellä","rum 7up","rum seven up","rum sitruunalimu","bacardi sprite","bacardi spritellä","bacardi 7up","bacardi seven up","bacardi sitruunalimu","tumma rommi sprite","tumma rommi spritellä","tumma rommi 7up","tumma rommi seven up","tumma rommi sitruunalimu","vaalea rommi sprite","vaalea rommi spritellä","vaalea rommi 7up","vaalea rommi seven up","vaalea rommi sitruunalimu","kapu sprite","kapu spritellä","kapu 7up","kapu seven up","kapu sitruunalimu","captain morgan sprite","captain morgan spritellä","captain morgan 7up","captain morgan seven up","captain morgan sitruunalimu","havana club sprite","havana club spritellä","havana club 7up","havana club seven up","havana club sitruunalimu","malibu sprite","malibu spritellä","malibu 7up","malibu seven up","malibu sitruunalimu"]},
  56: {"category":"Sekoitukset","tags":["gini kola","gini cola","gini coke","gini kokis","gini cokis","gini coca-cola","gini pepsi","gini pepsi max","gini kolalla","gin kola","gin cola","gin coke","gin kokis","gin cokis","gin coca-cola","gin pepsi","gin pepsi max","gin kolalla","napue kola","napue cola","napue coke","napue kokis","napue cokis","napue coca-cola","napue pepsi","napue pepsi max","napue kolalla","kyrö kola","kyrö cola","kyrö coke","kyrö kokis","kyrö cokis","kyrö coca-cola","kyrö pepsi","kyrö pepsi max","kyrö kolalla","tanqueray kola","tanqueray cola","tanqueray coke","tanqueray kokis","tanqueray cokis","tanqueray coca-cola","tanqueray pepsi","tanqueray pepsi max","tanqueray kolalla","bombay sapphire kola","bombay sapphire cola","bombay sapphire coke","bombay sapphire kokis","bombay sapphire cokis","bombay sapphire coca-cola","bombay sapphire pepsi","bombay sapphire pepsi max","bombay sapphire kolalla","beefeater kola","beefeater cola","beefeater coke","beefeater kokis","beefeater cokis","beefeater coca-cola","beefeater pepsi","beefeater pepsi max","beefeater kolalla","gordons kola","gordons cola","gordons coke","gordons kokis","gordons cokis","gordons coca-cola","gordons pepsi","gordons pepsi max","gordons kolalla"]},
  57: {"category":"Sekoitukset","tags":["gini fanta","gini fantalla","gini jaffa","gini orange soda","gini appelsiinilimu","gin fanta","gin fantalla","gin jaffa","gin orange soda","gin appelsiinilimu","napue fanta","napue fantalla","napue jaffa","napue orange soda","napue appelsiinilimu","kyrö fanta","kyrö fantalla","kyrö jaffa","kyrö orange soda","kyrö appelsiinilimu","tanqueray fanta","tanqueray fantalla","tanqueray jaffa","tanqueray orange soda","tanqueray appelsiinilimu","bombay sapphire fanta","bombay sapphire fantalla","bombay sapphire jaffa","bombay sapphire orange soda","bombay sapphire appelsiinilimu","beefeater fanta","beefeater fantalla","beefeater jaffa","beefeater orange soda","beefeater appelsiinilimu","gordons fanta","gordons fantalla","gordons jaffa","gordons orange soda","gordons appelsiinilimu"]},
  58: {"category":"Sekoitukset","tags":["gini sprite","gini spritellä","gini 7up","gini seven up","gini sitruunalimu","gin sprite","gin spritellä","gin 7up","gin seven up","gin sitruunalimu","napue sprite","napue spritellä","napue 7up","napue seven up","napue sitruunalimu","kyrö sprite","kyrö spritellä","kyrö 7up","kyrö seven up","kyrö sitruunalimu","tanqueray sprite","tanqueray spritellä","tanqueray 7up","tanqueray seven up","tanqueray sitruunalimu","bombay sapphire sprite","bombay sapphire spritellä","bombay sapphire 7up","bombay sapphire seven up","bombay sapphire sitruunalimu","beefeater sprite","beefeater spritellä","beefeater 7up","beefeater seven up","beefeater sitruunalimu","gordons sprite","gordons spritellä","gordons 7up","gordons seven up","gordons sitruunalimu"]},
  59: {"category":"Sekoitukset","tags":["kossu kola","kossu cola","kossu coke","kossu kokis","kossu cokis","kossu coca-cola","kossu pepsi","kossu pepsi max","kossu kolalla","koskenkorva kola","koskenkorva cola","koskenkorva coke","koskenkorva kokis","koskenkorva cokis","koskenkorva coca-cola","koskenkorva pepsi","koskenkorva pepsi max","koskenkorva kolalla","vodka kola","vodka cola","vodka coke","vodka kokis","vodka cokis","vodka coca-cola","vodka pepsi","vodka pepsi max","vodka kolalla","votka kola","votka cola","votka coke","votka kokis","votka cokis","votka coca-cola","votka pepsi","votka pepsi max","votka kolalla","viina kola","viina cola","viina coke","viina kokis","viina cokis","viina coca-cola","viina pepsi","viina pepsi max","viina kolalla","finlandia kola","finlandia cola","finlandia coke","finlandia kokis","finlandia cokis","finlandia coca-cola","finlandia pepsi","finlandia pepsi max","finlandia kolalla","absolut kola","absolut cola","absolut coke","absolut kokis","absolut cokis","absolut coca-cola","absolut pepsi","absolut pepsi max","absolut kolalla","smirnoff kola","smirnoff cola","smirnoff coke","smirnoff kokis","smirnoff cokis","smirnoff coca-cola","smirnoff pepsi","smirnoff pepsi max","smirnoff kolalla"]},
  60: {"category":"Sekoitukset","tags":["kossu fanta","kossu fantalla","kossu jaffa","kossu orange soda","kossu appelsiinilimu","koskenkorva fanta","koskenkorva fantalla","koskenkorva jaffa","koskenkorva orange soda","koskenkorva appelsiinilimu","vodka fanta","vodka fantalla","vodka jaffa","vodka orange soda","vodka appelsiinilimu","votka fanta","votka fantalla","votka jaffa","votka orange soda","votka appelsiinilimu","viina fanta","viina fantalla","viina jaffa","viina orange soda","viina appelsiinilimu","finlandia fanta","finlandia fantalla","finlandia jaffa","finlandia orange soda","finlandia appelsiinilimu","absolut fanta","absolut fantalla","absolut jaffa","absolut orange soda","absolut appelsiinilimu","smirnoff fanta","smirnoff fantalla","smirnoff jaffa","smirnoff orange soda","smirnoff appelsiinilimu"]},
  61: {"category":"Sekoitukset","tags":["kossu sprite","kossu spritellä","kossu 7up","kossu seven up","kossu sitruunalimu","koskenkorva sprite","koskenkorva spritellä","koskenkorva 7up","koskenkorva seven up","koskenkorva sitruunalimu","vodka sprite","vodka spritellä","vodka 7up","vodka seven up","vodka sitruunalimu","votka sprite","votka spritellä","votka 7up","votka seven up","votka sitruunalimu","viina sprite","viina spritellä","viina 7up","viina seven up","viina sitruunalimu","finlandia sprite","finlandia spritellä","finlandia 7up","finlandia seven up","finlandia sitruunalimu","absolut sprite","absolut spritellä","absolut 7up","absolut seven up","absolut sitruunalimu","smirnoff sprite","smirnoff spritellä","smirnoff 7up","smirnoff seven up","smirnoff sitruunalimu"]},
  62: {"category":"Sekoitukset","tags":["tequila kola","tequila cola","tequila coke","tequila kokis","tequila cokis","tequila coca-cola","tequila pepsi","tequila pepsi max","tequila kolalla","tekila kola","tekila cola","tekila coke","tekila kokis","tekila cokis","tekila coca-cola","tekila pepsi","tekila pepsi max","tekila kolalla","tequilla kola","tequilla cola","tequilla coke","tequilla kokis","tequilla cokis","tequilla coca-cola","tequilla pepsi","tequilla pepsi max","tequilla kolalla","mezcal kola","mezcal cola","mezcal coke","mezcal kokis","mezcal cokis","mezcal coca-cola","mezcal pepsi","mezcal pepsi max","mezcal kolalla","sierra tequila kola","sierra tequila cola","sierra tequila coke","sierra tequila kokis","sierra tequila cokis","sierra tequila coca-cola","sierra tequila pepsi","sierra tequila pepsi max","sierra tequila kolalla","olmeca kola","olmeca cola","olmeca coke","olmeca kokis","olmeca cokis","olmeca coca-cola","olmeca pepsi","olmeca pepsi max","olmeca kolalla","jose cuervo kola","jose cuervo cola","jose cuervo coke","jose cuervo kokis","jose cuervo cokis","jose cuervo coca-cola","jose cuervo pepsi","jose cuervo pepsi max","jose cuervo kolalla"]},
  63: {"category":"Sekoitukset","tags":["tequila fanta","tequila fantalla","tequila jaffa","tequila orange soda","tequila appelsiinilimu","tekila fanta","tekila fantalla","tekila jaffa","tekila orange soda","tekila appelsiinilimu","tequilla fanta","tequilla fantalla","tequilla jaffa","tequilla orange soda","tequilla appelsiinilimu","mezcal fanta","mezcal fantalla","mezcal jaffa","mezcal orange soda","mezcal appelsiinilimu","sierra tequila fanta","sierra tequila fantalla","sierra tequila jaffa","sierra tequila orange soda","sierra tequila appelsiinilimu","olmeca fanta","olmeca fantalla","olmeca jaffa","olmeca orange soda","olmeca appelsiinilimu","jose cuervo fanta","jose cuervo fantalla","jose cuervo jaffa","jose cuervo orange soda","jose cuervo appelsiinilimu"]},
  64: {"category":"Sekoitukset","tags":["tequila sprite","tequila spritellä","tequila 7up","tequila seven up","tequila sitruunalimu","tekila sprite","tekila spritellä","tekila 7up","tekila seven up","tekila sitruunalimu","tequilla sprite","tequilla spritellä","tequilla 7up","tequilla seven up","tequilla sitruunalimu","mezcal sprite","mezcal spritellä","mezcal 7up","mezcal seven up","mezcal sitruunalimu","sierra tequila sprite","sierra tequila spritellä","sierra tequila 7up","sierra tequila seven up","sierra tequila sitruunalimu","olmeca sprite","olmeca spritellä","olmeca 7up","olmeca seven up","olmeca sitruunalimu","jose cuervo sprite","jose cuervo spritellä","jose cuervo 7up","jose cuervo seven up","jose cuervo sitruunalimu"]},
  65: {"category":"Siiderit","tags":["päärynä","päärynäsiideri","päärynäsidukka","päärynäsidu","päärynä sidu","päärynäsider","päärynäcider","päron","päroncider","pearcider","pear cider","pear perry","perry","pear","pear dry","somersby pear","upcider päärynä","kopparberg pear","cider pear","päärynäsiideriä","päärynä siideri"]},
  66: {"category":"Siiderit","tags":["marjasiideri","marjasidukka","marjasidu","punainen siideri","mansikkasiideri","vadelmasiideri","mustikkasiideri","metsämarjasiideri","kirsikkasiideri","karpalosiideri","mansikkasidukka","rosésiideri","berry cider","mixed berries","berry","strawberry cider","strawberry lime","strawberry and lime","raspberry cider","red berries","rekorderlig mansikka","kopparberg mixed fruit","metsämarja","fruity cider","siideri marja"]},
  67: {"category":"Virvoitusjuomat","tags":["vettä","vesi jäillä","jäävesi","hanavesi","hanavettä","kraanavesi","raanavesi","kunnallinen","hanavissy","vesilasi","jäävettä","kaivovesi","kylmä vesi","maustettu vesi","kuuma vesi","kivennäisvesi","mineraalivesi","vissyvesi","hapotettu vesi","sodastream","kunnallisvesi","janojuoma","alkoholitonta","raikas lähdevesi","sitruuna vissy","hanasta","vichyä","vedellä","vesi ilman jäitä","sitruunavettä","porevesi","suolavesi","kirkas vesi","raikas vesi","hanasta vettä","kylmää vettä","lähdevettä","kuplavesi","hiilihapotettu vesi","hiilihapoton vesi","lähdevesi","pullovesi","sooda","soodavesi","kivennäinen","limettivesi","sitruunavesi","kurkkuvesi","kookosvesi","vichy","vichyvesi","vissy","vissi","vissyy","vissyä","novelle","hartwall vichy","bon aqua","bonaqua","san pellegrino","perrier","evian","aqua","h2o","water","tap water","sparkling water","still water","mineral water","soda water","soda","tonic","tonic water","tonikki","schweppes","sprite","7up","seven up","sitruunalimu","sitruunalimsa","lemon soda","mountain dew","kivennäisvettä","vitamin water","elektrolyyttijuoma","urheilujuoma","gatorade","powerade","oshee","isotoninen juoma","prime hydration","vitamiinivesi","alkoholiton","holiton","selvinpäin","0.0","agua","wasser","eau","vatten","vann","vand","💧","🚰","🧊"]},
  68: {"category":"Kuumat juomat","tags":["kahvia","starbucks","caffè","lattea","vaniljalatte","caramel macchiato","kahvi mustana","musta kahvi","kahvi maidolla","kahvi kermalla","kauramaitokahvi","kauralatte","kahvi kauramaidolla","kahvi sokerilla","suodatinkahvi","pannukahvi","maitokahvi","kahvikuppi","kofeiiniton kahvi","pikakahvi","espresso","tuplaespresso","expresso","ristretto","americano","caffè latte","latte","latte macchiato","macchiato","cortado","flat white","cappuccino","capuccino","mocha","mokka","juhla mokka","presidentti","paulig","kulta katriina","nescafe","kahveeta","kahvetta","kaffe","kahvee","kaffetta","kahvi musta","kahvia mustana","sumppi","tsufe","kahvihetki","kahvi mustalla","kahveli","kahve","coffee","black coffee","decaf","filter coffee","iced coffee","jääkahvi","cold brew","frappé","frappuccino","iced latte","café","kaffee","☕"]},
  69: {"category":"Kuumat juomat","tags":["teetä","tee maidolla","tee hunajalla","kuppi teetä","kuuma tee","musta tee","valkoinen tee","vihreä tee","rooibos","sencha","oolong","earl grey","darjeeling","assam","matcha","matcha latte","chai","chai latte","masala chai","yrttitee","kamomillatee","minttutee","inkivääritee","sitruunatee","hedelmätee","marjatee","hunajatee","teepussi","hauduke","lipton","twinings","nordqvist","yerba mate","mate","kombucha","tea","milk tea","bubble tea","boba","peach tea","iced tea","ice tea","jäätee","jääteetä","persikkajäätee","fuzetea","nestea","iste","green tea","black tea","hot tea","te","🍵","🫖","🧋"]},
  70: {"category":"Maito ja smoothiet","tags":["maitoa","maitolasillinen","maitoo","kevytmaito","täysmaito","rasvaton maito","sininen maito","punainen maito","laktoositon maito","hyla","maitojuoma","piimä","piimää","ab piimä","kefiiri","maitopirtelö","vaniljapirtelö","kauramaito","kaurajuoma","soijamaito","soijajuoma","riisimaito","hernejuoma","kauramaitoa","kauramaitolasillinen","mantelimaito","kookosmaito","kasvimaito","kasvijuoma","barista","oatly","alpro","valio","maito plus","proteiini maito","proteiini","proteiinijuoma","protskua","protskujuoma","heraproteiini","herajuoma","palari","palautusjuoma","hera","protein shake","whey","shake","maitojauhe","ayran","lassi","horchata","milk","dairy milk","oat milk","buttermilk","soy milk","almond milk","mjölk","leche","milch","🥛"]},
  71: {"category":"Virvoitusjuomat","tags":["coca cola","coca cola zero","coca cola light","cokis","kokis","cokista","kokkis","kokakola","kokakoola","kokista","cola","koola","coke","coke zero","coca","coca cola vanilla","coca cola cherry","vaniljakola","diet coke","pepsi","pepsi max","pemax","pepsimaxia","pepsii","maksipepsi","maxi","pepsi twist","pepsi lime","pepsi mango","pepsi zero","dr pepper","dr pepper cherry","doctor pepper","root beer","juuriolut","kirsikkakola","rc cola","jolt cola","zero","limu","limsa","limppari","limsaa","limonadi","limukka","virvoitusjuoma","lasillinen limsaa","soft drink","soda pop","ruskea limu","kolajuoma","cola zero","kolalimsa","🥤"]},
  72: {"category":"Virvoitusjuomat","tags":["appelsiinimehua","appelsiini","appelsiinilimsa","appelsiinilimu","appelsiinisooda","appelsiinituoremehu","appelsiinitäysmehu","appelsiinilimonaadi","appelsiininektari","aplare","apsiinimehu","tuoremehu","mehu","mehua","täysmehu","hedelmämehu","omenamehu","omena mehu","omppumehu","päärynämehu","sitruunamehu","multivitamiinimehu","ananasmehu","porkkanamehu","vihannesmehu","mangomehu","persikkamehu","tyrnimehu","nektari","brasil","mehutiiviste","orange","orange juice","oj","apple juice","pineapple juice","fruit juice","juice","apelsinjuice","äppeljuice","fanta","fantta","fanta orange","fanta exotic","fanta zero","jaffa","hartwall jaffa","jaffa light","orangina","orange soda","lemonade","peach soda","solo","päärynälimu","jäämehu","jääjuoma","mehua jäillä","ananastäysmehu","lemonadi","sitruunalimonadi","jäälimsa","pommac","ginger ale","ginger ale lime","inkiväärilimu","inkiväärijuoma","inkiväärishotti","schweppes ginger ale","mehujää","🧃","🍊"]},
  73: {"category":"Virvoitusjuomat","tags":["energiajuomaa","energia juoma","energiajuomatölkki","energia","energiadrinkki","energy","energy drink","energis","es","eeäs","euroshopper","euroshopper energy drink","megis","megaforce","mad croc","madcroc","battery","batteri","batterya","akku","ed","ed original","red bull","redbull sugarfree","redi","rb","punainen härkä","monster","monster ultra","monster energy","monsteri","valkoinen monster","monster mango loco","monster ultra white","monkku","mörkö","rockstar","teho","nocco","celcius","celsius","prime","prime energy","red devil","booster","hell energy","g fuel","gammo","vitamin well","pre workout","pwo","bcaa","guarana","vauhtimehu","energidryck","⚡"]},
  74: {"category":"Maito ja smoothiet","tags":["smoothie","smuuti","smuutti","marjapirtelö","pirtelö","mansikkapirtelö","marja smoothie","banaanismoothie","mansikkasmoothie","mangopirtelö","mustikkasmoothie","mustikkapirtelö","hedelmäpirtelö","hedelmäsmoothie","vihersmoothie","proteiinismoothie","banaanipirtelö","suklaapirtelö","jogurttijuoma","juotava jogurtti","juotava jugurtti","juotava jukurtti","jogurtti","jugurtti","fruit smoothie","smoothy","berry smoothie","berry shake","strawberry shake","milkshake","fruitti","slush","slushie","mango lassi","strawberry daiquiri","frozen strawberry margarita","🍓"]}
};
/* Baari/sanasto.js */
// Ordered by specificity. Match compact Finnish and English forms, including compounds.
(function (scope) {
  'use strict';
  const rules = [
    [39,/tequ?i?lasunrise|teq[ui]+lasunrise|tequilasun|sunrise/],
    [17,/wh?isk(?:e?y|i)sour|bourbonsour|viskisour/],
    [9,/viskijailla|wh?iske?y(?:withice|ontherocks)|viskiontherocks|jaillavisk/],
    [33,/espressomartin|kahvimartin/],[30,/valkovenal|whiterussian|valkkaridri/],
    [34,/glogi|gluhwein|mulledwine/],[28,/minttukaakao|minttusuklaa|mintcocoa|hotchocolate|kaakao|irishcoffee/],
    [20,/mojito|mohito/],[23,/negroni/],[19,/cubalibre|kuubalibre/],
    [22,/gin(?:i|and)?toni[ck]|gini?tonikki|gintonic|napuetonic|kyrotonic|^gt$|^gnt$|^gtee$/],
    [32,/margarita|margariitta/],[31,/aperol|spritz/],[29,/lakkalik|cloudberry|hillalik/],
    [24,/salmari|salmiak|salttilaku|salmakki/],[27,/jallu(?:a)?(?:cocacola|kol|col|coke)|jaloviina(?:kol|col|coke)/],
    [26,/(?:kossu|koskenkorva|vodka|viina)(?:a)?(?:viss|vich|soda|sooda|kivennais)/],
    [42,/triple(?:india|ipa)|tripla(?:ipa|neipa)|triple(?:westcoast|ne)ipa|kolmoisipa|^tipa/],
    [41,/double(?:india|ipa)|tupla(?:ipa|neipa)|double(?:westcoast|ne)ipa|imperialipa|dipa$/],
    [37,/newengland|hazyipa|neipa|sameaipa|sumuipa/],
    [40,/westcoast|wcipa|lansirannikonipa/],
    [36,/india(pale)?ale|^(?:session|american|cold|red|black|sour)?ipa(?:a|n|olut|beer|tuoppi)?$/],
    [8,/vehna(?:olut|bisse)?|weizen|weissbier|witbier|wheatbeer/],
    [5,/stout|porter|tummaolut|tummatuoppi|tummaol|guinness|darkbeer/],
    [43,/punavii|pun(kku|asta)|redwine|merlot|shiraz|cabernet|pinotnoir|malbec/],
    [44,/valkovii|valkkari|whitewine|chardonnay|riesling|pinotgrigio|sauvignonblanc/],
    [15,/lonk+er+|lonkk?u|lonkku|longdrink|originalgin|hartsu|harti?walloriginal/],
    [45,/kilju|sokeriviini/],[10,/kerrossho|b52/],[12,/vihreashot|minttushot/],
    [6,/sinine[nm]shot|blueshot|bluelagoon/],[4,/punainenshot|marjashot/],
    [7,/limettishot|limeshot/],[11,/karpalolimu|cranberrysoda/]
  ];
  // The mixer index selects one of three independently rendered glasses per spirit.
  const mixers = [/cocacola|coke|cocis|kokis|pepsi|cola|kola|kolal|kokakola|kokikse|cokikse|koolal|kokiks|cokiks/,
    /fanta|fantta|jaffa|orangesoda|appelsiinilimu|appelsiinilimsa/,
    /sprite|spraitti|sprait|7up|sevenup|sitruunalimu|lemonsoda/];
  const spirits = [
    [46,47,/konjak|konu|cognac|brandy|hennessy|remymartin|courvoisier/],
    [16,50,/viski|wh?isk(e?y|i)|bourbon|scotch|jackdaniel|jameson|jimbeam|singlemalt|^jd/],
    [18,53,/rommi|rommikol|kapu|malibu|rum(?!pu|ba)|bacardi|captainmorgan|havanaclub/],
    [21,56,/(?<!vir|helsin|kaupun|ori|glo)gin(?!ger|al|eer)|dzin|kyro|napue|beefeater|hendricks|gordons|bombaysapphire|tanqueray/],
    [35,59,/kossu|koskenkorv|vo[dt]ka|(?<!jalo)viina(?!ri)|finlandia|absolut|smirnoff/],
    [38,62,/tequill?|teqil|tekil|mezcal|josecuervo/]
  ];
  const families=[
    [73,/energiajuom|energydrink|redbull|megaforce|monster|battery|nocco|celsius|powerking|sugarfreeenergy/],
    [74,/smooth|smuut|pirtelo|milkshake|juotavajo[gu]|berryshake|fruitshake|slush/],
    [68,/kahvi|kahve|espresso|coffee|cappucc|cappuc|kaffe|mokka|cortado|frapp|macchiato/],
    [69,/jaa?tee|tee(?:ta)?$|^tee|teehunaj|chai|matcha|rooibos|kombucha|oolong|lipton|icedtea|tea$/],
    [68,/latte|coldbrew/],
    [70,/maito|maitoa|piima|kefiiri|valio|milk|kaurajuoma|soijajuoma|proteiin|hera(juoma|prote)|palautusjuoma|ayran/],
    [24,/jager|jekku|fernet|yrttiliko/],
    [30,/kermalik|baileys|creamliqueur|pinacolada/],
    [29,/likoor|liqueur|amaretto/],[46,/jallu|jaloviina/],
    [3,/olut|olue|olui|bisse|kalja|tuoppi|lager|pils|beer|karhu|sandels|heineken|koff|lapinkulta|pintti|radler/],
    [36,/paleale|hapanolut|saison|lambic/],[44,/roseviini|rosee|kuoh|skump|samppan|shampan|champagn|prosecco|cava/],
    [43,/viini|redwine|wine$/],[34,/kuuma(?:mehu|marja)|toti|hottoddy/],
    [11,/marja|mansik|kirsik|marjamehu|karpalo|puoluk|heruk|cranber|granaatti|vadelm|mustik|rypale|tomaat|berry|raspber|b[o]+li/],
    [72,/mehu|juice|nektari|appelsiini|orange|fanta|jaffa|sitruunalimona|gingerale|pommac|limonadi/],
    [67,/vesi|vetta|vissy|vichi|vichy|water|vissi|kupla|sooda|sprite|tonic|soda|7up|urheilujuo|elektrolyy/],
    [71,/kola|cola|coke|cokis|kokis|pepsi|limu|limsa|limppari|virvoitusjuoma/],
    [35,/snapsi|shotti|shot$|paukku/],[20,/mocktail|drinkki|cocktail|coctail|coctel/]
  ];
  scope.JuomaRules={rules,mixers,spirits,families};
})(globalThis);
/* Baari/tunnistus.js */
// Local visual matcher. Does not determine ingredients or alcohol content.
(function(scope){
  'use strict';
  const display = text => Array.from(String(text??'').slice(0,240)
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ')
    .trim().replace(/^!(?:juoma|drink)\s+/i,'').replace(/\s+/g,' ')).slice(0,60).join('');
  const fold = value => String(value).normalize('NFKD').replace(/\p{M}/gu,'')
    .toLowerCase().replace(/ø/g,'o').replace(/ß/g,'ss').replace(/æ/g,'ae');
  const compact = value => fold(value).replace(/[^a-z0-9]/g,'');
  const emoji = value => fold(value).replace(/[^\p{Extended_Pictographic}\u26a1]/gu,'');
  const keyOf = value => compact(value)||emoji(value);
  // Bounded typo matching with adjacent transpositions. Never guess short abbreviations.
  function distance(a,b,limit){
    let before,prev=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++){
      const row=[i]; let min=i;
      for(let j=1;j<=b.length;j++){
        let x=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]!==b[j-1]));
        if(i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1])x=Math.min(x,before[j-2]+1);
        row.push(x); min=Math.min(min,x);
      }
      if(min>limit)return limit+1;
      before=prev; prev=row;
    }
    return prev[b.length];
  }
  function create(drinks){
    const {rules,mixers,spirits,families}=scope.JuomaRules;
    const asset=new Map(),index=new Map(),sizes=new Map();
    for(const tuple of drinks){
      const [file,label,scale,foot]=tuple,id=parseInt(file,10);
      const {category,tags}=scope.JuomaTags[id];
      const terms=new Map();
      for(const tag of [label,...tags]){
        const key=keyOf(tag);
        if(!key||terms.has(key))continue;
        if(index.has(key))throw Error('Duplicate tag '+tag+' for '+index.get(key)+' and '+id);
        index.set(key,id);terms.set(key,tag);
        if(key.length>=5){
          if(!sizes.has(key.length))sizes.set(key.length,[]);
          sizes.get(key.length).push([key,id]);
        }
      }
      asset.set(id,{id,file,label,category,scale,foot,tags:[...terms.values()],tuple});
    }
    function fuzzy(key){
      if(key.length<5||key.length>30)return;
      const limit=key.length>9?2:1;
      let best=limit+1,hit;
      for(let n=key.length-limit;n<=key.length+limit;n++){
        for(const [term,id] of sizes.get(n)||[]){
          const score=distance(key,term,limit);
          if(score<best){best=score;hit=id}
          else if(score===best && id!==hit)hit=undefined;
        }
      }
      return hit;
    }
    function matchDrink(value){
      const name=display(value),words=fold(name).replace(/[^a-z0-9]+/g,' ').trim();
      const raw=keyOf(name);
      const pack=(id,reason)=>({...asset.get(id),name:name||asset.get(id).label,reason});
      if(index.has(raw))return pack(index.get(raw),'tag');
      const key=raw.replace(/^(?:alkoholiton|alkoholitonta|holiton|alcoholfree|nonalcoholic|virgin|lasillinen|yksi|yks|tuopillinen|pullo|tolkki|00)/,'')
        .replace(/(?:kiitos|please|kiitti|alkoholiton|holiton|0[0]|[0-9]+(?:cl|ml))$/,'');
      if(index.has(key))return pack(index.get(key),'tag');
      const spirit=spirits.find(row=>row[2].test(key));
      const mix=mixers.findIndex(pattern=>pattern.test(key));
      if(mix!==-1 && /jaloviina|jallu/.test(key))return pack(mix===0?27:47+mix,'mix');
      if(mix!==-1 && /jaeger|jager|jekku|fernet/.test(key))return pack(47+mix,'mix');
      if(/cubalibre|kuubalibre/.test(key))return pack(19,'recipe');
      if(/pinacolada/.test(key))return pack(30,'recipe');
      if(spirit&&mix!==-1)return pack(spirit[1]+mix,'mix');
      if(/siide|siduk|siduu?|siidu|cider|cidre|perry|somersby|upcider|kopparberg|crowmoor|rekorderlig|happyjoe|goldencap/.test(key)){
        if(/paaryn|pear|paron/.test(key))return pack(65,'family');
        if(/mansik|marja|kirsik|mustik|vadel|berr|cran|hallon|karpalo|heruk|straw|red|rose|puna|jordgubb|mets/.test(key))return pack(66,'family');
        return pack(25,'family');
      }
      for(const [id,re] of rules)if(re.test(key))return pack(id,'recipe');
      for(const [word,id] of [['tipa',42],['dipa',41],['neipa',37],['wcipa',40],['ipa',36],['gt',22]]){
        if(words.split(' ').includes(word))return pack(id,'family');
      }
      if(spirit&&spirit[0]===21 && /toni|tonic|schweppes/.test(key))return pack(22,'mix');
      if(spirit&&spirit[0]===16 && /sooda|soda|gingerale|viss|highball/.test(key))return pack(52,'mix');
      if(spirit&&spirit[0]===18 && /ananas|passion|appelsiin|pineapple/.test(key))return pack(54,'mix');
      if(spirit&&spirit[0]===16 && /jaill|jaapal|rocks|withice/.test(key))return pack(9,'mix');
      if(spirit&&spirit[0]===35 && /viss|vich|sooda|soda|kivennais/.test(key))return pack(26,'mix');
      if(spirit&&spirit[0]===35 && /karpalo|cranber/.test(key))return pack(11,'mix');
      if(spirit&&spirit[0]===35 && /appelsiin|orange|tuoremeh/.test(key))return pack(60,'mix');
      if(spirit && /energiajuom|battery|redbull|monsterenergy/.test(key))return pack(26,'mix');
      if(spirit)return pack(spirit[0],'family');
      const typo=fuzzy(key);
      if(typo)return pack(typo,'typo');
      const tokens=words.split(' ');
      // Find multiword phrases before trying a single ingredient in a longer order.
      for(let span=Math.min(tokens.length-1,5);span>=2;span--){
        for(let i=0;i+span<=tokens.length;i++){
          const id=index.get(tokens.slice(i,i+span).join(''));
          if(id)return pack(id,'word');
        }
      }
      for(const token of tokens.sort((a,b)=>b.length-a.length)){
        if((token.length>=4 || /^(tee|tea|rum|gin|es|ed|ale|ol)$/.test(token)) && index.has(token))return pack(index.get(token),'word');
      }
      for(const [id,re] of families)if(re.test(key))return pack(id,'family');
      for(const symbol of emoji(name))if(index.has(symbol))return pack(index.get(symbol),'word');
      return pack(67,'fallback');
    }
    const catalog=Array.from(asset.values()).sort((a,b)=>a.id-b.id);
    return {matchDrink,catalog,tagCount:index.size};
  }
  scope.JuomaMatcher={create};
})(globalThis);
/* Baari/paikat.js */
// Pure seating and result logic. No DOM, no connection to Twitch.
(function (scope) {
  'use strict';
  if(typeof module==='object'&&module.exports){
    require('./juomat.js');require('./tagit.js');require('./sanasto.js');require('./tunnistus.js');
  }
  // Stem, Finnish caption, size relative to one seat, baseline correction.
  const drinks = [
    ...scope.JuomaData,
    ['03-Keskiolut','Vaalea lager',1,.018],
    ['06-Sininen-shotti','Sininen shotti',.54,.06],
    ['09-Jäitä','Viski jäillä',.76,.04],
    ['11-Karpalo','Karpalolimu',1.14,.02],
    ['05-Tumma-tuoppi','Tumma olut',1,.02],
    ['04-Punainen-shotti','Marjashotti',.54,.076],
    ['08-Vehnäolut','Vehnäolut',1.22,.025],
    ['10-Kerrosshotti','Kerrosshotti',.64,.045],
    ['07-Limetti','Limettishotti',.63,.045],
    ['12-Vihreä-shotti','Minttushotti',.55,.045]
  ];
  const lookup=scope.JuomaMatcher.create(drinks);
  // Start with a spread of shapes and colours, then cycle through the complete set.
  const first=[15,35,37,34,39,65,68,43,20,45,24,44,74,3,46,22,32,28,66,8];
  const order=[...first.map(id=>lookup.catalog.find(d=>d.id===id)),...lookup.catalog.filter(d=>!first.includes(d.id))];
  const letter = value => String(value ?? '').toUpperCase().trim();
  // Pass votes in accepted chronological order for just the resolved question.
  function wrong(votes, correct) {
    const key = letter(correct);
    if (!/^[ABCD]$/.test(key)) return [];
    const latest = new Map();
    for (const v of votes) {
      if (!v || typeof v !== 'object') continue;
      const name = String(v.name ?? '').trim();
      const id = String(v.id ?? name).trim().toLowerCase();
      const answer = letter(v.answer);
      if (id && name && /^[ABCD]$/.test(answer)) latest.set(id,{...v,id,name,answer});
    }
    return [...latest.values()].filter(player => player.answer !== key);
  }
  // Fill each table completely. For example, 13 seats at capacity 6 become 5 + 4 + 4.
  function plan(people, capacity = 6, round = 0) {
    const max = Math.min(drinks.length, Math.max(1, Math.floor(Number(capacity)) || 6));
    if (!people.length) return [];
    const n = Math.ceil(people.length / max);
    const base = Math.floor(people.length / n);
    const offset = Number.isFinite(+round) ? Math.abs(Math.trunc(+round)) % drinks.length : 0;
    let start = 0;
    return Array.from({length:n}, (_, i) => {
      const count = base + (i < people.length % n ? 1 : 0);
      const group=people.slice(start,start+count);
      const picks=group.map(p=>{
        const text=p.drinkName ?? p.drink;
        return typeof text==='string' && text.trim() ? lookup.matchDrink(text) : null;
      });
      const used=new Set(picks.filter(Boolean).map(d=>d.id));
      const table=group.map((person,j)=>{
        let k=start+j+offset, pick=picks[j];
        if(!pick){
          do{pick=order[k++%order.length]}while(used.has(pick.id));
          used.add(pick.id);
        }
        return {...person,seat:start+j,drink:pick.tuple,drinkName:pick.name||pick.label,
          drinkId:pick.id,category:pick.category,reason:pick.reason||'rotation'};
      });
      start += count;
      return table;
    });
  }
  scope.BiisiSeats = Object.freeze({ drinks, wrong, plan, ...lookup });
})(globalThis);
}
/* JomaBaari: sama kuvallinen baaripöytä kuin Biisivisassa ja Wiki-visassa, muille peleille (Ilari 2026-12-18).
   const bar = JomaBaari.create(elementti, { bare, line, title, sub })
   bar.set(juojat, { round })   juojat: [{ id, name, drink (oma !juoma-teksti tai ''), why, token, tokBg, host, n, done, f }]
   bar.update(juojat)           päivittää ✓-tilat ilman animaatiota
   bar.text({ line, title, sub }), bar.stop()
   Pöytäjako ja automaattiset juomat: BiisiSeats.plan (oma !juoma ensin, muille kiertävät juomat ilman toistoa pöydässä).
   Jos juojia on enemmän kuin yhteen pöytään mahtuu, pöydät kierretään ensin yksi kerrallaan ja sitten näytetään yhteiskuva. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const cap1 = s => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
  const fi = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
  const FALLBACK = ['03-Keskiolut', 'Vaalea lager', 1, .018];
  function mountCss() {
    if (document.getElementById('jbCss')) return;
    const st = document.createElement('style'); st.id = 'jbCss'; st.textContent = CSS; document.head.append(st);
  }
  function drink(text) { // yksittäisen juoman kuva ja nimi (esim. Megaruksin "juo huikan" -ilmoitukseen)
    try { const m = BiisiSeats.matchDrink(String(text || '')); return { file: m.file || m.tuple?.[0], name: cap1(m.name || m.label), fallback: m.reason === 'fallback' }; } catch { return { file: FALLBACK[0], name: FALLBACK[1] }; }
  }
  function merge(list) { // sama henkilö vain yhteen paikkaan: useampi juoma = ×n, valmis vasta kun kaikki on juotu
    const by = new Map();
    for (const p of list) {
      const k = String(p.id); const o = by.get(k);
      if (!o) { by.set(k, { ...p, n: p.n || 1, _w: [p.why].filter(Boolean) }); continue; }
      o.n += p.n || 1; o.done = o.done && p.done; o.f = p.f ?? o.f; o.host ||= p.host; o.drink ||= p.drink;
      if (p.why && !o._w.includes(p.why)) o._w.push(p.why);
    }
    return [...by.values()].map(o => { o.why = o._w.join(' · '); delete o._w; return o; });
  }
  function create(host, opt = {}) {
    mountCss();
    const root = document.createElement('div'); root.className = 'jb' + (opt.bare ? ' bare' : '');
    root.innerHTML = (opt.bare ? '' : '<div class="jb-title"><div class="jb-line"></div><h2></h2><p></p></div>') +
      '<img class="jb-ash" src="baari/13-Savu.webp" alt=""><img class="jb-shots" src="baari/14-Shottirivi.webp" alt="">' +
      '<div class="jb-row"></div><div class="jb-pager" hidden></div>';
    host.append(root);
    const row = root.querySelector('.jb-row'), pager = root.querySelector('.jb-pager');
    let people = [], tables = [], seatOf = new Map(), T = 0, txt = { line: opt.line || '', title: opt.title || 'Juomaan!', sub: opt.sub || '' };
    const stop = () => { clearTimeout(T); T = 0; };
    function counter() {
      if (opt.bare || !people.length) return '';
      const d = people.filter(p => p.done).length;
      return ` <span class="jb-done">✓ ${d} / ${people.length} juonut</span>`;
    }
    function text(t) {
      Object.assign(txt, t || {}); if (opt.bare) return;
      root.querySelector('.jb-line').textContent = txt.line;
      root.querySelector('.jb-line').style.display = txt.line ? '' : 'none';
      root.querySelector('h2').textContent = txt.title;
      root.querySelector('p').innerHTML = txt.sub + counter();
    }
    function label(p, s) {
      const base = s.own ? cap1(s.name) : s.name;
      return (p.host ? 'Juontaja · ' : '') + base + (p.done && p.f != null ? ' · ' + fi(p.f) + ' s' : '');
    }
    function seat(p, i, anim, step = 160) {
      const s = seatOf.get(p.id) || { tuple: FALLBACK, name: FALLBACK[1] }, [file, , scale, foot] = s.tuple;
      const tok = p.token ?? (String(p.name || '?').trim().charAt(0).toUpperCase() || '?');
      return `<li class="jb-seat${p.host ? ' host' : ''}${p.done ? ' done' : ''}" data-id="${esc(p.id)}" style="--d:${anim ? 200 + i * step : 0}ms${anim ? '' : ';animation:none'}">
<div class="jb-pad"><img class="jb-glass" src="baari/${encodeURI(file)}.webp" alt="" decoding="async" style="--scale:${scale};--foot:${foot}">${p.n > 1 ? `<span class="jb-x">×${p.n}</span>` : ''}</div>
<div class="jb-plate"><span class="jb-token"${p.tokBg ? ` style="--tok:${esc(p.tokBg)}"` : ''}>${esc(tok)}</span><b class="jb-name" dir="auto" title="${esc(p.name)}">${esc(p.name)}</b><small class="jb-drink" dir="auto">${esc(label(p, s))}</small>${p.why ? `<small class="jb-why">${esc(p.why)}</small>` : ''}</div></li>`;
    }
    function draw(list, anim, rows) { // list = taulukko pöytiä (rivejä)
      root.classList.toggle('rows', rows > 1); root.style.setProperty('--rows', rows);
      let k = 0;
      row.innerHTML = list.map(tb => `<ol style="--seats:${Math.max(1, Math.max(...list.map(t => t.length)))}">${tb.map(p => seat(p, k++, anim, rows > 1 ? 60 : 160)).join('')}</ol>`).join('');
    }
    function capacity() { const w = root.clientWidth || host.clientWidth || innerWidth; return Math.max(2, Math.min(7, Math.floor(w / 175))); }
    function plan(list, round) { // juomat valitaan kerran kierrokselle
      const fresh = list.filter(p => !seatOf.has(p.id));
      if (fresh.length) {
        let t = [];
        try { t = BiisiSeats.plan(fresh.map(p => ({ id: p.id, name: p.name, drinkName: p.drink || undefined })), 99, round || 0)[0] || []; } catch {}
        fresh.forEach((p, i) => { const r = t[i]; seatOf.set(p.id, Object.assign(r ? { tuple: r.drink, name: r.drinkName, own: r.reason !== 'rotation' } : { tuple: FALLBACK, name: FALLBACK[1] }, { src: p.drink || '' })); });
      }
    }
    function split(list, cap) { // 7 = 4+3 … tasaiset pöydät
      const n = Math.ceil(list.length / cap), base = Math.floor(list.length / n), out = []; let st = 0;
      for (let i = 0; i < n; i++) { const c = base + (i < list.length % n ? 1 : 0); out.push(list.slice(st, st + c)); st += c; }
      return out;
    }
    function dots(i, n, lbl) {
      pager.hidden = n < 2; root.classList.toggle('paged', n > 1); if (n < 2) return;
      pager.innerHTML = `<span>${esc(lbl)}</span>` + Array.from({ length: n }, (_, j) => `<i class="${j === i ? 'cur' : ''}"></i>`).join('');
    }
    let view = { mode: 'one', page: 0 };
    let shownCb = null, shownT = 0, cdT = [];
    const settle = n => 200 + n * 160 + 900;
    function shown(ms) { clearTimeout(shownT); if (!shownCb) return; const cb = shownCb; shownCb = null; shownT = setTimeout(cb, ms); }
    function group(page, anim) { // yhteiskuva: enintään 4 riviä kerrallaan, isommat ryhmät vaihtuvat itsestään
      const pages = []; for (let i = 0; i < tables.length; i += 4) pages.push(tables.slice(i, i + 4));
      page = page % pages.length; view = { mode: 'group', page };
      draw(pages[page], anim, pages[page].length); dots(page, pages.length, pages.length > 1 ? 'Kaikki juojat' : '');
      shown(200 + pages[page].flat().length * 60 + 900);
      if (pages.length > 1) T = setTimeout(() => group(page + 1, true), 7000);
    }
    function tour(i) {
      if (i >= tables.length) return group(0, true);
      view = { mode: 'tour', page: i };
      draw([tables[i]], true, 1); dots(i, tables.length, 'Pöytä ' + (i + 1) + ' / ' + tables.length);
      T = setTimeout(() => tour(i + 1), 1300 + tables[i].length * 420);
    }
    // o.onShown: kutsutaan kerran, kun kaikki pöydät on esitelty (pöytäkierros + yhteiskuva). Juominen alkaa vasta sen jälkeen.
    function set(list, o = {}) {
      stop(); if (o.onShown) { clearTimeout(shownT); shownCb = o.onShown; }
      people = merge(list); seatOf = new Map(); plan(people, o.round);
      const cap = capacity(); tables = people.length ? split(people, cap) : [];
      text();
      if (!people.length) { row.innerHTML = ''; dots(0, 1); shown(0); return; }
      if (tables.length === 1) { view = { mode: 'one', page: 0 }; draw(tables, o.anim !== false, 1); dots(0, 1); shown(o.anim !== false ? settle(people.length) : 0); }
      else tour(0);
    }
    // lähtölaskenta 3–2–1–KIPPIS! pöydän keskellä (ei bare-tilassa: Labyrintilla on oma), sitten cb()
    function countdown(cb, tick) {
      cdT.forEach(clearTimeout); cdT = [];
      let el = root.querySelector('.jb-count'); if (!el) { el = document.createElement('div'); el.className = 'jb-count'; root.append(el); }
      ['3', '2', '1', 'KIPPIS!'].forEach((t, i) => cdT.push(setTimeout(() => {
        el.textContent = t; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); tick?.(i);
        if (i === 3) cb?.();
      }, i * 850)));
    }
    function update(list) {
      list = merge(list);
      const same = list.length === people.length && list.every(p => seatOf.has(p.id) && (seatOf.get(p.id).src || '') === (p.drink || ''));
      if (!same) return set(list, { anim: false });
      people = list; const byId = new Map(people.map(p => [String(p.id), p]));
      tables = tables.map(tb => tb.map(p => byId.get(String(p.id)) || p));
      root.querySelectorAll('.jb-seat').forEach(li => {
        const p = byId.get(li.dataset.id); if (!p) return; const was = li.classList.contains('done');
        li.classList.toggle('done', !!p.done); if (p.done !== was) li.querySelector('.jb-drink').textContent = label(p, seatOf.get(p.id) || { name: '' });
      });
      text();
    }
    return { el: root, set, update, text, countdown, stop() { stop(); clearTimeout(shownT); shownCb = null; cdT.forEach(clearTimeout); }, destroy() { stop(); clearTimeout(shownT); cdT.forEach(clearTimeout); root.remove(); } };
  }
  const CSS = "/* JomaBaari: Biisivisan Baari-70-juomapöytä muille peleille (Ristinolla, Megaruksi, Labyrintti) */\n.jb,.jb *{box-sizing:border-box}\n.jb{--gold:#ffcd83;--paper:#fff1d2;--acc:#ffc94a;--unit:clamp(15px,1.3vw,30px);\n  position:relative;isolation:isolate;overflow:hidden;container-type:size;width:100%;\n  background:#130b06;color:var(--paper);font:500 var(--unit)/1.3 \"Segoe UI\",system-ui,sans-serif;border-radius:18px;\n  box-shadow:0 24px 60px rgba(0,0,0,.55),inset 0 0 0 1px #8e653b70}\n.jb:before,.jb:after{content:\"\";position:absolute;inset:0;z-index:-2;pointer-events:none}\n.jb:before{background:radial-gradient(ellipse at 50% 11%,#0d0605d6,transparent 58%),\n  linear-gradient(180deg,#0d060544,transparent 48%,transparent 77%,#100902d9),url(\"baari/01-Savubaari.webp\") center center/cover no-repeat}\n.jb:after{inset:72% 0 0;background:linear-gradient(180deg,#28150c00,#1b0904ae 76%,#0f0805 100%),\n  url(\"baari/02-Tammipöytä.webp\") center 35%/max(650px,50%) 250% repeat-x;\n  -webkit-mask-image:linear-gradient(transparent,#000 46%);mask-image:linear-gradient(transparent,#000 46%);z-index:-1}\n.jb.bare{background:transparent;box-shadow:none;border-radius:0}\n.jb.bare:before{display:none}\n.jb-title{text-align:center;position:absolute;inset:5% 3% auto;text-shadow:0 2px 6px #0e0504c9,0 6px 26px #090300;z-index:2}\n.jb-line{display:flex;justify-content:center;align-items:center;gap:1em;font-size:.78em;letter-spacing:.28em;\n  text-indent:.28em;font-weight:800;text-transform:uppercase;color:var(--gold)}\n.jb-line:before,.jb-line:after{content:\"\";width:3.2em;height:1px;background:var(--gold);flex:none}\n.jb-title h2{color:var(--paper);font:italic 700 clamp(30px,min(5.2cqw,9.5cqh),104px)/1.08 Georgia,serif;letter-spacing:-.05em;margin:.16em 0 .12em}\n.jb-title p{margin:0;font-weight:650;letter-spacing:.015em;word-spacing:.15em;color:#ffe4bc;font-size:clamp(15px,1.25cqw,26px)}\n.jb-title p code{color:var(--acc);font-weight:900;font-size:1.1em;font-family:inherit}\n.jb-title .jb-done{display:inline-block;margin-left:.6em;padding:.1em .6em;border-radius:999px;background:#0b2e1ccc;border:1px solid #2ee88f;color:#bff7d8;font-weight:800}\n.jb-row{position:absolute;inset:auto 0 8%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:1.6cqh}\n.jb ol{display:grid;grid-template-columns:repeat(var(--seats),minmax(0,1fr));gap:1cqw;width:min(84%,calc(var(--seats) * 26cqw));padding:0;margin:0;list-style:none}\n.jb-seat{position:relative;min-width:0;display:grid;grid-template-rows:1fr auto;align-content:end;animation:jbseat .5s cubic-bezier(.15,.88,.25,1.1) var(--d,0ms) both}\n@keyframes jbseat{from{opacity:0;transform:translateY(-34px)}}\n.jb-pad{position:relative;height:min(var(--padh,30cqh),calc(82cqw / var(--seats)));margin-bottom:2.6cqh}\n.jb-pad:before,.jb-pad:after{content:\"\";position:absolute;left:50%;bottom:-1.7cqh;transform:translateX(-50%);border-radius:100%}\n.jb-pad:before{height:4.4cqh;width:min(85%,24cqh);border:1px solid #ffd68482;\n  background:linear-gradient(#1a0d06a8,#51280c42),url(\"baari/02-Tammipöytä.webp\") 50% 50%/220% auto;\n  box-shadow:0 .3cqh #2a1209,0 .55cqh 0 #9c5e22,0 .9cqh .7cqh .18cqh #090403cd,inset 0 0 0 2px #170804}\n.jb-pad:after{height:4.4cqh;width:min(88%,25cqh);background:radial-gradient(ellipse,#000e 4%,#0e050481 46%,transparent 72%)}\n.jb-glass{z-index:1;position:absolute;left:50%;bottom:0;height:calc(100% * var(--scale));width:auto;max-width:none;\n  transform:translate(-50%,calc(100% * var(--foot)));filter:drop-shadow(.3em .16em .18em #170702b8);transition:transform .6s,filter .6s,opacity .6s}\n.jb-x{position:absolute;z-index:2;right:4%;top:2%;padding:.1em .45em;border-radius:999px;background:#ff3b5c;color:#fff;font-weight:900;font-size:.8em;box-shadow:0 4px 12px #0008}\n.jb-plate{display:flex;flex-direction:column;justify-content:center;align-items:center;align-self:stretch;min-height:clamp(74px,12cqh,170px);\n  padding:.55em .4em .6em;text-align:center;isolation:isolate;gap:.22em;position:relative;\n  border-radius:8px;background:linear-gradient(115deg,#100b07e8,#2a170be5 48%,#100805ef);\n  box-shadow:0 6px 12px #080301b8,inset 0 0 0 1px #eebe73aa,inset 0 0 0 4px #271207,inset 0 0 0 5px #bf8d493f}\n.jb-name{font-size:clamp(14px,1.4cqw,30px);max-width:100%;font-weight:750;line-height:1.04;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.jb-drink{color:var(--gold);line-height:1.15;font-size:clamp(12px,.95cqw,21px);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.jb-why{color:#d9b98e;opacity:.85;line-height:1.1;font-size:clamp(10px,.8cqw,17px);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.jb-token{position:absolute;top:-.9em;left:50%;transform:translateX(-50%);width:1.75em;height:1.75em;display:grid;place-items:center;overflow:hidden;font-weight:900;font-size:.78em;color:#251203;\n  background:var(--tok,linear-gradient(130deg,#ffe4a6,#d69a55));box-shadow:0 1px 5px black,inset 0 0 0 2px #2b110771;border-radius:50%}\n.jb-seat.host .jb-plate{box-shadow:0 0 18px #ffc94a66,0 6px 12px #080301b8,inset 0 0 0 1px var(--acc),inset 0 0 0 4px #271207}\n.jb-seat.host .jb-token{background:linear-gradient(130deg,#fff1c2,var(--acc))}\n.jb-seat.done .jb-glass{transform:translate(-50%,calc(100% * var(--foot))) rotate(-13deg);filter:grayscale(.75) brightness(.62) drop-shadow(.3em .16em .18em #170702b8);opacity:.85}\n.jb-seat.done .jb-plate{background:linear-gradient(115deg,#0b2e1c,#14633c 50%,#0b2e1c);box-shadow:0 6px 12px #080301b8,inset 0 0 0 1px #2ee88f,inset 0 0 0 4px #0b2e1c}\n.jb-seat.done .jb-plate:after{content:\"✓\";position:absolute;top:-14px;right:-10px;width:30px;height:30px;border-radius:50%;background:#2ee88f;color:#03140b;display:grid;place-items:center;font:900 17px system-ui,sans-serif;animation:jbpop .4s both}\n@keyframes jbpop{from{transform:scale(0)}}\n.jb-seat.done .jb-drink,.jb-seat.done .jb-why{color:#bff7d8}\n.jb-ash,.jb-shots{display:none;position:absolute;bottom:22cqh;max-height:22cqh;z-index:-1;filter:drop-shadow(0 .3em .3em #110501b9)}\n.jb-ash{left:-3%;width:16%}.jb-shots{right:-1%;width:16%}\n.jb-pager{position:absolute;bottom:1.4%;inset-inline:0;display:flex;justify-content:center;align-items:center;gap:.5em;font-size:.8em;font-weight:800;color:var(--gold);letter-spacing:.08em}\n.jb-pager i{width:.6em;height:.6em;border-radius:50%;background:#ffcd8355}\n.jb-pager i.cur{background:var(--gold);box-shadow:0 0 8px var(--gold)}\n.jb-pager[hidden]{display:none}\n/* yhteiskuva: kaikki juojat kerralla monessa rivissä */\n.jb.rows .jb-pad{--padh:calc(47cqh / var(--rows) - 4cqh);margin-bottom:1.8cqh}\n.jb.rows .jb-plate{min-height:0;padding:.32em .3em .36em 2.1em;gap:.1em;align-items:flex-start;text-align:left}\n.jb.rows .jb-token{top:50%;left:.35em;transform:translateY(-50%);font-size:.7em}\n.jb.rows .jb-name{font-size:clamp(12px,1.2cqw,24px)}\n.jb.rows .jb-why{display:none}\n.jb.rows .jb-row{bottom:4%}\n.jb.rows .jb-title h2{font-size:clamp(24px,min(4cqw,7cqh),80px)}\n.jb.bare .jb-row{bottom:var(--jb-bottom,9%)}\n/* pöytien kierto: rivit ylemmäs, ettei sivunumero osu kyltteihin */\n.jb.paged .jb-row{bottom:max(9%,40px)}\n@container(max-aspect-ratio: 3/2){ .jb-ash,.jb-shots{display:block} }\n@container(max-height:520px){ .jb-title{top:3%} .jb-title h2{font-size:clamp(24px,8cqh,60px)} .jb:not(.paged) .jb-row{bottom:5%} .jb-pad{--padh:24cqh} .jb-plate{min-height:0;padding-block:.4em} }\n.jb-count{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);z-index:4;pointer-events:none;opacity:0;font:italic 900 clamp(70px,22cqh,230px)/1 Georgia,serif;color:var(--acc);text-shadow:0 0 60px #ffc94ab3,0 10px 40px #000}\n.jb-count.pop{animation:jbcnt .85s cubic-bezier(.2,1.4,.4,1) both}\n@keyframes jbcnt{0%{transform:translate(-50%,-50%) scale(2.1);opacity:0}25%{opacity:1}75%{opacity:1}100%{transform:translate(-50%,-50%) scale(1);opacity:0}}\n.jb-title .jb-wait{display:inline-block;margin-left:.6em;padding:.1em .6em;border-radius:999px;background:#2e1d0bcc;border:1px solid var(--acc);color:#ffe4bc;font-weight:800}\n@media(prefers-reduced-motion:reduce){.jb *{animation:none!important;transition:none!important}}\n";
  window.JomaBaari = { create, drink };
})();
