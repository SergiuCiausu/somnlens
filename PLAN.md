# SomnLens: product and UI plan

Built from your two shared chats (Claude: hardware plan, ChatGPT: SomnLens review), the six inspiration images and the skills you named.
Interface language is Romanian, because the HealthON jury is.

## 0. The idea the UI has to sell

> Your average can improve while your breathing gets worse.

| | 2 Dec | 15 Dec |
|---|---|---|
| Oxygen drops per hour, as observed | 9 | **6** (looks 33% better) |
| On the back | 12 | 15 |
| On the side | 3 | 4.2 |
| At the same position mix (2/3 on the back) | 9 | **11.4** (27% worse) |

Every page either leads to this comparison or supports it. The numbers are the synthetic example from the ChatGPT chat; I rechecked the arithmetic.

**Two limits that shape all copy**
- It is a screening tool that sends people to a doctor. It never diagnoses.
- SpO₂ from the MAX30102 is uncalibrated, so the UI leads with *relative drops*, not absolute saturation.

## 1. Data to track

### 1a. From the hardware you have
| Data | Source | Rate | Status |
|---|---|---|---|
| Raw red and infrared light | MAX30102 | 50–100 Hz | Core |
| SpO₂ (estimated) | computed from red/IR ratio | 1 Hz | Core |
| Pulse | MAX30102 | 1 Hz | Core |
| Body position: back, left, right, front | MPU6050 (in the GY-87) | 1 Hz | Core |
| Movement and restlessness | MPU6050 | 1 Hz | Core |
| Breathing rate, chest movement | MPU6050 worn on the chest | 25 Hz raw | Core, experimental |
| Signal quality, finger contact, lost packets | computed | 1 Hz | Core: without it nobody can trust the rest |

The position sensor must be on the **chest**. On a finger clip it measures the hand. The two chats disagree here; the chest version is the one that works.

### 1b. With one more part
| Data | Source | Note |
|---|---|---|
| Snoring level, silence then gasp | phone microphone or INMP441 | Process locally, store features only, never audio |

### 1c. Entered by the person
| Data | When | Why |
|---|---|---|
| STOP-BANG: snoring, tiredness, observed pauses, blood pressure, BMI, age, neck, sex | once, then yearly | Risk before the first night. Check its licence before any commercial use |
| Alcohol, late meal, blocked nose | evening | Explains unusual nights |
| Medicine started or dose changed | when it happens | Marks the timeline for the doctor |
| Morning tiredness 1–5, headache, dry mouth | morning | Links signal to how the person feels |
| CPAP or oral device used | evening | Separates treated nights from untreated ones |

### 1d. Computed by fixed algorithms (not AI)
| Metric | Rule |
|---|---|
| Oxygen drop (event) | ≥3% below the median of the last ~2 min, for ≥10 s |
| ODI | drops ÷ recorded hours |
| ODI by position | drops in a position ÷ hours in that position |
| **Position-adjusted ODI** | each night's position rates weighted by one fixed position mix |
| Time below 90%, lowest SpO₂ | from cleaned signal |
| Pulse rise after an event | peak within 30 s minus the level before |
| Personal baseline | median and normal spread over the first 7 usable nights |
| Usable hours | hours with good signal; below 4 h the night is not scored |

## 2. What AI does

**Rule: algorithms count, AI explains.** The model never calculates a medical number. It calls a tool, receives JSON, and picks a card to show.

### 2a. Interpretation
| AI reads | AI answers |
|---|---|
| ODI per position over several nights | Did breathing change, or only the sleeping position? |
| Events + pulse + chest movement + snoring | Which events have several signals agreeing, and which rest on one |
| Nights + journal | What coincides with worse nights (coincides, never "causes") |
| New night against personal baseline | Is this unusual *for this person*? |
| Signal quality | Can tonight be trusted, and what to fix |
| STOP-BANG + nights | How strongly to suggest seeing a doctor |

### 2b. Reports
1. **Morning summary**: three sentences, one number, one action.
2. **Position comparison**: two nights, before and after adjusting.
3. **14-day change report**: baseline, direction, confidence.
4. **Doctor's report**: one printable page with method, limits and raw events.
5. **Signal check**: usable hours and why parts were dropped.
6. **Before/after report**: around a medicine, weight or treatment change.

### 2c. Suggestions it may give
- Repeat the night: too little usable signal.
- Record more nights: one night isn't a pattern.
- Try side sleeping *and measure it*: when back rate is at least twice the side rate.
- Log alcohol or a blocked nose: when an unusual night has no note.
- Talk to a doctor and bring this report: rising adjusted rate, high STOP-BANG, or severe range.
- Reseat the sensor: weak contact.

