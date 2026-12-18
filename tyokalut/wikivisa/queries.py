FI = 'FILTER(lang({v})="fi")'
def lab(v, opt=False):
    s = f'{v} rdfs:label {v}L {FI.format(v=v+"L")}.'
    return f'OPTIONAL{{{s}}}' if opt else s
Q = {}
Q['countries'] = f'''SELECT ?c ?cL ?cap ?capL ?cont ?contL ?pop ?area ?flag ?sl ?cur ?curL ?hi ?hiL ?code WHERE {{
 {{?c wdt:P463 wd:Q1065}} UNION {{?c wdt:P31 wd:Q3624078}} FILTER NOT EXISTS{{?c wdt:P576 ?e}} ?c wikibase:sitelinks ?sl.
 OPTIONAL{{?c wdt:P36 ?cap. {lab('?cap')}}} OPTIONAL{{?c wdt:P30 ?cont. {lab('?cont')}}}
 OPTIONAL{{?c wdt:P1082 ?pop}} OPTIONAL{{?c wdt:P2046 ?area}} OPTIONAL{{?c wdt:P41 ?flag}} OPTIONAL{{?c wdt:P297 ?code}}
 OPTIONAL{{?c wdt:P38 ?cur. {lab('?cur')}}} OPTIONAL{{?c wdt:P610 ?hi. {lab('?hi')}}}
 {lab('?c')} }}'''
Q['cities'] = f'''SELECT ?c ?cL ?co ?coL ?pop ?sl ?img WHERE {{
 ?c wdt:P31 wd:Q1549591; wdt:P17 ?co; wdt:P1082 ?pop; wikibase:sitelinks ?sl. FILTER(?sl>=70 && ?pop>300000)
 {lab('?c')} {lab('?co')} OPTIONAL{{?c wdt:P18 ?img}} }}'''
Q['kunnat'] = f'''SELECT ?c ?cL ?pop ?area ?r ?rL ?sl WHERE {{
 ?c wdt:P31 wd:Q856076; wikibase:sitelinks ?sl. FILTER NOT EXISTS{{?c wdt:P576 ?e}}
 OPTIONAL{{?c wdt:P1082 ?pop}} OPTIONAL{{?c wdt:P2046 ?area}}
 OPTIONAL{{?c wdt:P131 ?r. ?r wdt:P31 wd:Q193512. {lab('?r')}}} {lab('?c')} }}'''
Q['mountains'] = f'''SELECT ?c ?cL ?el ?co ?coL ?sl ?img WHERE {{
 ?c wdt:P31 wd:Q8502; wdt:P2044 ?el; wikibase:sitelinks ?sl. FILTER(?sl>=30)
 {lab('?c')} OPTIONAL{{?c wdt:P17 ?co. {lab('?co')}}} OPTIONAL{{?c wdt:P18 ?img}} }}'''
Q['rivers'] = f'''SELECT ?c ?cL ?len ?sl ?img ?co ?coL WHERE {{
 ?c wdt:P31 wd:Q4022; wdt:P2043 ?len; wikibase:sitelinks ?sl. FILTER(?sl>=35)
 {lab('?c')} OPTIONAL{{?c wdt:P18 ?img}} OPTIONAL{{?c wdt:P17 ?co. {lab('?co')}}} }}'''
Q['lakes'] = f'''SELECT ?c ?cL ?area ?sl ?img ?co ?coL WHERE {{
 ?c wdt:P31/wdt:P279? wd:Q23397; wdt:P2046 ?area; wikibase:sitelinks ?sl. FILTER(?sl>=30)
 {lab('?c')} OPTIONAL{{?c wdt:P18 ?img}} OPTIONAL{{?c wdt:P17 ?co. {lab('?co')}}} }}'''
Q['finlakes'] = f'''SELECT ?c ?cL ?area ?sl WHERE {{
 ?c wdt:P31/wdt:P279? wd:Q23397; wdt:P17 wd:Q33; wdt:P2046 ?area; wikibase:sitelinks ?sl. FILTER(?sl>=8)
 {lab('?c')} }}'''
Q['islands'] = f'''SELECT ?c ?cL ?area ?sl ?co ?coL WHERE {{
 ?c wdt:P31 wd:Q23442; wdt:P2046 ?area; wikibase:sitelinks ?sl. FILTER(?sl>=50)
 {lab('?c')} OPTIONAL{{?c wdt:P17 ?co. {lab('?co')}}} }}'''
