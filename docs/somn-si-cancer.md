# Sleep and cancer: what the studies say

Checked on 17 December 2026. Numbers in brackets point to [surse.md](surse.md), which has the links and the confidence intervals.

## Short answer

- **Sleep apnea: mixed.** One study links severe apnea to cancer deaths [5] and one links an apnea diagnosis to new cancers [4]. A third found no link between how severe apnea is and new cancers [6].
- **Poor sleep quality: modestly higher risk** in several studies [1, 2, 16]. All rely on association, not proof.
- **Hours of sleep: no overall link** in three meta-analyses of all cancers [7, 8, 9] and one of breast cancer [10]. Where a link does appear, it is more often with long sleep.
- **Night shift work: probably carcinogenic to humans**, according to IARC (Group 2A) [17]. The evidence in humans is limited.

Almost all of this is observational. Early cancer can disturb sleep, and obesity, smoking or depression can affect both.

## Sleep apnea

This is the part closest to SomnLens, and the studies disagree.

| Study | Compared | Result |
|---|---|---|
| Nieto 2012 [5] | severe apnea (AHI 30 or more) with no apnea, 1,522 people, 22 years | **cancer deaths** 4.8 times as high (1.7–13.2) |
| Burch 2024 [4] | US veterans with and without an apnea diagnosis | **new cancers** HR 1.44 (1.32–1.57) |
| Sillah 2019 [6] | severe with mild apnea, all patients had apnea | **new cancers** HR 0.87 (0.52–1.45), no significant link |

How to read them:

- In Nieto, mild and moderate apnea had no statistically significant link, and the interval for severe apnea is very wide. The figures are adjusted for age, sex, body mass index and smoking.
- Nieto also grouped people by time spent below 90% oxygen. The highest group had 8.6 times the cancer deaths (2.6–28.7). SomnLens can't use this: its SpO2 is uncalibrated.
- Burch could not adjust for body weight or smoking, which are linked to both apnea and cancer.
- Sillah had no group without apnea, so it doesn't test whether apnea itself matters. Data on CPAP use were mostly missing.

## Sleep quality and insomnia

- **English adults aged 50 and over [1]:** poor sleep quality went with a higher cancer risk over 8 years, HR 1.59.
- **Kailuan, China [2]:** the worst sleep scores went with more cancer overall and at several sites. The abstract gives no figures for this.
- **UK Biobank [3]:** healthy sleep together with a healthy lifestyle went with a lower risk, HR 0.72. The lifestyle score includes smoking, so this figure is not the effect of sleep alone.
- **US veterans [4]:** any diagnosed sleep disorder, HR 1.45. Insomnia, HR 1.39. Same missing adjustments as above.
- **Breast cancer, 34 studies [16]:** poor sleep quality had a small link with getting breast cancer (OR 1.09), and a larger one with it progressing (1.55) or causing death (1.54).

**Insomnia is uncertain.** In UK Biobank its link with new cancers was very small (HR 1.03), and the genetic analysis found no causal link [13]. For breast cancer, the genetic evidence on insomnia was inconsistent [12].

## Hours of sleep

- **All cancers:** neither short nor long sleep was linked to cancer overall in three meta-analyses [7, 8, 9].
- **Colorectal cancer:** all three found more of it with long sleep (1.21 to 1.29). They pool overlapping studies, so this is not three separate confirmations. In the largest, the dose-response analysis did not support it [9].
- **Breast cancer:** no link in 65,410 cases [10].
- **Long sleep:** 9 hours or more went with slightly more cancer (HR 1.08) and cancer deaths (HR 1.19) in UK Biobank [11]. Genetic studies also point to long sleep, for all cancers [13] and for breast cancer [12]. Both genetic studies use UK Biobank data, as [11] does.
- **Short sleep:** linked to cancer in Asian populations only [9], and in people whose sleep fell over the years [14]. That second link was seen only under the age of 45.

## Body clock

- **Night shift work [17]:** IARC classifies it as Group 2A. Evidence is limited in humans, with positive associations for breast, prostate, colon and rectal cancer. It is sufficient in animals, for changes in the light-dark schedule. The group says how strong the evidence is, not how large the risk is.
- **Morning people [12]:** a morning preference went with slightly less breast cancer, and the genetic analysis supports it.

## After a breast cancer diagnosis

A genetic study found no evidence that sleep traits cause breast cancer deaths [15]. The pooled cohort studies do show a link [16]. Other explanations, such as illness or treatment disturbing sleep, could account for the difference.

## What SomnLens may say

Only if someone asks, and always with the limits:

> Unele studii observaționale au găsit o legătură între apneea de somn și cancer, altele nu. Nu dovedesc că apneea provoacă cancer. SomnLens nu evaluează riscul de cancer.

About the strongest figure:

> Într-un studiu pe 1.522 de oameni urmăriți 22 de ani, apneea severă a fost asociată cu un risc mai mare de deces prin cancer. Este o asociere, nu o dovadă a cauzei.

**Never say or show:**

- that SomnLens detects, predicts or lowers the risk of cancer
- that a person's rate, score or oxygen level says something about cancer
- "apnea causes cancer", or "4.8 times" without "deaths", "severe" and "association"
- that treating apnea prevents cancer: none of these studies shows it

**Keep it out of the app, the landing page, the doctor's report and the assistant.** SomnLens is a screening prototype with uncalibrated oxygen values. A cancer warning there would frighten people without giving them anything to act on.
