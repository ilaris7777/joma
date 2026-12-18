# Biisivisa decoy brief

Biisivisa is a Finnish Twitch music quiz. A song plays (audio only) and viewers choose between three options written as "Artist – Title": the right one and two decoys. The current decoys are too generic. Your job is to write cunning, varied decoys for each song in your input file.

## Output

Write one JSON file (UTF-8, valid JSON, no comments) to the output path given in your task:

```
{ "<song id>": [["<code>", "<Artist>", "<Title>"], ... 8 items ...], ... }
```

- Give 8 decoys per song, using at least 6 different codes.
- Every song in the input must be in the output.
- Artist names must be spelled correctly, using the artist's usual display form. For a decoy that uses the right artist, use the main artist only, without "ft." guests.
- A decoy must never be the right answer: not under an alternate title, a translated title, a remix or live version of the same recording, or a version by the same artist.
- No two decoys for the same song may be identical, and none may differ only by letter case.
- Keep titles short, like real song titles (at most 6 words).
- For Finnish songs (finnish: true) write mostly Finnish decoys (Finnish artists and titles). For international songs, mostly international decoys. A rare Finnish/international crossover (code ka) is fine.
- Decoys must suit the song's genre and era, so they are not easy to rule out. A hardstyle track needs hardstyle or EDM decoys, an iskelmä song needs iskelmä decoys.
- Do not use real lyric lines longer than 6 words.

## Strategy codes

Pick the codes that suit each song best. Prefer the cunning ones (sd, hm, ly, ex, pr, sm, st, nm, rv, ka, pl) over the plain ones (sa, ra, ty). Use "an" at most once per song.

| code | idea | artist | title |
|---|---|---|---|
| sa | same artist, another well-known real song of theirs | right artist | real |
| al | same artist, album title or album track (real) | right artist | real |
| ly | a short lyric fragment or hook from the right song used as if it were the title | right artist | fragment |
| ty | invented title that sounds exactly like this artist's style | right artist | invented |
| tr | the right title translated (Finnish↔English) as if it were another song | right artist | invented |
| ri | invented title that rhymes with or echoes the right title | right artist | invented |
| pl | the right title with a name, place or number swapped ("Billie Jean" → "Billie Joe") | right artist | invented |
| an | the right title with one word changed to an opposite or near word | right artist | invented |
| sw | the right title credited to a similar artist who did not record it | other artist | right title |
| hm | a real different song with the same or nearly the same title by another artist | other artist | real |
| ft | the right title credited to a featured or frequent collaborator who did not release it under their own name | collaborator | right title |
| sd | sound-alike: a real song by another artist with a similar tempo, riff, mood or vocal style | other artist | real |
| ra | a real hit by a related artist from the same scene and era | other artist | real |
| ex | the right artist's side project, ex-band, solo career or a band member's other act, with a real song | related act | real |
| pr | another real hit by the same producer or songwriter | other artist | real |
| st | a real song from the same film, soundtrack, TV show or dance-game era | other artist | real |
| sm | sample connection: the song this one samples, or a song that samples it | other artist | real |
| ch | a real song by another artist on the same theme (love, night, dance, heartbreak, a city …) | other artist | real |
| nu | a real song with a similar number or word pattern in its title | other artist | real |
| rv | answer song, sequel or follow-up (real or plausible) | either | either |
| ka | the Finnish↔international counterpart: a cover, original or local equivalent hit | other artist | real |
| nm | a real artist with a confusingly similar name, with one of their real songs | similar-name artist | real |
| ep | Eurovision or UMK connection (same contest or year), with a real song | other artist | real |
| yr | a real chart rival from the same year and genre | other artist | real |
| dc | an invented title typical of the decade and genre, credited to a real artist from that genre | other artist | invented |
| ge | the title concept twisted ("Sandstorm" → "Snowstorm"), credited to a genre-typical real artist | other artist | invented |
| mx | mash-up: the right artist with a real title of someone else's hit from the same genre | right artist | someone else's real title |
| rm | a DJ or producer known for remixing this song, with one of their own real tracks | remixer | real |

## Quality bar

- Each decoy should make a viewer who half-knows the song hesitate.
- Mix the families: some decoys with the right artist, some with the right title, and some with neither.
- Do not reuse the same decoy artist more than twice for one song.
- If you are unsure whether a "real" song exists, use an invented code (ty, dc, ge, pl, ri) instead of guessing.
- Work only from your own knowledge. No web access is needed or allowed.
- After writing the file, read it back once and check that it parses as JSON and has every id.
