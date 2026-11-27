# Willems Warenhuis — V2 (de show)

De veiling is nu één onderdeel (pagina 2) van een show van ± 15 minuten rond jouw gedicht.
**Status: opzet, nog nooit gebouwd/gedraaid.** Verwacht een paar compileerfoutjes.

## Starten
```
cd v2
npm install
npm run dev        # poort 5174 (v1 blijft op 5173)
```
Tv: open `http://localhost:5174`. Telefoons: de QR-code in de lobby. Klassieke flow: `?klassiek`.
Dev-menu (toets S): knop "🎭 V2: start de show".

## Avond-flow
Intro → Lobby (telefoons) → show. Per gedichtpagina: **📜 Cue** (jij leest voor van papier, tv toont de eerste regel) →
**onderdeel** → eventueel **🎁 cadeau-moment** (wie heeft het cadeau? geef het aan Willem).

Toetsen: spatie/Enter = volgende (cue/cadeau), → = overslaan, ← = vorige.

## Draaiboek (`src/show/plan.ts`) — volgt de 20 schermen van het gedicht
1 Intro-gedicht + **QR-code** · 2 **Wanted-vraag** (telefoons typen "Waarom wordt Willem gezocht?", poster met zonnebril, daarna het antwoord) ·
3 gedicht Belastingpiet · 4 **Handel**: uitleg → Willem kiest item → **verkooppraatje** → kamer stemt → uitslag (+ pitch-bonus) → bieden (2/3/4 advertenties) ·
5 gedicht schuurmachine · 6 **Schuren** (tikspel + animatie + Bizzey – Schuren via iTunes) · 7 **Liedje raden** (iTunes-preview, titel én artiest) ·
8 gedicht kermis + cadeau 🍫 · 9 **Spooktocht-animatie** + gedicht + cadeau 👔 · 10 **Wie ging de kruipruimte in?** (quiz) · 11 gedicht SEH + cadeau 🍺 ·
12 gedicht bouwturk · 13 **Wat is een bouwturk?** (stemmen) · 14 gedicht muurvarken · 15 **Wat is een muurvarken?** (quiz) · 16 gedicht stucpool ·
17 **Happy Socks-animatie** + gedicht + cadeau 🧦 · 18 **Strafregels** (met voorbeelden uit het gedicht) + cadeau 📓 · 19 Einde.
Gedichtschermen (`kind: 'poem'`) zijn alleen een leesmoment: tv toont de beginregel, spatie = verder. Teksten, tijden, Pieten, cadeaus,
antwoorden en de iTunes-zoekterm pas je aan in de bewerk-modus (config/show.json) of in plan.ts.

## Muziek via iTunes
`/api/itunes?term=…` (in `server/bidServer.ts`) zoekt een 30-seconden-preview via de iTunes Search API. Liedje raden zoekt op de
zoekterm uit het bewerkpaneel (standaard "In de blote kont Mooi Wark"); vindt iTunes niets, dan wordt `public/audio/kermis-refrein.mp3` gebruikt.
Geluid van de mediaspeler volgt de mute-knop van de show.

## Structuur
- `src/show/ShowApp.tsx` engine · `Cue.tsx`, `GiftMoment.tsx`, `House.tsx`, `ui.tsx`
- `src/show/acts/*` onderdelen · `src/phone/ActPhone.tsx` telefoon-kant
- `server/bidServer.ts`: nieuw `POST /api/act` (telefoon → tv), tv → telefoon via bestaande state-SSE.

## TODO
- [ ] Foto van Willem: `public/photos/willem.jpg` (poster, pagina 1)
- [ ] Optioneel eigen mp3 `public/audio/kermis-refrein.mp3` als iTunes het liedje niet vindt
- [ ] Controleer de artiest bij 'In de blote kont' (nu Mooi Wark) en de opties bij 'bouwturk'
- [ ] Bepalen wie welk cadeau vasthoudt (optioneel: telefoons kiezen in de lobby)
- [ ] Controleer de antwoorden/opties in plan.ts (bijv. kleur jas Miranda, sokken)