PERSON = '''?p wdt:P31 wd:Q5; wikibase:sitelinks ?sl. {F}
 OPTIONAL{{?p wdt:P569 ?b}} OPTIONAL{{?p wdt:P570 ?d}} OPTIONAL{{?p wdt:P27 ?cz. ?cz rdfs:label ?czL FILTER(lang(?czL)="fi")}}
 OPTIONAL{{?p wdt:P106 ?oc. ?oc rdfs:label ?ocL FILTER(lang(?ocL)="fi")}} OPTIONAL{{?p wdt:P18 ?img}} OPTIONAL{{?p wdt:P21 ?g}}
 OPTIONAL{{?p wdt:P641 ?sp. ?sp rdfs:label ?spL FILTER(lang(?spL)="fi")}}
 OPTIONAL{{?p schema:description ?ds FILTER(lang(?ds)="fi")}}
 ?p rdfs:label ?pL FILTER(lang(?pL)="fi")'''
Q['people'] = 'SELECT ?p ?pL ?sl ?b ?d ?cz ?czL ?oc ?ocL ?img ?g ?sp ?spL ?ds WHERE { ' + PERSON.format(F='FILTER(?sl>=110)') + ' }'
Q['finpeople'] = 'SELECT ?p ?pL ?sl ?b ?d ?cz ?czL ?oc ?ocL ?img ?g ?sp ?spL ?ds WHERE { ?p wdt:P27 wd:Q33. ' + PERSON.format(F='FILTER(?sl>=22)') + ' }'
Q['athletes'] = 'SELECT ?p ?pL ?sl ?b ?d ?cz ?czL ?oc ?ocL ?img ?g ?sp ?spL ?ds WHERE { ?p wdt:P641 ?sp0. ' + PERSON.format(F='FILTER(?sl>=55)') + ' }'
Q['films'] = f'''SELECT ?f ?fL ?sl ?date ?dir ?dirL ?co ?coL WHERE {{
 ?f wdt:P31 wd:Q11424; wikibase:sitelinks ?sl. FILTER(?sl>=55)
 OPTIONAL{{?f wdt:P577 ?date}} OPTIONAL{{?f wdt:P57 ?dir. {lab('?dir')}}} OPTIONAL{{?f wdt:P495 ?co. {lab('?co')}}} {lab('?f')} }}'''
Q['finfilms'] = f'''SELECT ?f ?fL ?sl ?date ?dir ?dirL WHERE {{
 ?f wdt:P31 wd:Q11424; wdt:P495 wd:Q33; wikibase:sitelinks ?sl. FILTER(?sl>=7)
 OPTIONAL{{?f wdt:P577 ?date}} OPTIONAL{{?f wdt:P57 ?dir. {lab('?dir')}}} {lab('?f')} }}'''
Q['bands'] = f'''SELECT ?b ?bL ?sl ?inc ?co ?coL ?img WHERE {{
 ?b wdt:P31 wd:Q215380; wikibase:sitelinks ?sl. FILTER(?sl>=45)
 OPTIONAL{{?b wdt:P571 ?inc}} OPTIONAL{{?b wdt:P495 ?co. {lab('?co')}}} OPTIONAL{{?b wdt:P18 ?img}} {lab('?b')} }}'''
Q['finbands'] = f'''SELECT ?b ?bL ?sl ?inc ?img WHERE {{
 ?b wdt:P31 wd:Q215380; wdt:P495 wd:Q33; wikibase:sitelinks ?sl. FILTER(?sl>=8)
 OPTIONAL{{?b wdt:P571 ?inc}} OPTIONAL{{?b wdt:P18 ?img}} {lab('?b')} }}'''
Q['albums'] = f'''SELECT ?a ?aL ?sl ?date ?pf ?pfL WHERE {{
 ?a wdt:P31 wd:Q482994; wdt:P175 ?pf; wikibase:sitelinks ?sl. FILTER(?sl>=30)
 OPTIONAL{{?a wdt:P577 ?date}} {lab('?pf')} OPTIONAL{{?a rdfs:label ?aL FILTER(lang(?aL)="fi")}} OPTIONAL{{?a rdfs:label ?aE FILTER(lang(?aE)="en")}} BIND(COALESCE(?aL,?aE) AS ?aL2) }}'''
