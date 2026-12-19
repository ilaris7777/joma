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
  // Samalla juomalla on yksi virallinen nimi, vaikka chatissa kirjoitusasu vaihtelee (kossupiimä = piimäkossu, tunnus 76).
  const ONE_NAME=new Set([76]), rawMatch=lookup.matchDrink;
  const matchDrink=text=>{const m=rawMatch(text);return m&&ONE_NAME.has(m.id)?{...m,name:m.label}:m;};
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
        return typeof text==='string' && text.trim() ? matchDrink(text) : null;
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
  scope.BiisiSeats = Object.freeze({ drinks, wrong, plan, ...lookup, matchDrink });
})(globalThis);
