# Wiki-visan lisähaut (Ilari 2026-12-18: uudet aiheet ja vertailut). LAB(?x) -> suomenkielinen nimi pakollisena, OLAB(?x) valinnaisena.
import re
def _lab(m, opt):
    v = m.group(1); s = f'{v} rdfs:label {v}L. FILTER(lang({v}L)="fi")'
    return f'OPTIONAL{{{s}}}' if opt else s
def fx(q): return re.sub(r'OLAB\((\?\w+)\)', lambda m: _lab(m, True), re.sub(r'(?<!O)LAB\((\?\w+)\)', lambda m: _lab(m, False), q))
Q2 = {}
Q2['planets'] = '''SELECT ?p ?pL ?mass ?dist ?rad ?temp ?per ?img ?sl WHERE {
 VALUES ?p { wd:Q308 wd:Q313 wd:Q2 wd:Q111 wd:Q319 wd:Q193 wd:Q324 wd:Q332 wd:Q339 wd:Q596 wd:Q405 wd:Q3134 wd:Q3169 wd:Q3143 wd:Q3123 wd:Q3359 wd:Q3303 wd:Q15037 wd:Q1385 wd:Q3343 wd:Q3338 wd:Q3322 }
 LAB(?p) ?p wikibase:sitelinks ?sl.
 OPTIONAL{?p p:P2067/psn:P2067/wikibase:quantityAmount ?mass} OPTIONAL{?p p:P2233/psn:P2233/wikibase:quantityAmount ?dist}
 OPTIONAL{?p p:P2120/psn:P2120/wikibase:quantityAmount ?rad} OPTIONAL{?p p:P2076/psn:P2076/wikibase:quantityAmount ?temp}
 OPTIONAL{?p p:P2146/psn:P2146/wikibase:quantityAmount ?per} OPTIONAL{?p wdt:P18 ?img} }'''
Q2['stars'] = '''SELECT ?s ?sL ?dist ?con ?conL ?sl ?img WHERE { ?s wdt:P31/wdt:P279* wd:Q523; wikibase:sitelinks ?sl. FILTER(?sl>=35)
 LAB(?s) OPTIONAL{?s p:P2583/psn:P2583/wikibase:quantityAmount ?dist} OPTIONAL{?s wdt:P59 ?con. LAB(?con)} OPTIONAL{?s wdt:P18 ?img} }'''
Q2['missions'] = '''SELECT ?m ?mL ?date ?op ?opL ?sl WHERE { VALUES ?t { wd:Q2133344 wd:Q752783 wd:Q40218 wd:Q26529 wd:Q697175 } ?m wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=25)
 LAB(?m) OPTIONAL{?m wdt:P619 ?date} OPTIONAL{?m wdt:P137 ?op. LAB(?op)} }'''
Q2['dishes'] = '''SELECT ?d ?dL ?co ?coL ?sl ?img WHERE { VALUES ?t { wd:Q746549 wd:Q10943 wd:Q134768 wd:Q2095 wd:Q4382945 wd:Q16917 } ?d wdt:P31/wdt:P279? ?t; wdt:P495 ?co; wikibase:sitelinks ?sl. FILTER(?sl>=18)
 LAB(?d) LAB(?co) OPTIONAL{?d wdt:P18 ?img} }'''
Q2['drinks'] = '''SELECT ?d ?dL ?co ?coL ?abv ?sl ?img ?t ?tL WHERE { VALUES ?t { wd:Q134768 wd:Q44 wd:Q282 wd:Q154 wd:Q14079 wd:Q1347 wd:Q8486 wd:Q156 } ?d wdt:P279|wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=12)
 LAB(?d) LAB(?t) OPTIONAL{?d wdt:P495 ?co. LAB(?co)} OPTIONAL{?d wdt:P2665 ?abv} OPTIONAL{?d wdt:P18 ?img} }'''