Q['finalbums'] = f'''SELECT ?a ?aL ?sl ?date ?pf ?pfL WHERE {{
 ?a wdt:P31 wd:Q482994; wdt:P175 ?pf; wikibase:sitelinks ?sl. ?pf wdt:P27|wdt:P495 wd:Q33. FILTER(?sl>=4)
 OPTIONAL{{?a wdt:P577 ?date}} {lab('?pf')} {lab('?a')} }}'''
Q['eurovision'] = f'''SELECT ?e ?eL ?date ?w ?wL ?loc ?locL ?wc ?wcL WHERE {{
 ?e wdt:P31 wd:Q276. OPTIONAL{{?e wdt:P585 ?date}} OPTIONAL{{?e wdt:P1346 ?w. {lab('?w')} OPTIONAL{{?w wdt:P27|wdt:P495 ?wc. {lab('?wc')}}}}}
 OPTIONAL{{?e wdt:P276 ?loc. {lab('?loc')}}} OPTIONAL{{?e rdfs:label ?eL FILTER(lang(?eL)="fi")}} }}'''
Q['olympics'] = f'''SELECT ?e ?eL ?t ?date ?loc ?locL ?co ?coL WHERE {{
 VALUES ?t {{wd:Q159821 wd:Q82414}} ?e wdt:P31 ?t. OPTIONAL{{?e wdt:P585 ?date}} OPTIONAL{{?e wdt:P580 ?date}}
 OPTIONAL{{?e wdt:P276 ?loc. {lab('?loc')}}} OPTIONAL{{?e wdt:P17 ?co. {lab('?co')}}} OPTIONAL{{?e rdfs:label ?eL FILTER(lang(?eL)="fi")}} }}'''
Q['worldcup'] = f'''SELECT ?e ?eL ?date ?w ?wL ?co ?coL WHERE {{
 ?e wdt:P3450 wd:Q19317. OPTIONAL{{?e wdt:P585 ?date}} OPTIONAL{{?e wdt:P580 ?date}} OPTIONAL{{?e wdt:P1346 ?w. {lab('?w')}}}
 OPTIONAL{{?e wdt:P17 ?co. {lab('?co')}}} OPTIONAL{{?e rdfs:label ?eL FILTER(lang(?eL)="fi")}} }}'''
Q['hockeywc'] = f'''SELECT ?e ?eL ?date ?w ?wL ?co ?coL WHERE {{
 ?e wdt:P3450 wd:Q1059580. OPTIONAL{{?e wdt:P585 ?date}} OPTIONAL{{?e wdt:P580 ?date}} OPTIONAL{{?e wdt:P1346 ?w. {lab('?w')}}}
 OPTIONAL{{?e wdt:P17 ?co. {lab('?co')}}} OPTIONAL{{?e rdfs:label ?eL FILTER(lang(?eL)="fi")}} }}'''
Q['clubs'] = f'''SELECT ?c ?cL ?sl ?co ?coL ?city ?cityL ?inc ?lg ?lgL WHERE {{
 VALUES ?t {{wd:Q476028 wd:Q4498974 wd:Q13393265 wd:Q17156793}} ?c wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=40)
 OPTIONAL{{?c wdt:P17 ?co. {lab('?co')}}} OPTIONAL{{?c wdt:P159 ?city. {lab('?city')}}} OPTIONAL{{?c wdt:P571 ?inc}} OPTIONAL{{?c wdt:P118 ?lg. {lab('?lg')}}} {lab('?c')} }}'''
Q['wars'] = f'''SELECT ?w ?wL ?sl ?s ?e WHERE {{
 VALUES ?t {{wd:Q198 wd:Q178561 wd:Q124734 wd:Q7283 wd:Q3839081 wd:Q2223653}} ?w wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=45)
 OPTIONAL{{?w wdt:P580 ?s}} OPTIONAL{{?w wdt:P582 ?e}} OPTIONAL{{?w wdt:P585 ?s}} {lab('?w')} }}'''
Q['leaders'] = f'''SELECT ?o ?oL ?p ?pL ?s ?e WHERE {{
 VALUES ?o {{wd:Q11696 wd:Q29558 wd:Q14211 wd:Q191954 wd:Q19546 wd:Q218295 wd:Q4970706 wd:Q687075 wd:Q738695 wd:Q839078 wd:Q1048744}}
 ?p p:P39 ?st. ?st ps:P39 ?o. OPTIONAL{{?st pq:P580 ?s}} OPTIONAL{{?st pq:P582 ?e}} {lab('?p')} {lab('?o')} }}'''
