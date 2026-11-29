# The World in One Day — Sunday 29 November 2026

[![bounty](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/competitions/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/vjmunggahari-ui/news-image-20261129-ono10/rank.svg)](https://make.fun/competitions/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/vjmunggahari-ui/news-image-20261129-ono10/reward.svg)](https://make.fun/competitions/news-image-20261129)

A broadsheet front page summing up 29 November 2026's world news in one
image: **40 stories, 9 regions, 12 drawn scenes, a pinned world map with
13 story pins, a UTC timeline, a KPI strip, and per-story source plus
evidence labels (13 OFFICIAL / 25 REPORTED / 2 CLAIM).**

## The three biggest facts

1. **TAIWAN DECIDES** — KMT 11, DPP 10 of 22 mayor/county races; nuclear
   referendum YES wins 7,434,677 to 4,557,768 (62.0%, turnout 62.79%).
2. **SPAIN VOTES TODAY** — 38.7M eligible, 350 Congress seats, 176 to win;
   polls 09:00–20:00 CET, results before midnight.
3. **KUNAR SCHOOL BLAST** — 10 killed, 110 wounded, mostly children, in a
   mining-explosives depot blast beside a school in Andar Ser, Asadabad.

## How to run

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

`main.ts` (Node 22 stdlib only, no dependencies) writes exactly one file:
`$MAKEFUN_OUTPUT_DIR/entry.png`, 1024×1024 RGB PNG. It throws if
`MAKEFUN_OUTPUT_DIR` is unset and writes no dossier or any other file.
It self-checks on every run: it reads the PNG back, verifies the IHDR
dimensions are exactly 1024×1024, and pins the sha256 and byte length.
It is deterministic — run it twice and the sha256 is identical.

## Evidence labels

- **OFFICIAL** — a count or statement from the authority itself
  (e.g. Taiwan CEC vote totals, Spain INE electorate, USGS quake).
- **REPORTED** — reported by a news outlet, not yet an authority count.
- **CLAIM** — a single-party claim, unverified by a second authority
  (Durov's iOS warning; the AI-encryption-maths rumours).

Every fact was checked against 2+ live sources before 00:00 UTC.

## Story table

| # | Region | Headline | Source | Label |
|---|--------|----------|--------|-------|
| 1 | EAST ASIA | TAIWAN: KMT WINS 11 OF 22 RACES; DPP TAKES 10 | CEC | OFFICIAL |
| 2 | EAST ASIA | TAIWAN: NUCLEAR YES WINS 7,434,677 TO 4,557,768 | CEC | OFFICIAL |
| 3 | EAST ASIA | TAIPEI: CHIANG RE-ELECTED WITH 781,312 VOTES | CEC | OFFICIAL |
| 4 | EAST ASIA | TAIWAN COUNCILS: KMT 341 SEATS, DPP 309 OF 917 | CEC | OFFICIAL |
| 5 | EAST ASIA | CHINA TESTS NEW TAIWAN LANDING TACTICS IN DRILLS | ROUNDUP | REPORTED |
| 6 | EAST ASIA | CHESS: GUKESH-SINDAROV GAME 4 DRAWN, LEVEL 2-2 | THE HINDU | OFFICIAL |
| 7 | SOUTH ASIA | KUNAR: SCHOOL BLAST KILLS 10, WOUNDS 110 CHILDREN | INTERIOR MINISTRY | OFFICIAL |
| 8 | SOUTH ASIA | INDIA: DELIMITATION BILL SHIFTS 97 MPS' SEATS | NDTV | REPORTED |
| 9 | SOUTH ASIA | INDIA: CENTRE SEEKS FREEZE ON SEAT SHARES TO 2051 | ROUNDUP | REPORTED |
| 10 | SOUTH ASIA | INDIA: BJP HAILS WOMEN'S QUOTA, DELIMITATION | DECCAN CHRONICLE | REPORTED |
| 11 | SOUTH ASIA | PANT PASSES STOKES AS TOP WTC SIX-HITTER | THE HINDU | OFFICIAL |
| 12 | MIDDLE EAST | HORMUZ: TWO MORE TANKERS HIT MINES, IRGC SAYS | IRGC NAVY | REPORTED |
| 13 | MIDDLE EAST | GAZA: FUNERALS FOR 2 MSF WATCHMEN; 17 MSF DEAD | MSF | REPORTED |
| 14 | MIDDLE EAST | ZELENSKY: MERKURY SINKING HAD NO EU COORDINATION | ZELENSKY | OFFICIAL |
| 15 | MIDDLE EAST | NETANYAHU OFFERS EISENKOT FIRST TURN AS PM | BBC / NYT | REPORTED |
| 16 | MIDDLE EAST | SAUDI INTERCEPTS MISSILES AIMED AT RIYADH | THE HINDU | REPORTED |
| 17 | MIDDLE EAST | KUWAIT: 2 ITALIANS KILLED BY DRONE DEBRIS | ROUNDUP | REPORTED |
| 18 | MIDDLE EAST | ERDOGAN SIGNS MECCA DEFENCE PACT WITH RIYADH | ROUNDUP | REPORTED |
| 19 | EUROPE | SPAIN VOTES TODAY: 38.7M ELIGIBLE, 176 TO WIN | INE | OFFICIAL |
| 20 | EUROPE | SPAIN: PP LEADS POLLS, NEEDS VOX FOR MAJORITY | POLLS | REPORTED |
| 21 | EUROPE | UK NET MIGRATION LOWEST SINCE 1997 | ROUNDUP | REPORTED |
| 22 | EUROPE | FRANCE: FAR-RIGHT VIGILANTES FUEL UNREST | NYT | REPORTED |
| 23 | EUROPE | DAVIS CUP: SPAIN BEAT BRITAIN 2-0, INTO FINAL | OFFICIAL | OFFICIAL |
| 24 | EUROPE | BOSNIA: HATE PROBE OPENED INTO M. ZUPANIC | DISCLOSURE NEWS | REPORTED |
| 25 | NORTH AMERICA | USA: HACKERS BREACH AIR FORCE CLOUD ONE | REUTERS | REPORTED |
| 26 | NORTH AMERICA | MACY'S 100TH PARADE AFTER FIRST POSTPONEMENT | ROUNDUP | REPORTED |
| 27 | NORTH AMERICA | CALIFORNIA: 5.0 QUAKE FELT ACROSS LOS ANGELES | USGS | OFFICIAL |
| 28 | NORTH AMERICA | DUROV: OUTDATED IPHONES FACE MASS HACK ATTACKS | DUROV | CLAIM |
| 29 | NORTH AMERICA | NASA AIDS ARMY BLAST OF OLD EXPLOSIVES IN IOWA | NASA | OFFICIAL |
| 30 | LATIN AMERICA | VENEZUELA: CAPITULATION TO THE US, NYT SAYS | NYT | REPORTED |
| 31 | LATIN AMERICA | BRAZILIANS DUPED INTO FIGHTING FOR RUSSIA | NYT | REPORTED |
| 32 | AFRICA | SENEGAL REGAINS AFCON TITLE AFTER CAS RULING | A1 NEWS | REPORTED |
| 33 | AFRICA | DR CONGO: EBOLA CASES PASS 12,000, THOUSANDS DEAD | A1 NEWS | REPORTED |
| 34 | AFRICA | GUINEA-BISSAU DELAYS ELECTIONS TO NOV 2028 | AFRICAN SPECTATOR | REPORTED |
| 35 | AFRICA | RAMAPHOSA WINS BID TO SCRAP IMPEACHMENT REPORT | RADIO GENERATION | REPORTED |
| 36 | OCEANIA | NZ ELECTION DEADLOCK: OUTSIDER IS KINGMAKER | NEWSMRITI | REPORTED |
| 37 | OCEANIA | LYON DROPPED AFTER 13 YEARS; 577 WICKETS | CRICKET AUSTRALIA | OFFICIAL |
| 38 | GLOBAL | AI MAY HAVE CRACKED ENCRYPTION MATHS, EXPERTS SAY | GUARDIAN | CLAIM |
| 39 | GLOBAL | NOAH'S ARK WOOD DATED TO 4,300 YEARS | DISCLOSURE NEWS | REPORTED |
| 40 | GLOBAL | RED GIANT DEVOURS COMPANION STAR | DISCLOSURE NEWS | REPORTED |

## Corrections and notes

- **Taiwan count:** all 18,248 stations counted and the races are decided,
  but the counts are formally unofficial until the CEC confirms on 4 Dec.
  One secondary source reported KMT 12 instead of 11; this page follows
  the CEC-based 11–10–1 split confirmed by three outlets.
- **Spain:** the election result was not yet known at press time (polls
  close 19:00 UTC); the page reports the electorate, the seat math, and
  the final polls, not a result.
- **Kuwait:** the two Italian technicians killed by drone debris on
  Thursday are carried as a follow-up to the 27 Nov incident, not as a
  new 29 Nov event.
- **Timeline:** all times UTC. The Kunar blast time (05:30 UTC) is the
  10:00 local time reported by the Interior Ministry.