Q2['coa'] = '''SELECT ?c ?cL ?coa ?sl WHERE { { ?c wdt:P31 wd:Q856076 } UNION { ?c wdt:P31 wd:Q3624078 } ?c wdt:P94 ?coa; wikibase:sitelinks ?sl. FILTER NOT EXISTS{?c wdt:P576 ?e} LAB(?c) }'''
Q2['organs'] = '''SELECT ?o ?oL ?sys ?sysL ?sl ?img WHERE { VALUES ?t { wd:Q712378 wd:Q265868 wd:Q4936952 wd:Q7365 } ?o wdt:P31|wdt:P279 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=30)
 LAB(?o) OPTIONAL{?o wdt:P361 ?sys. ?sys wdt:P31|wdt:P279 wd:Q712604. LAB(?sys)} OPTIONAL{?o wdt:P18 ?img} }'''
Q2['languages'] = '''SELECT ?l ?lL ?sp ?fam ?famL ?ws ?wsL ?sl WHERE { ?l wdt:P31 wd:Q1288568; wikibase:sitelinks ?sl. FILTER(?sl>=80)
 LAB(?l) OPTIONAL{?l wdt:P1098 ?sp} OPTIONAL{?l wdt:P279 ?fam. LAB(?fam)} OPTIONAL{?l wdt:P282 ?ws. LAB(?ws)} }'''
Q2['offlang'] = '''SELECT ?c ?cL ?l ?lL WHERE { { ?c wdt:P463 wd:Q1065 } UNION { ?c wdt:P31 wd:Q3624078 } ?c wdt:P37 ?l. LAB(?c) LAB(?l) }'''
Q2['carbrands'] = '''SELECT ?b ?bL ?co ?coL ?inc ?fd ?fdL ?par ?parL ?logo ?sl WHERE { VALUES ?t { wd:Q786820 wd:Q936518 } ?b wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=25)
 LAB(?b) OPTIONAL{?b wdt:P17 ?co. LAB(?co)} OPTIONAL{?b wdt:P571 ?inc} OPTIONAL{?b wdt:P112 ?fd. LAB(?fd)} OPTIONAL{?b wdt:P749 ?par. LAB(?par)} OPTIONAL{?b wdt:P154 ?logo} }'''
Q2['carmodels'] = '''SELECT ?m ?mL ?mk ?mkL ?inc ?sp ?sl ?img WHERE { ?m wdt:P31 wd:Q3231690; wdt:P176 ?mk; wikibase:sitelinks ?sl. FILTER(?sl>=20)
 LAB(?m) LAB(?mk) OPTIONAL{?m wdt:P571 ?inc} OPTIONAL{?m p:P2052/psn:P2052/wikibase:quantityAmount ?sp} OPTIONAL{?m wdt:P18 ?img} }'''
Q2['videogames'] = '''SELECT ?g ?gL ?dev ?devL ?date ?ser ?serL ?sl ?img WHERE { ?g wdt:P31 wd:Q7889; wikibase:sitelinks ?sl. FILTER(?sl>=45)
 OLAB(?g) OPTIONAL{?g wdt:P178 ?dev. OLAB(?dev)} OPTIONAL{?g wdt:P577 ?date} OPTIONAL{?g wdt:P179 ?ser. OLAB(?ser)} OPTIONAL{?g rdfs:label ?en FILTER(lang(?en)="en")} }'''
Q2['consoles'] = '''SELECT ?g ?gL ?mk ?mkL ?date ?sl ?img WHERE { VALUES ?t { wd:Q8076 wd:Q941818 } ?g wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=25)
 LAB(?g) OPTIONAL{?g wdt:P176 ?mk. LAB(?mk)} OPTIONAL{?g wdt:P571|wdt:P577 ?date} OPTIONAL{?g wdt:P18 ?img} }'''
Q2['boardgames'] = '''SELECT ?g ?gL ?date ?sl WHERE { ?g wdt:P31 wd:Q131436; wikibase:sitelinks ?sl. FILTER(?sl>=25) LAB(?g) OPTIONAL{?g wdt:P571|wdt:P577 ?date} }'''
Q2['monarchs'] = '''SELECT ?p ?pL ?o ?oL ?s ?e ?sl WHERE { VALUES ?o { wd:Q18810062 wd:Q9134365 wd:Q12097 wd:Q182553 wd:Q7398380 wd:Q3847454 wd:Q16941398 wd:Q3507283 wd:Q30524719 wd:Q12379021 wd:Q2566 wd:Q166382 }
 ?p p:P39 ?st. ?st ps:P39 ?o. OPTIONAL{?st pq:P580 ?s} OPTIONAL{?st pq:P582 ?e} ?p wikibase:sitelinks ?sl. LAB(?p) LAB(?o) }'''
