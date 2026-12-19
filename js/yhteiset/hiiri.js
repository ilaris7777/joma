/* Joma: juontajan hiirivastaus kaikissa peleissä (Ilari 2026-12-19).
   Juontaja voi klikata pelin vaihtoehtoja hiirellä. Klikkaus lähtee peliin täsmälleen kuin juontaja olisi kirjoittanut
   saman tekstin chattiin (JomaChat.host): juontaja = kanava, jonka chattia luetaan, nimenä juontajan chatnimi
   (oletus Twitch-tili). Kaikki pelin säännöt pätevät siis samoina: vain ensimmäinen vastaus lasketaan jne.
   Klikattu vaihtoehto EI korostu ruudulla, ettei juontajan valinta paljastu chatille (peli näyttää lukituksen kuten ennenkin).
   Käyttö pelin omassa tiedostossa:
     JomaHiiri.on('#opts .opt', (el, e) => 'abcd'[indeksi])   // palauta chattiteksti, tai null = ei tehdä mitään
   Ensimmäinen sääntö, jonka valitsin osuu ja joka palauttaa tekstin, voittaa. */
(() => {
  const rules = [];
  let style = null;
  const idx = el => [...el.parentNode.children].indexOf(el);
  function on(sel, fn) {
    rules.push([sel, fn]);
    if (!style) { style = document.createElement('style'); (document.head || document.documentElement).append(style); }
    style.textContent = rules.map(r => r[0]).join(',') + '{cursor:pointer}';
  }
  function send(text) {
    if (text == null || text === false || text === '') return false;
    if (window.JomaChat?.host?.(String(text))) return true;
    console.info('[hiiri] chat ei ole auki, klikkaus ohitettiin: ' + text);
    return false;
  }
  document.addEventListener('click', e => {
    if (e.button !== 0 || e.defaultPrevented) return;
    if (e.target.closest?.('input,select,textarea,a,dialog,#jomaLog')) return;
    for (const [sel, fn] of rules) {
      const el = e.target.closest?.(sel); if (!el) continue;
      let t; try { t = fn(el, e); } catch (err) { console.error(err); continue; }
      if (t == null || t === false) continue;
      if (t !== true) send(t);
      return;
    }
  });
  window.JomaHiiri = { on, send, idx };
})();