Q['companies'] = f'''SELECT ?c ?cL ?sl ?inc ?co ?coL ?fd ?fdL WHERE {{
 VALUES ?t {{wd:Q4830453 wd:Q891723 wd:Q6881511 wd:Q783794 wd:Q786820}} ?c wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=45)
 OPTIONAL{{?c wdt:P571 ?inc}} OPTIONAL{{?c wdt:P17 ?co. {lab('?co')}}} OPTIONAL{{?c wdt:P112 ?fd. {lab('?fd')}}} {lab('?c')} }}'''
Q['fincompanies'] = f'''SELECT ?c ?cL ?sl ?inc WHERE {{
 ?c wdt:P31/wdt:P279* wd:Q4830453; wdt:P17 wd:Q33; wikibase:sitelinks ?sl. FILTER(?sl>=10)
 OPTIONAL{{?c wdt:P571 ?inc}} {lab('?c')} }}'''
Q['elements'] = f'''SELECT ?e ?eL ?sym ?n ?disc ?discL ?dd WHERE {{
 ?e wdt:P31 wd:Q11344; wdt:P246 ?sym; wdt:P1086 ?n. OPTIONAL{{?e wdt:P61 ?disc. {lab('?disc')}}} OPTIONAL{{?e wdt:P575 ?dd}} {lab('?e')} }}'''
Q['inventions'] = f'''SELECT ?i ?iL ?sl ?inv ?invL ?dd WHERE {{
 ?i wdt:P61 ?inv; wikibase:sitelinks ?sl. FILTER(?sl>=40) FILTER NOT EXISTS{{?i wdt:P31 wd:Q11344}}
 OPTIONAL{{?i wdt:P575 ?dd}} {lab('?inv')} {lab('?i')} ?inv wdt:P31 wd:Q5 }}'''
Q['books'] = f'''SELECT ?b ?bL ?sl ?au ?auL ?date WHERE {{
 VALUES ?t {{wd:Q7725634 wd:Q47461344 wd:Q8261 wd:Q571}} ?b wdt:P31 ?t; wdt:P50 ?au; wikibase:sitelinks ?sl. FILTER(?sl>=30)
 OPTIONAL{{?b wdt:P577 ?date}} {lab('?au')} {lab('?b')} }}'''
Q['paintings'] = f'''SELECT ?w ?wL ?sl ?cr ?crL ?img ?date WHERE {{
 ?w wdt:P31 wd:Q3305213; wdt:P170 ?cr; wdt:P18 ?img; wikibase:sitelinks ?sl. FILTER(?sl>=25)
 OPTIONAL{{?w wdt:P571 ?date}} {lab('?cr')} {lab('?w')} }}'''
Q['buildings'] = f'''SELECT ?b ?bL ?sl ?city ?cityL ?co ?coL ?h ?img ?inc WHERE {{
 VALUES ?t {{wd:Q11303 wd:Q12518 wd:Q570116 wd:Q839954 wd:Q2977 wd:Q16970 wd:Q12280 wd:Q4989906 wd:Q33506 wd:Q23413 wd:Q44539}}
 ?b wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=60)
 OPTIONAL{{?b wdt:P131 ?city. ?city wdt:P31/wdt:P279* wd:Q515. {lab('?city')}}} OPTIONAL{{?b wdt:P17 ?co. {lab('?co')}}} OPTIONAL{{?b wdt:P2048 ?h}} OPTIONAL{{?b wdt:P18 ?img}} OPTIONAL{{?b wdt:P571 ?inc}} {lab('?b')} }}'''
for cls, q in [('mammals', 'Q7377'), ('birds', 'Q5113'), ('fish', 'Q127282'), ('reptiles', 'Q10811'), ('insects', 'Q1390'), ('amphibians', 'Q10908')]:
    Q['tx_' + cls] = f'''SELECT ?t ?tL ?sl ?sci ?img ?par ?parL WHERE {{
 ?t wdt:P171+ wd:{q}; wdt:P105 wd:Q7432; wikibase:sitelinks ?sl. FILTER(?sl>=70) ?t wdt:P225 ?sci.
 OPTIONAL{{?t wdt:P18 ?img}} OPTIONAL{{?t wdt:P171 ?par. OPTIONAL{{?par rdfs:label ?parL FILTER(lang(?parL)="fi")}}}} {lab('?t')} }}'''
