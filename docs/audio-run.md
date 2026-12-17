# Cum rulezi SomnLens Audio

Din rădăcina clonării SomnLens. Interfața este în [6-somnlens.html](../6-somnlens.html). În APK, aceeași pagină se deschide la `#sunete` într-un WebView găzduit de Compose. Nu ai nevoie de cont, rețea sau senzori pentru analiză.

## Pe Android

Pe acest Mac, SDK-ul, emulatorul și cache-ul Gradle se află în `.local`, în afara Git. Cu un telefon autorizat prin USB sau emulatorul ales în ADB, comanda este

```sh
source .local/env
cd mobile/android
./gradlew --offline testDebugUnitTest assembleDebug installDebug
adb shell am start -n ro.somnlens/.MainActivity
```

Pe alt calculator folosește un JDK 17 sau 21, SDK Android 35, build-tools 35.0.0, platform-tools și Python 3. Configurează `ANDROID_HOME` și `JAVA_HOME`. Rulează aceleași comenzi fără prima linie și fără `--offline` la primul build. Aplicația necesită Android 10 sau mai nou. APK-ul de debug se află în `mobile/android/app/build/outputs/apk/debug/app-debug.apk`. Este pentru verificare locală.

1. Cere acordul persoanelor din cameră. Deschide aplicația, folosește testul de 4 s și verifică nivelul. Testul nu salvează înregistrări.
2. Activează „Salvează fragmente audio”, apasă „Începe noaptea” și permite microfonul. Permite și notificările pentru acces rapid la „Oprește”. Așteaptă „Microfon activ”.
3. Blochează ecranul. Lasă câteva secunde de liniște, tușește și așteaptă încă 5 s. Oprește din notificare sau aplicație. Atinge „Ascultă”. Verifică semnalul auzit și eticheta efectivă. Dacă nu apare un eveniment, nu există un clip garantat.
4. Redeschide aplicația, alege sesiunea din „Jurnal audio”, corectează eticheta sau bifează „Nu sunt eu”. Șterge fragmentul. Evenimentul rămâne vizibil. „Șterge noaptea” elimină și metadatele.
5. Repetă cu salvarea dezactivată. Raportul trebuie să afișeze doar detalii despre eveniment. Un telefon fizic trebuie verificat separat în mod avion, cu ecranul blocat cel puțin 10 minute, într-un apel, la revocarea accesului și peste noapte pentru baterie, stocare și goluri.

## În browser

