# SomnLens pe Galaxy Watch8 și Android

[Aplicația Android actuală](audio-run.md) înregistrează pe telefon și afișează raportul în [6-somnlens.html](../6-somnlens.html). Aplicația Wear OS și importul Samsung Health sunt în etapa de planificare. În prima demonstrație, când utilizatorul atinge un sunet, raportul va evidenția intervalele de puls și SpO₂ care se suprapun cu evenimentul, dacă există.

## Ce face utilizatorul

Pe Watch8, primul ecran rotund arată cele două surse, „Telefon pe noptieră” și „Ceas la mână”. Sub sursă apar opțiunea „Salvează fragmente” (implicit oprită) și butonul „Începe”. În timpul nopții sunt vizibile sursa activă, durata, starea conexiunii și „Oprește”. Folosim text mare, bleumarin și mentă din SomnLens. Un singur microfon este activ într-o sesiune.

| Moment | Telefon pe noptieră · recomandat pentru prima noapte | Ceas la mână |
| --- | --- | --- |
| Pornire de pe ceas | Ceasul trimite cererea. Pe telefon, utilizatorul deschide notificarea și confirmă în ecranul vizibil. Ceasul arată „Confirmă pe telefon” până când `NightService` primește efectiv audio. | Utilizatorul confirmă pe ceas, în aplicația vizibilă. Serviciul local pornește și fără telefon conectat. |
| Cu ecranul stins | Telefonul analizează local cu YAMNet. Ceasul poate cere starea și oprirea. | Ceasul analizează local activitatea sonoră, păstrează evenimentele și, cu acord, fragmente scurte. Testăm consumul înainte să activăm clasificarea continuă. |
| La deconectare | Telefonul continuă. Ceasul indică „Stare necunoscută · oprește pe telefon” dacă nu primește confirmarea. Până la clarificare, ceasul blochează pornirea unei a doua sesiuni. | Butonul local oprește captura. Jurnalul așteaptă transferul. |
| Dimineața | Raportul audio este disponibil imediat pe telefon. | Transferăm local jurnalul și fragmentele autorizate. Telefonul poate clasifica fragmentele primite. Fără model sau fragment rămâne „Activitate sonoră”. |