Q['people'] = '''SELECT ?p ?pL ?sl (SAMPLE(?b0) AS ?b) (SAMPLE(?d0) AS ?d) (SAMPLE(?g0) AS ?g) (SAMPLE(?img0) AS ?img) (SAMPLE(?ds0) AS ?ds) WHERE {
 ?p wdt:P31 wd:Q5; wikibase:sitelinks ?sl. FILTER(?sl>=120)
 ?p rdfs:label ?pL FILTER(lang(?pL)="fi")
 OPTIONAL{?p wdt:P569 ?b0} OPTIONAL{?p wdt:P570 ?d0} OPTIONAL{?p wdt:P21 ?g0} OPTIONAL{?p wdt:P18 ?img0} OPTIONAL{?p schema:description ?ds0 FILTER(lang(?ds0)="fi")}
} GROUP BY ?p ?pL ?sl'''
Q['eurovision'] = '''SELECT ?e ?eL ?date ?w ?wL ?loc ?locL WHERE {
 ?e wdt:P179 wd:Q276. OPTIONAL{?e wdt:P585 ?date} OPTIONAL{?e wdt:P1346 ?w. ?w rdfs:label ?wL FILTER(lang(?wL)="fi")}
 OPTIONAL{?e wdt:P276 ?loc. ?loc rdfs:label ?locL FILTER(lang(?locL)="fi")} OPTIONAL{?e rdfs:label ?eL FILTER(lang(?eL)="en")} }'''
Q['olympics'] = '''SELECT ?e ?eL ?t ?date ?loc ?locL ?co ?coL WHERE {
 VALUES ?t {wd:Q159821 wd:Q82414} ?e wdt:P31/wdt:P279? ?t. OPTIONAL{?e wdt:P585 ?date} OPTIONAL{?e wdt:P580 ?date}
 OPTIONAL{?e wdt:P276 ?loc. ?loc rdfs:label ?locL FILTER(lang(?locL)="fi")} OPTIONAL{?e wdt:P17 ?co. ?co rdfs:label ?coL FILTER(lang(?coL)="fi")} OPTIONAL{?e rdfs:label ?eL FILTER(lang(?eL)="en")} }'''
Q['hockeywc'] = '''SELECT ?e ?eL ?date ?w ?wL ?co ?coL WHERE {
 ?e wdt:P31 wd:Q1059580. OPTIONAL{?e wdt:P585 ?date} OPTIONAL{?e wdt:P580 ?date} OPTIONAL{?e wdt:P1346 ?w. ?w rdfs:label ?wL FILTER(lang(?wL)="fi")}
 OPTIONAL{?e wdt:P17 ?co. ?co rdfs:label ?coL FILTER(lang(?coL)="fi")} OPTIONAL{?e rdfs:label ?eL FILTER(lang(?eL)="en")} }'''
Q['fincompanies'] = '''SELECT ?c ?cL ?sl ?inc WHERE {
 VALUES ?t {wd:Q4830453 wd:Q891723 wd:Q6881511 wd:Q783794 wd:Q786820 wd:Q2085381 wd:Q1631111 wd:Q431289 wd:Q15911314}
 ?c wdt:P31 ?t; wdt:P17 wd:Q33; wikibase:sitelinks ?sl. FILTER(?sl>=9) ?c wdt:P571 ?inc. ?c rdfs:label ?cL FILTER(lang(?cL)="fi") }'''
Q['paintings'] = '''SELECT ?w ?wL ?sl ?cr ?crL ?img WHERE {
 ?w wdt:P31 wd:Q3305213; wikibase:sitelinks ?sl. FILTER(?sl>=30) ?w wdt:P170 ?cr; wdt:P18 ?img.
 ?cr rdfs:label ?crL FILTER(lang(?crL)="fi") ?w rdfs:label ?wL FILTER(lang(?wL)="fi") }'''