Poți deschide direct HTML-ul în Chrome pentru demo. Pentru microfon recomand localhost în Chrome sau Edge. Din rădăcina repo-ului rulează `npm start` și deschide [Sunetele nopții](http://localhost:4173/#sunete). Dacă deschizi din alt telefon peste LAN ai nevoie de [context securizat](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia#privacy_and_security). Browserul poate suspenda fila când blochezi ecranul. Pentru captură în fundal folosește APK-ul. Stocarea web și cea Android sunt separate.

### Demo de 60 s

- 0–10 s. Arată salvarea dezactivată. Apasă „Încearcă o noapte demonstrativă”. Nu se cere microfonul.
- 10–30 s. Arată eticheta permanentă „DEMO · date simulate”, cele 55 s valide din 60 și golul de la secunda 40 la 45.
- 30–45 s. Selectează „Sforăit posibil” la 20,9 s. Urmărește cursorul comun pentru sunet, poziție, puls și SpO₂. Valorile sunt simulate. Nu există înregistrări personale în demo.
- 45–60 s. Filtrează după voce și arată opțiunea „Vezi ce adaugă senzorii”. Încheie cu exportul JSON fără audio. [Integrare pentru Sergiu](audio-integration.md).

## Build și teste

```sh
npm ci
python3 src/build.py --audio
npm test
python3 src/test6.py
cd mobile/android
./gradlew testDebugUnitTest assembleDebug
./gradlew connectedDebugAndroidTest
```

`src/test6.py` și `src/test_audio.py` folosesc Python Playwright și Chromium. Pentru modificări în `src/ui` rulează `node src/ui/build.mjs` înainte de buildul HTML. `--audio` regenerează numai pagina principală. Modelele și licențele sunt descrise în [referință](audio-reference.md).

### Mostre publice pentru verificare locală

Cu FFmpeg instalat, din rădăcina proiectului. Aceste fișiere sunt doar pentru evaluare și nu se distribuie în APK sau în Git.

```sh
mkdir -p .local/test-audio
for name in 1-19111-A-24 1-19118-A-24 1-20545-A-28 1-27403-A-28 1-17367-A-10 1-21189-A-10
do
  curl -fL "https://raw.githubusercontent.com/karolpiczak/ESC-50/master/audio/$name.wav" -o ".local/$name.wav"
  ffmpeg -y -i ".local/$name.wav" -ar 16000 -ac 1 -f s16le ".local/test-audio/$name.wav.pcm"
done
curl -fL https://storage.googleapis.com/download.tensorflow.org/data/mini_speech_commands.zip -o .local/commands.zip
unzip -p .local/commands.zip mini_speech_commands/yes/93ec8b84_nohash_0.wav > .local/yes.wav
ffmpeg -y -i .local/yes.wav -ar 16000 -ac 1 -f s16le .local/test-audio/yes.wav.pcm
python3 src/test_audio.py .local/1-19111-A-24.wav
cd mobile/android
./gradlew connectedDebugAndroidTest -PaudioFixtures
```

Testul Android opțional folosește `androidTest`, într-un director temporar separat de jurnal. Fără mostrele locale, se omit numai probele cu fișiere publice. Rezultatele pe fiecare fișier se pot citi în logul de instrumentare cu filtrul `SomnLensSample`. Testele instrumentate se rulează pe un emulator dedicat deoarece Gradle reinstalează aplicația de test.

## Verificări din 17 decembrie 2026

- Chromium offline. 106 verificări v6 trecute. Fluxul audio separat a folosit un dispozitiv media simulat alimentat din WAV-ul public de tuse. Am verificat demo, filtre, export, refuzul permisiunii, testul nivelului, redare după reîncărcare, corecție, ștergere, lipsa înregistrărilor cu salvarea dezactivată și sincronizarea la +2 s. Proba cu pagina servită local a folosit și o sesiune de test cu un gol de 30 ms pentru a verifica afișarea acoperirii.
- Node. Testele existente de calcul și asistent au trecut, la fel și cele 7 teste audio. Schema JSON Schema 2020-12 și exemplul au trecut validarea independentă.
- Android. Build offline, 8 teste unitare și 3 instrumentate trecute pe un emulator Android 15 ARM64. Testul accelerat de 8 h a produs și a recitit 480 de evenimente cu scoruri injectate. Nu măsoară consumul real. Pe cele 7 fișiere de test, TFLite nativ a dat aceleași etichete și scoruri ca workerul web. Proba cu tuse a verificat eșantioanele din WAV, avansarea redării prin MediaPlayer și ștergerea după redeschiderea stocării.
- Pe același emulator, am testat refuzul și apoi acordarea accesului, notificarea, modul avion și ecranul stins peste 10 minute. La oprirea din notificare s-au salvat 635.520 ms valizi din 635.550 ms, cu 30 ms fără semnal la pornire. Salvarea fragmentelor era dezactivată. Jurnalul conținea doar metadate, fără evenimente. Microfonul gazdei era dezactivat. Această probă a verificat serviciul în fundal. Captura unei tuse fizice cu ecranul blocat rămâne de testat pe telefon.
- Nu a fost conectat un telefon fizic. Nu am măsurat bateria, consumul real de stocare, întreruperile la apeluri sau stabilitatea pe durata unei nopți reale. Nu există validare clinică.