[Android restricționează pornirea microfonului din fundal](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start). Un mesaj de la ceas nu garantează pornirea pe un telefon blocat. Dacă notificările sunt dezactivate, cerem deschiderea aplicației. [Wear OS permite înregistrare locală](https://developer.android.com/training/wearables/user-input/voice). În ambele moduri cerem `RECORD_AUDIO` numai pe dispozitivul care înregistrează, pornim un [serviciu de tip microphone](https://developer.android.com/develop/background-work/services/fgs/service-types#microphone) cu oprire locală și verificăm intrarea audio efectivă. Nu schimbăm sursa automat.

## Ce putem măsura

Pentru primul prototip, ceasul măsoară prin Samsung Health independent de sesiunea SomnLens. Butonul „Începe” fixează intervalul audio. Dimineața citim pe telefon datele sincronizate, cu acord separat pentru fiecare tip. Funcția audio rămâne disponibilă fără ceas și fără acces la datele de sănătate.

| Semnal | Prima versiune | Când lipsesc date |
| --- | --- | --- |
| SpO₂ | Activăm în Samsung Health măsurarea oxigenului în timpul somnului. Citim [`BLOOD_OXYGEN`](https://developer.samsung.com/health/data/api-reference/-shd/com.samsung.android.sdk.health.data.request/-data-type/-blood-oxygen-type/index.html) și `SERIES_DATA`. Fiecare [interval](https://developer.samsung.com/health/data/api-reference/-shd/com.samsung.android.sdk.health.data.data.entries/-oxygen-saturation/index.html) are început, sfârșit, procent, minim și maxim. Putem cere datele asociate unei înregistrări `SLEEP` cu `readAssociatedData` dacă utilizatorul permite și citirea somnului. | Dacă avem doar un rezumat, afișăm perioada lui și valorile agregate separat. La un eveniment fără interval asociat afișăm „Fără măsurătoare”. |
| Puls | Pentru test alegem măsurare continuă. Citim [`HEART_RATE` și `SERIES_DATA`](https://developer.samsung.com/health/data/api-reference/-shd/com.samsung.android.sdk.health.data.request/-data-type/-heart-rate-type/index.html) după sincronizare. | Deosebim lipsa permisiunii, sincronizarea în așteptare și golurile din semnal. „Reîncearcă importul” actualizează aceeași sesiune. |
| Puls pe ecranul ceasului | Opțional, verificăm `HEART_RATE_BPM` prin [Health Services](https://developer.android.com/health-and-fitness/health-services/monitor-background). Afișăm ora ultimei citiri. Pentru monitorizare pasivă la target API 36+ cerem [`READ_HEART_RATE` și `READ_HEALTH_DATA_IN_BACKGROUND`](https://developer.android.com/health-and-fitness/health-services/permissions). | Datele pot sosi în loturi. Folosim ora măsurării și marcăm valorile vechi. Păstrăm sursa distinctă pentru a evita dublarea la import. |

[Samsung Health Sensor SDK](https://developer.samsung.com/health/sensor/guide/data-specifications.html) documentează `HEART_RATE_CONTINUOUS` la 1 Hz și `SPO2_ON_DEMAND`. Putem evalua ulterior pulsul la 1 Hz dacă importul e prea rar. Pentru SpO₂ nocturn folosim seria Samsung Health. Nu repetăm măsurători la cerere toată noaptea și nu calculăm saturația din PPG brut.

## Integrare

- **Telefon** · În [`mobile/android`](../mobile/android/settings.gradle) păstrăm `:app`, `NightService`, `Journal` și interfața actuală. Adăugăm un adaptor nativ `SamsungHealthReader` cu acces doar la citire. Căutăm înregistrările care se suprapun cu noaptea, inclusiv cele care trec de miezul nopții. Verificăm proveniența de pe Watch8. Trimitem paginii locale doar intervalele necesare raportului.
- **Ceas** · Adăugăm `:wear` în Kotlin și Compose for Wear OS și `:shared` pentru starea sesiunii, timpi, comenzi și gruparea evenimentelor. Aceeași identitate `ro.somnlens` și același certificat pe cele două APK-uri. Nu încărcăm pagina telefonului pe ceas.
- **Comenzi** · [`MessageClient`](https://developer.android.com/training/wearables/data/client-types) pentru `REQUEST_START`, `STATUS` și `STOP` cu `sessionId`, `commandId`, expirare și răspuns explicit. Dublul tap produce o singură sesiune. După reconectare cerem starea actuală. O comandă expirată nu poate porni microfonul. O oprire veche nu poate închide o noapte nouă.
- **Transfer** · [Wear Data Layer poate folosi infrastructura Google](https://developer.android.com/training/wearables/data/overview). Limităm acest canal la comenzi și stare minimă. Pentru date sensibile testăm separat un [canal Bluetooth local](https://developer.android.com/develop/connectivity/bluetooth/connect-bluetooth-devices) autentificat între aplicații. Verificăm integritatea și confirmarea salvării înainte să eliminăm copia de transfer. Dacă legătura locală nu e disponibilă, datele rămân pe ceas.
- **Protecția datelor** · Explicăm că se pot auzi alte persoane și cerem acordul celor din cameră. Cu salvarea oprită, PCM rămâne în memoria RAM. Cu salvarea activă, păstrăm cel mult 20 s per fragment, în spațiu privat, fără backup, maximum 7 zile și 100 MB. Ștergerea elimină copiile SomnLens de pe ambele dispozitive, inclusiv la reconectare. Datele originale din Samsung Health rămân intacte.

## O singură cronologie

Păstrăm [contractul v1](audio-integration.md) și CSV-ul kitului. Definim separat v2 cu sursa audio `phone_mic` sau `watch_mic`, `sessionId`, originea UTC, fusul orar, evenimente și întreruperi. O măsurătoare conține canalul, sursa, începutul și sfârșitul UTC, valoarea, unitatea și calitatea dacă există. La reimport înlocuim înregistrarea după sursă și UID, inclusiv seria actualizată.

Calculăm duratele cu ceasul monoton al dispozitivului care capturează. La conectare verificăm decalajul între ceasuri și incertitudinea lui. Fără reper comun verificat sau decalaj confirmat, păstrăm pistele separate. Afișăm măsurătorile pe intervalele lor reale, fără a le extinde artificial la 1 Hz. De exemplu, o tuse de 2 s într-un interval SpO₂ de 1 minut evidențiază minutul complet. Nu atribuim minimul tusei. Nu deducem poziția toracelui, faze de somn sau apnee. Datele simulate rămân exclusiv în demo.

## Ordinea de implementare și testare

1. **Verificăm datele înainte de a construi graficul.** Începem cu A54 și repetăm pe S20 FE. Verificăm [Android 12+ și 1,5 GB RAM pentru Watch8](https://www.samsung.com/ro/support/mobile-devices/devices-and-operating-systems-that-work-with-samsung-galaxy-watch/), împerecherea și [Samsung Health 6.30.2+](https://developer.samsung.com/health/data/guide/introduction.html). Pe o noapte deja sincronizată, dacă există, măsurăm numărul de intervale, durata lor, acoperirea și cel mai lung gol pe fiecare canal. Repetăm cu o noapte nouă pentru întârzierea sincronizării. Păstrăm doar statistici anonime în raportul de test. [Samsung permite testarea locală în modul dezvoltator și cere aprobare pentru distribuția publică](https://developer.samsung.com/health/data/guide/app-verification.html).
2. **Demonstrăm controlul telefonului.** Cerere de pe ceas, confirmare pe telefon, blocare 10 minute, sunet real, oprire din ceas, redare pe telefon. Verificăm refuzul permisiunii, conexiunea întreruptă, comenzile repetate și oprirea din notificare. Arătăm eticheta obținută efectiv.
3. **Demonstrăm microfonul ceasului.** Probă de 30 de minute cu ecranul stins, telefon deconectat și apoi reconectat. Verificăm consumul, temperatura, zgomotul de la manșetă, întreruperile, transferul reluat și ștergerea. Repetăm fără salvare și verificăm absența fișierelor audio.
4. **Validăm două nopți comparabile.** Câte o noapte de aproximativ 8 h pentru fiecare sursă, mai întâi cu A54. Comparăm bateria ambelor dispozitive, spațiul, golurile, calitatea clipurilor și acoperirea pulsului și SpO₂. Repetăm pe S20 FE. Modul de pe ceas rămâne experimental până trece proba de autonomie. Raportul trebuie să funcționeze și dacă Samsung Health furnizează doar un rezumat sau nu furnizează date.
