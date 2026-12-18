# Biisivisa song curation brief

Biisivisa is a Finnish music quiz played live on Twitch. A song plays (audio only), and about 20 viewers, mostly Finns aged 20–45, guess it from three options. The game is now growing from about 12 songs per genre to 100 per genre. Your job is to pick the songs for the genres assigned in your task.

## What makes a good pick

- **Recognisable.** A typical viewer who likes the genre should know the song, or at least the artist, within 30–60 seconds of audio. Prefer real hits, anthems and songs everybody has heard at parties, on the radio or in clubs. Avoid deep cuts, B-sides and niche tracks.
- **Fits the genre.** The genre descriptions are below. Each song must clearly belong to its genre.
- **Original recording only.** No covers, tribute bands, karaoke, live versions, remixes, "sped up" or re-recorded versions, medleys or soundalike productions. Use the original artist.
- **Era.** Released 1960–2026.
- **Length.** The usual version is 2–6 minutes long. Skip songs that are normally longer than 6 minutes or shorter than 2.
- **Variety.** At most 4 songs per artist in one genre (Suomi: at most 6). Spread the picks across eras and sub-styles of the genre.
- **One genre per song.** A song may appear in only one genre in your output, and never if it is already in the game (see the list below).

## Input

For each of your genres you get a candidate file. Each line is `deezer_rank|year|artist|title`, sorted by Deezer popularity (higher rank = more played). Years marked `?` are unknown. The lists are noisy: they contain cover bands, wrong-era songs, obscure tracks and songs from other genres. Use your judgement.

Take most picks from the candidate list, using its exact artist and title spelling. If the list does not have enough good songs, add well-known songs from your own knowledge (mark them `"src": "own"`). Only add songs you are certain exist with that exact artist and title.

Songs already in the game are in `/tmp/bv/cur/existing.json`. Do not pick them again.

## Genre descriptions

- **Pop**: international pop hits, 1960s to today.
- **Rock**: international rock classics and modern rock hits (not metal).
- **Hip hop**: international hip hop and rap hits, old school to today.
- **R&B**: R&B, soul and funk hits (Motown to modern R&B).
- **EDM**: electronic dance music hits: house, electro, big room, trance, progressive, festival anthems.
- **Metal**: metal from thrash and classic metal to nu metal and modern metal.
- **Heavy**: classic heavy metal and hard rock, mainly the 1970s–1990s (AC/DC, Iron Maiden, Judas Priest, Scorpions, Def Leppard…).
- **2000-luvun hitit**: the biggest international hits released 2000–2009, any style.
- **Hardstyle**: hardstyle and rawstyle anthems (Headhunterz, Brennan Heart, Da Tweekaz, Wildstylez, Showtek…).
- **Hardcore**: hardcore, gabber, happy hardcore and early rave hardcore anthems (Scooter's hardcore-style hits are fine).
- **Dubstep**: dubstep, brostep and riddim hits (Skrillex, Flux Pavilion, Excision…).
- **90's dance**: eurodance and 1990s dance hits (Haddaway, Dr. Alban, Captain Jack, 2 Unlimited, Scooter…), released 1989–1999.
- **Suomalainen iskelmä**: Finnish iskelmä and schlager, classic and modern, all eras.
- **Suomirock 80–90**: Finnish rock released 1978–1999 (Eppu Normaali, Popeda, Dingo, Yö, Hassisen Kone, Neljä Ruusua, Sielun Veljet, Hanoi Rocks, Apulanta's 1990s hits…). No 2000s releases.
- **Synthwave**: synthwave, outrun and retrowave (Kavinsky, The Midnight, FM-84, Gunship, Timecop1983…), plus 1980s synth classics that define the sound only if the list is thin.
- **80's disco**: 1980s disco, italo disco, euro disco and hi-NRG (Modern Talking, Sandra, C.C. Catch, Den Harrow, Baltimora…), released 1978–1990.
- **Suomi**: the best-known Finnish songs of every style and era: suomipop, suomirap, rock, metal, dance, iskelmä and schlager, 1960s to today. Finnish artists only (singing in Finnish or English).

## Output

Write one JSON file (UTF-8, valid JSON) to the output path given in your task:

```
{ "<Genre name exactly as in your task>": [ {"a": "<Artist>", "t": "<Title>", "y": <year or null>, "src": "list" | "own"}, ... ], ... }
```

- Give exactly the number of songs your task asks for per genre, best and most recognisable first.
- Featured artists: write the main artist, then " ft. " and the guest ("Mark Ronson ft. Bruno Mars").
- Strip version tags from titles ("(Remastered 2011)", "- Radio Edit", "(feat. X)").
- Write the file in parts if it is long, then read it back once and check that it parses as JSON and has the right counts.
- Work only from your own knowledge and the input files. No web access is needed or allowed.