### 2d. What it must never do
Diagnose, rule apnea out, suggest starting, stopping or changing medicine or CPAP settings, or present AHI as measured. AHI appears only as a **range with a confidence level**. Severe symptoms (choking awake, sleepiness while driving) always get "see a doctor", whatever the numbers say.

### 2e. Tools for the assistant (ai-layer) and their cards (ai-cards)
| Tool | Risk | Card |
|---|---|---|
| `getNightSummary(date)` | read | `NightSummary` |
| `compareNights(a, b, backShare)` | read | `PositionCompare` |
| `listEvents(date, position?)` | read | `EventList` |
| `getTrend(days)` | read | `TrendChart` |
| `getSignalQuality(date)` | read | `SignalQuality` |
| `getRiskProfile()` | read | `RiskScore` |
| `addJournalEntry(...)` | write, asks first | `Confirm` |
| `createDoctorReport(range)` | write, asks first | `Confirm` |
| `shareReport(...)` | write, asks first; off at launch | `Confirm` |
| Delete night, change calibration | not exposed | none |

There is no backend yet, so `ai-layer` can't scan or generate anything. The prototypes already use its card contract: the assistant returns `{ "card": "...", "props": {...} }`, the props are checked, then rendered. The *JSON* button shows it.

## 3. Sidebar

| Group | Link | Question it answers |
|---|---|---|
| Nopți | **Azi** | How was last night, and what do I do? |
| | **Noaptea** | What exactly happened, minute by minute? |
| | **Poziții** | Is it me or my position? |
| | **Tendințe** | Am I changing? |
| Interpretare | **Asistent** | Explain it to me |
| | **Rapoarte** | What do I give the doctor? |
| Tu | **Jurnal** | What was different yesterday? |
| | **Profil de risc** | Should I be checked at all? |
| | **Dispozitiv** | Is the sensor working? |

### Page contents
- **Azi**: hero image tied to the night, AI sentence, adjusted ODI, four key numbers, position teaser, next step.
- **Noaptea**: synced lanes (SpO₂, pulse, position, snoring) with one crosshair, event list, zoom on one event.
- **Poziții**: two nights, rates per position, slider for the position mix, plain-language verdict. *This is the jury moment.*
- **Tendințe**: observed against adjusted over 14 nights, time on the back, table view.
- **Asistent**: chat, suggested questions, cards, JSON view, confirmation before any change.
- **Rapoarte**: A4 preview, print or save as PDF, list of report types.
- **Jurnal**: evening and morning check-in, past entries.
- **Profil de risc**: eight STOP-BANG questions with a live score.
- **Dispozitiv**: live waveform, contact, sample rate, wiring checks, calibration state.

## 4. The five files

| File | Inspiration | Idea |
|---|---|---|
| `1-dashboard-relief.html` | mountains, pastel glass | The front ridge of the landscape **is** the night's oxygen curve; valleys are drops |
| `2-dashboard-nocturn.html` | dark neon decks, AI assistant | The assistant is the centre, cards come out of it |
| `3-dashboard-pod.html` | 360 POD, hologram plinth | The sensor as a product render you can rotate, glass controls around it |
| `4-landing-zi.html` | glass spheres, pastel slides | Light page; visitors guess which night was better, then see the answer |
| `5-landing-noapte.html` | hologram globe, dark decks | Dark page; light beam landing on the product window |

All three dashboards contain all nine pages, so you are choosing a look and a home page, not features.

Layout-advisor's picks: split hero → problem/agitate/solve → scroll story for page 4 (its recommendation), device hero → zigzag rows for page 5 (its bold option).
Fonts: Google Sans (1, 4), Geologica (2), Zalando Sans Expanded with Zalando Sans (3, 5). Ten ranked pairings are in `font-specimen.html`.

## 5. Before tomorrow
1. **Check the rules** on work prepared in advance. Both chats flag this as the biggest non-technical risk.
2. **No breath-holding demo.** One chat suggests it, the other rejects it. I'd reject it too: the drop is late, often tiny, and it's a person being made short of breath on stage.
3. Check the UCDDB figures on the landing pages (25 recordings, 171.09 h, 998 drops, Spearman 0.773) against your `Dovezi-UCDDB.pdf`. I only have them from the chat.
4. Pick one dashboard and one landing page. Rehearse **Poziții** first.
