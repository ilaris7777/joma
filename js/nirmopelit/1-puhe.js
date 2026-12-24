/* Humalazoom: chatin arkisanat (vastausten tunnistus, 2-humalazoom.js) */
// arkisanat: jutustelua, jota ei tulkita kirjoitusvirheeksi (koira ≠ Kobra) eikä lukita vääräksi vastaukseksi, ellei sana kuulu kuvan aiheeseen
window.HumalaPuhe = new Set(('koira kala kivi kukka lintu äiti isä afrikka eurooppa aasia missä mitä mikä kuka miksi milloin kone auto talo puu kuusi maa kuu hai made visa raita sika kana suomi veri kissa omena ' +
  'sama samoin yksi kaksi kolme neljä viisi seitsemän kahdeksan yhdeksän kymmenen sata kiitos moikka moro hyvä huono hieno paska vittu saatana perkele jumalauta helvetti kippis juoma kalja olut viina viini kahvi maito humala känni ' +
  'naama silmä nenä käsi jalka karva marja hedelmä sieni lippu taulu maalaus peli puhelin pallo lasi pullo ruoka leipä musta punainen valkoinen sininen vihreä keltainen kello koulu sauna mummo poika tyttö nainen mies').split(' ').map(ZMatch.norm));
