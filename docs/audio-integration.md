# Pista audio pentru dashboardul SomnLens 6

Fișierele utile sunt [schema v1](audio-session.v1.schema.json), [exemplul de 60 s](audio-session.v1.example.json), [cititorul](../src/v6/audio-import.js) și [integrarea în pagină](../src/v6/audio-track.js). La transferul unei nopți reale, utilizatorul apasă „Exportă JSON” în raport și alege cui trimite fișierul. Chiar și fără înregistrări, orele pot fi sensibile.

## Test în interfața web

1. Deschide `6-somnlens.html?demo#noaptea` pe localhost. În „Noaptea”, apasă „Adaugă pista audio · JSON”.
2. Alege `docs/audio-session.v1.example.json`. Pentru această simulare, confirmă un decalaj de 2000 ms. Prima tuse începe la 12.300 ms în audio, deci apare la secunda 14 a nopții afișate.
3. Selectează un eveniment. Graficul se apropie de momentul lui. „Toată noaptea” reface intervalul complet. Pista temporară se elimină la schimbarea paginii. Fără un reper comun confirmat se anulează operația. Un export real se asociază numai cu date reale. Fișierul de exemplu nu reprezintă măsurători ale nopții selectate.

## Contract

- `startedAtUtc` marchează originea audio. `timeZone` este fusul IANA pentru afișare. `durationMs` include întreruperile. `validAudioMs` este durata minus suma golurilor.
- Intervalele sunt semi-deschise `[startMs, endMs)`, cu milisecunde întregi. Se sortează după început și rămân în sesiune. Golurile sunt disjuncte. Clase diferite se pot suprapune, însă niciun eveniment nu poate intersecta o întrerupere. ID-urile evenimentelor sunt unice în sesiune.
- Sursele acceptate sunt `phone_mic` și `synthetic`. `score` poate fi null. `model` identifică versiunea, iar `label` păstrează predicția inițială. Exportul omite corecțiile, atribuirea, audio, căile locale și datele de identificare ale persoanei. `endMs-startMs` este întinderea episodului grupat. Nu o folosi ca durată activă exactă, fiindcă poate include pauze scurte.
- În versiunea disponibilă, kitul folosește rânduri brute `ms,red,ir,ax,ay,az` sau valori pe secundă. Nu am schimbat CSV-ul. Testul acoperă și antetul `second,spo2,position`. Adaptorul nu interpolează valori și nu deduce semnale fiziologice din audio.
- Schema verifică structura. `readAudio` verifică suplimentar intervalele, ID-urile, sursa, fusul și acoperirea. `audioTrack` primește noaptea analizată de `Core.analyse` și întoarce o listă independentă. Fără opțiuni întoarce `null`. `commonClock: true` se folosește numai când ambele origini UTC sunt de încredere. O oră estimată din data fișierului nu este suficientă. Altfel, `confirmedOffsetMs` este începutul audio minus începutul senzorilor. O coincidență în timp nu dovedește o relație cauzală.

## Verificare locală

Rulează din rădăcina proiectului sau a arhivei de integrare cu Node 22+.

```sh
node -e "const {readAudio}=require('./src/v6/audio-import.js'); console.log(readAudio(require('./docs/audio-session.v1.example.json')).events)"
```

În repo-ul complet, `node --test src/v6/audio.test.js` verifică și integrarea cu `Core.importCSV` și `Core.analyse`.
