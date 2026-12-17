# Jurnalul audio SomnLens

## Ce știm despre Sleep Cycle

Consultare la 17 decembrie 2026. Am folosit documentația publică pentru aplicația mobilă. Articolele nu identifică versiunea binară sau o platformă unică. Echipa nu a furnizat un APK sau IPA autorizat pentru analiză. Nu am rulat Sleep Cycle, nu am examinat codul aplicației și nu am folosit resursele sale.

| Funcție | Sursă publică | Observație documentată | Ce rămâne necunoscut | Decizia SomnLens | Verificare |
|---|---|---|---|---|---|
| Permisiune | [Pornirea alarmei](https://support.sleepcycle.com/hc/en-us/articles/207392665-Why-is-it-asking-me-for-permission-to-use-the-microphone-when-I-start-an-alarm), 31.01.2025 | Articolul plasează cererea la pornirea alarmei cu analiză audio. Accelerometrul este o alternativă. | Momentul exact al dialogului pe fiecare versiune Android și iOS | Numai la test sau pornire. Demo fără microfon. | Flux Playwright și refuz în emulator |
| Eveniment | [Sunetele salvate](https://support.sleepcycle.com/hc/en-us/articles/206704689-Do-you-store-any-sound), 13.02.2025 și articolul de mai sus | Se înregistrează sunete detectate. Fișierele rămân local în configurația implicită. Partajarea necesită o opțiune separată. | Format, câmpuri, ferestre, praguri, durate și model | Metadate locale și, doar la cerere, WAV limitat la 20 s. Fără partajarea audio. | Teste cu WAV, stocare oprită și cotă plină |
| Jurnal și atribuire | [Who’s Snoring?](https://support.sleepcycle.com/hc/en-us/articles/9189599693074-How-does-Who-s-Snoring-work), 13.02.2025 și [deschiderea unei înregistrări](https://support.sleepcycle.com/hc/en-us/articles/22269332999324-Can-I-download-export-all-my-recordings-at-once) | Se alege sunetul din Journal. Lupa deschide opțiunile de etichetare în funcția Premium. | Care control pornește redarea și dacă diferă între versiuni | Atingerea evenimentului redă fragmentul disponibil. Corecția și „Nu sunt eu” rămân locale și separate de rezultat. | Reîncărcare, redare, corecție, verificarea predicției păstrate |
| Ștergere | [Spațiu și retenție](https://support.sleepcycle.com/hc/en-us/articles/12221909886620-Sleep-Cycle-is-taking-up-to-much-storage), 11.04.2025 | Profile → More → Sound Detection permite reducerea retenției și ștergerea tuturor înregistrărilor. | Nu am confirmat ștergerea unui singur clip direct din jurnalul Sleep Cycle. | Ștergere individuală sau a întregii sesiuni, cu confirmare | Verificarea fișierelor și a referințelor după ștergere |

## Ce am inspectat în proiect

Baza este [SomnLens v6, 09b3541](https://github.com/SergiuCiausu/somnlens/tree/09b3541). Am folosit CLI [REA](https://rea.tools/get-started/) 7.2.0 cu Node 24.24.0, local. `doctor --client codex --json` a semnalat `config_drift` pentru înregistrarea MCP. Nu am schimbat configurarea globală. `analyze-javascript-application` a inventariat 19 fișiere în `src/v6`. Am verificat manual legăturile dintre scripturile concatenate.

- `pages-nights.js` citește CSV prin `Core.importCSV` din `core.js`, apoi apelează `Core.analyse`. `S.add` din `base.js` salvează noaptea. `Pages.noaptea` apelează `lanes`, iar detaliile se deschid prin `[data-e]` și zoom sau foaia mobilă.
- `attachAudioTrack` este independent de `night.events`. Nu schimbă semnalul, CSV-ul, calculul, istoricul sau asistentul. Pagina principală folosește gradientul, tema de noapte, fonturile Zalando Sans și grafica v6.
- REA a citit semnătura APK-ului propriu prin `inspect-apk-signature`. Pentru `inspect-android-package` lipsește providerul `REA_JADX_MCP_JAR`. Am verificat manifestul final cu `apkanalyzer`. Serviciul de microfon este privat, backup-ul dezactivat, iar aplicația nu cere INTERNET. [Cerințele Android pentru microfon](https://developer.android.com/develop/background-work/services/fgs/service-types#microphone) impun pornirea din aplicația vizibilă și permisiunea audio.

## Model și reproducere

Folosim [YAMNet pentru MediaPipe, export 1](https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/1/yamnet.tflite) de la Google. [Fișa modelului](https://huggingface.co/litert-community/MediaPipe-AudioClassifier-YAMNet) indică licența [Apache 2.0](LICENSE-Apache-2.0.txt). Runtime web [MediaPipe Tasks Audio](https://ai.google.dev/edge/mediapipe/solutions/audio/audio_classifier/web_js) `0.10.22-rc.20250304`, Apache 2.0. Android folosește TensorFlow Lite `2.16.1`. HTML-ul include modelul și runtime-ul web comprimate. Nu se descarcă nimic la pornire. Pe Android buildul extrage numai modelul și interfața din HTML.

`src/audio_assets.py` validează digesturile la build. Modelul are SHA-256 `4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf`. Am citit FlatBuffer-ul și fișierul încorporat `yamnet_label_list.txt`. Intrarea `waveform_binary` este float32 [15600], ieșirea float32 [1,521]. Indicii sunt 0 Speech, 38 Snoring și 42 Cough. [TensorFlow descrie](https://www.tensorflow.org/tutorials/audio/transfer_learning_audio) ferestre de 0,96 s la pas de 0,48 s. Exportul concret primește 0,975 s la 16 kHz, pas 7.680 eșantioane. PCM16 mono se împarte la 32.768. Browserul cere AudioContext de 16 kHz, Android cere direct 16 kHz. Un format incompatibil oprește inițializarea.

Pentru refacere de la zero, fără pagina generată, din rădăcina proiectului se pot pregăti resursele astfel. În mod normal sunt suficiente fișierul HTML versionat și Python 3.

```sh
mkdir -p .local
npm install --prefix .local --no-save @mediapipe/tasks-audio@0.10.22-rc.20250304
curl -fL https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/1/yamnet.tflite -o .local/yamnet.tflite
python3 src/build.py --audio
```

### Rezultate pe fișiere publice

Test local, separat de testele cu scoruri injectate. Am folosit [ESC-50 de Karol J. Piczak](https://github.com/karolpiczak/ESC-50) în scop de evaluare și [mini Speech Commands](https://www.tensorflow.org/tutorials/audio/simple_audio) pentru voce. Mostrele nu intră în Git, HTML sau aplicația distribuită. În Chromium offline am rulat fișiere întregi prin worker, în blocuri de 120 ms.

| Fișier | Rezultat real web |
|---|---|
| `1-19111-A-24.wav` | Tuse, scor maxim 0,668 |
| `1-19118-A-24.wav` | Tuse ratată, niciun eveniment |
| `1-20545-A-28.wav` | Sforăit, 0,941 |
| `1-27403-A-28.wav` | Sforăit, 0,996 |
| `yes/93ec8b84_nohash_0.wav` | Voce, 0,984 |
| `1-17367-A-10.wav` și `1-21189-A-10.wav` | Ploaie, fără evenimente |

În proba separată cu microfon Chromium simulat, repetarea WAV-ului de tuse a produs și un „Alt sunet” în jurul reluării. Rezultatele depind de alinierea ferestrelor. O tuse poate lipsi sau poate primi o altă etichetă. Eșantionul este prea mic pentru o estimare de acuratețe.

### Reguli și limite

- Pragurile inițiale de pornire și menținere sunt 0,14/0,07 la tuse, 0,22/0,10 la sforăit și 0,38/0,22 la voce. Fiecare clasă se grupează separat, inclusiv atacul scurt al tusei. Se unesc detecții separate prin cel mult 1,5 s. Timpul activ exclude pauzele dintre ferestre și contextul clipului. Un gol încheie toate episoadele.
- Fără model, doar „Alt sunet” pe baza energiei relative. RMS trebuie să depășească maximul dintre 0,003 și 2,7 ori fondul adaptiv. Nivelul nu exprimă dB SPL. Prezentarea scorului ca probabilitate clinică ar fi greșită.
- Cronologia de 30 s include ultimul interval parțial. Sub 80% acoperire în interval se afișează „Date insuficiente”. Altfel, o intersecție cu un episod dă „Activitate sonoră”, iar absența episoadelor dă „Liniște”. Un episod poate include pauzele scurte de grupare. O voce poate veni de la altă persoană sau de la televizor.
- Audio opțional, implicit oprit. Buffer circular de 22 s când se salvează, altfel 15.600 eșantioane. Cel mult 2 s înainte, 3 s după și 20 s în total. Pentru evenimente lungi rămâne începutul episodului. Se golește la pierderea intrării. Limitele implicite sunt 100 MB și 7 zile. Expirarea se aplică la deschiderea jurnalului sau pornirea analizei, fără serviciu permanent. Ștergerea fragmentului păstrează evenimentul. Ștergerea nopții elimină și metadatele.
- Android folosește fișiere private în `noBackupFilesDir` și înlocuire atomică. Web folosește IndexedDB pe originea curentă. Resetarea datelor browserului șterge istoricul. Salvare intermediară la aproximativ 10 s. Dacă procesul se închide brusc, ultimul segment nesalvat se poate pierde. O sesiune marcată deschisă se vede ca întreruptă. Nu repornim microfonul. Nu exportăm înregistrările, nu transcriem și nu antrenăm pe corecții.
- `SleepStageEstimator` întoarce `unavailable`. Un studiu viitor ar avea nevoie de sunet sincronizat cu polisomnografie, acoperire și etichete de referință pe epoci. Participanții de test trebuie separați de cei de antrenare. Înainte de activare sunt necesare comparația cu predicția clasei majoritare, macro-F1 și matricea de confuzie. Nu estimăm REM, N1–N3, timpul dormit, un scor de somn sau AHI din sunet. [Poziția AASM](https://pubmed.ncbi.nlm.nih.gov/29734997/) susține necesitatea validării clinice. SomnLens descrie sunetele din cameră. Nu stabilește un diagnostic.