OCC = {'singer':('Q177220',70),'musician':('Q639669',60),'actor':('Q33999',80),'filmactor':('Q10800557',80),'footballer':('Q937857',70),'hockey':('Q11774891',30),
 'basketball':('Q3665646',50),'tennis':('Q10833314',50),'f1':('Q10841764',40),'athletics':('Q11513337',45),'boxer':('Q11338576',45),'xcski':('Q13382608',25),
 'skijump':('Q13382603',25),'politician':('Q82955',160),'physicist':('Q169470',70),'chemist':('Q593644',60),'mathematician':('Q170790',70),'writer':('Q36180',100),
 'painter':('Q1028181',80),'composer':('Q36834',75),'director':('Q2526255',70),'philosopher':('Q4964182',80),'explorer':('Q11900058',50),'inventor':('Q205375',50),
 'astronaut':('Q11631',50),'chess':('Q10873124',40),'rapper':('Q2252262',50),'cyclist':('Q2309784',40),'swimmer':('Q10843402',40),'alpine':('Q4144610',30),'rally':('Q10842936',20),'biathlete':('Q16029547',25)}
for k,(q,t) in OCC.items():
    Q['oc_'+k] = f'''SELECT ?p ?pL ?sl (SAMPLE(?b0) AS ?b) (SAMPLE(?d0) AS ?d) (SAMPLE(?g0) AS ?g) (SAMPLE(?img0) AS ?img) (SAMPLE(?ds0) AS ?ds) (SAMPLE(?cz0) AS ?cz) (SAMPLE(?czL0) AS ?czL) (SAMPLE(?sp0) AS ?sp) (SAMPLE(?spL0) AS ?spL) WHERE {{
 ?p wdt:P106 wd:{q}; wikibase:sitelinks ?sl. FILTER(?sl>={t}) ?p wdt:P31 wd:Q5.
 ?p rdfs:label ?pL FILTER(lang(?pL)="fi")
 OPTIONAL{{?p wdt:P569 ?b0}} OPTIONAL{{?p wdt:P570 ?d0}} OPTIONAL{{?p wdt:P21 ?g0}} OPTIONAL{{?p wdt:P18 ?img0}} OPTIONAL{{?p schema:description ?ds0 FILTER(lang(?ds0)="fi")}}
 OPTIONAL{{?p wdt:P27 ?cz0. ?cz0 rdfs:label ?czL0 FILTER(lang(?czL0)="fi")}} OPTIONAL{{?p wdt:P641 ?sp0. ?sp0 rdfs:label ?spL0 FILTER(lang(?spL0)="fi")}}
}} GROUP BY ?p ?pL ?sl'''
Q['olympics'] = '''SELECT ?e ?eL ?t ?date ?loc ?locL ?co ?coL WHERE {
 VALUES ?t {wd:Q159821 wd:Q82414} ?e wdt:P3450 ?t. OPTIONAL{?e wdt:P585 ?date} OPTIONAL{?e wdt:P580 ?date}
 OPTIONAL{?e wdt:P276 ?loc. ?loc wdt:P31/wdt:P279* wd:Q515. ?loc rdfs:label ?locL FILTER(lang(?locL)="fi")} OPTIONAL{?e wdt:P17 ?co. ?co rdfs:label ?coL FILTER(lang(?coL)="fi")} ?e rdfs:label ?eL FILTER(lang(?eL)="en") }'''
Q['hockeywc'] = '''SELECT ?e ?eL ?w ?wL ?co ?coL WHERE {
 ?e wdt:P3450 wd:Q190163. OPTIONAL{?e wdt:P1346 ?w. ?w rdfs:label ?wL FILTER(lang(?wL)="fi")}
 OPTIONAL{?e wdt:P17 ?co. ?co rdfs:label ?coL FILTER(lang(?coL)="fi")} ?e rdfs:label ?eL FILTER(lang(?eL)="en") }'''
Q['eurovision'] = '''SELECT ?e ?eL ?w ?wL ?pf ?pfL ?pc ?pcL ?city ?cityL WHERE {
 ?e wdt:P179 wd:Q276. ?e rdfs:label ?eL FILTER(lang(?eL)="en")
 OPTIONAL{?e wdt:P1346 ?w. OPTIONAL{?w rdfs:label ?wL FILTER(lang(?wL)="en")} OPTIONAL{?w wdt:P175 ?pf. ?pf rdfs:label ?pfL FILTER(lang(?pfL)="fi")
   OPTIONAL{?pf wdt:P27|wdt:P495 ?pc. ?pc rdfs:label ?pcL FILTER(lang(?pcL)="fi")}}}
 OPTIONAL{?e wdt:P276 ?loc. ?loc wdt:P131 ?city. ?city rdfs:label ?cityL FILTER(lang(?cityL)="fi")} }'''