Q2['offices_lbl'] = '''SELECT ?o ?oL WHERE { VALUES ?o { wd:Q18810062 wd:Q9134365 wd:Q12097 wd:Q182553 wd:Q7398380 wd:Q3847454 wd:Q16941398 wd:Q3507283 wd:Q30524719 wd:Q12379021 wd:Q2566 wd:Q166382 } OLAB(?o) }'''
Q2['seas'] = '''SELECT ?s ?sL ?area ?depth ?sl WHERE { VALUES ?t { wd:Q165 wd:Q9430 } ?s wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=40) LAB(?s)
 OPTIONAL{?s p:P2046/psn:P2046/wikibase:quantityAmount ?area} OPTIONAL{?s p:P4511/psn:P4511/wikibase:quantityAmount ?depth} }'''
Q2['euroentries'] = '''SELECT ?e ?eL ?pf ?pfL ?co ?coL ?con ?conL ?pl ?sl WHERE { ?e wdt:P31 wd:Q30623;
  p:P1344 ?st. ?st ps:P1344 ?con. OPTIONAL{?st pq:P1352 ?pl} ?e wikibase:sitelinks ?sl. FILTER(?sl>=12)
 LAB(?e) OPTIONAL{?e wdt:P175 ?pf. LAB(?pf)} OPTIONAL{?e wdt:P495 ?co. LAB(?co)} OLAB(?con) }'''
for k in Q2: Q2[k] = fx(Q2[k])
Q2['stars'] = fx('''SELECT ?s ?sL ?dist ?con ?conL ?sl WHERE { ?s wdt:P31 wd:Q523; wikibase:sitelinks ?sl. FILTER(?sl>=40)
 LAB(?s) OPTIONAL{?s p:P2583/psn:P2583/wikibase:quantityAmount ?dist} OPTIONAL{?s wdt:P59 ?con. LAB(?con)} }''')
Q2['dishes'] = fx('''SELECT ?d ?dL ?co ?coL ?sl ?img WHERE { ?d wdt:P31 wd:Q746549; wdt:P495 ?co; wikibase:sitelinks ?sl. FILTER(?sl>=20)
 LAB(?d) LAB(?co) OPTIONAL{?d wdt:P18 ?img} }''')
Q2['cheeses'] = fx('''SELECT ?d ?dL ?co ?coL ?sl WHERE { ?d wdt:P279 wd:Q10943; wdt:P495 ?co; wikibase:sitelinks ?sl. FILTER(?sl>=12) LAB(?d) LAB(?co) }''')
Q2['consoles'] = fx('''SELECT ?g ?gL ?mk ?mkL ?date ?sl WHERE { ?g wdt:P31/wdt:P279* wd:Q8076; wikibase:sitelinks ?sl. FILTER(?sl>=30)
 LAB(?g) OPTIONAL{?g wdt:P176 ?mk. LAB(?mk)} OPTIONAL{?g wdt:P571|wdt:P577 ?date} }''')
Q2['euroentries'] = fx('''SELECT ?e ?eL ?pf ?pfL ?co ?coL ?con ?pl WHERE { ?con wdt:P179 wd:Q276. ?e p:P1344 ?st. ?st ps:P1344 ?con. OPTIONAL{?st pq:P1352 ?pl}
 ?e wikibase:sitelinks ?sl. FILTER(?sl>=10) OLAB(?e) OPTIONAL{?e rdfs:label ?eE FILTER(lang(?eE)="en")} OPTIONAL{?e wdt:P175 ?pf. LAB(?pf)} OPTIONAL{?e wdt:P495 ?co. LAB(?co)} }''')
Q2['royals'] = fx('''SELECT ?p ?pL ?b ?d ?cz ?czL ?sl ?img WHERE { ?p wdt:P106 wd:Q116; wikibase:sitelinks ?sl. FILTER(?sl>=60)
 LAB(?p) OPTIONAL{?p wdt:P569 ?b} OPTIONAL{?p wdt:P570 ?d} OPTIONAL{?p wdt:P27 ?cz. LAB(?cz)} OPTIONAL{?p wdt:P18 ?img} }''')
