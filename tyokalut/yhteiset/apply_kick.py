"""Kick-chatin tuki kaikkiin peleihin (Ilari 2026-12-18).
Korvaa pelien oman Twitch-WebSocketin yhteisellä JomaChat.open():lla (joma-yhteinen.js), joka lukee
Twitchiä, Kickiä tai molempia alustavalinnan mukaan. Ajetaan kerran; uudelleenajo ei muuta mitään.
Käyttö: python3 apply_kick.py <tiedosto.html|.js> ..."""
import re, sys

PARSE = [
    "$('channel').value.trim().toLowerCase().replace(/^https?:\\/\\//, '').replace(/^(www\\.|m\\.)?twitch\\.tv\\//, '').replace(/[^a-z0-9_].*$/, '')",
    "$('channel').value.trim().toLowerCase().replace(/^.*twitch\\.tv\\//, '').replace(/[^a-z0-9_].*$/, '')",
]
TEXT = [
    ("<h2>Mihin Twitch-chattiin yhdistetään?</h2>", "<h2>Mihin chattiin yhdistetään?</h2>"),
    ("<small>Twitch-kanava</small>", "<small>Chat-kanava</small>"),
    ("<b>Twitch-kanava</b>, jonka chattiin yhdistetään", "<b>Kanava</b> (Twitch tai Kick), jonka chattiin yhdistetään"),
    ('placeholder="Twitch-kanavan nimi"', 'placeholder="Kanavan nimi tai twitch.tv- / kick.com-osoite"'),
    ('placeholder="kanavan nimi tai twitch.tv-osoite"', 'placeholder="kanavan nimi tai twitch.tv- / kick.com-osoite"'),
    ('placeholder="tai kirjoita kanava / twitch.tv-osoite"', 'placeholder="tai kirjoita kanava / twitch.tv- tai kick.com-osoite"'),
    ("'Yhdistä ensin Twitch-kanava.'", "'Yhdistä ensin chat-kanava.'"),
    ("$('chName').textContent = S.channel ? '#' + S.channel : 'Testitila'", "$('chName').textContent = S.channel ? JomaChat.label() + ' #' + S.channel : 'Testitila'"),
    ("/* ---------- Twitch-chat ---------- */", "/* ---------- Chat (Twitch / Kick, joma-yhteinen.js) ---------- */"),
]
WS = re.compile(r"  ws = new WebSocket\('wss://irc-ws\.chat\.twitch\.tv:443'\);\n.*?\n  ws\.onclose = \(\) => \{[^\n]*\n", re.S)

for f in sys.argv[1:]:
    s = o = open(f, encoding='utf-8').read()
    for p in PARSE: s = s.replace(p, "JomaChat.parse($('channel').value)")
    for a, b in TEXT: s = s.replace(a, b)
    def rep(m):
        blk = m.group(0)
        if 'toSetup' in blk:  # Biisivisa, Wiki-visa: yhdistämisen jälkeen genrevalikkoon
            return "  ws = JomaChat.open(ch, { chat: onChat, status, joined: () => { S.joined = ch; if (!$('connect').classList.contains('hidden')) setTimeout(toSetup, 900); } });\n"
        return "  ws = JomaChat.open(ch, { chat: onChat, status });\n"
    s, n = WS.subn(rep, s)
    if s != o: open(f, 'w', encoding='utf-8').write(s)
    print(f, 'ws-lohkoja', n, 'muuttui' if s != o else 'ei muutoksia')
