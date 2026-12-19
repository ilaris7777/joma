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
    [75,/piima|kefii?ri|kefir|buttermilk|filmjolk|karnmjolk/],
    [70,/maito|maitoa|valio|milk|kaurajuoma|soijajuoma|proteiin|hera(juoma|prote)|palautusjuoma|ayran/],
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
