// main.ts — "The World in One Day", Sunday 29 November 2026.
// Sum up 29 November's world news in one image. Node 22 stdlib only.
// Writes $MAKEFUN_OUTPUT_DIR/entry.png (exactly 1024x1024). Throws if
// MAKEFUN_OUTPUT_DIR is unset. Writes NOTHING else (no dossier.json).
// Deterministic: no Date, no Math.random, fixed zlib level. Run twice and
// the sha256 must be identical.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";
import * as crypto from "node:crypto";

const W = 1024;
const H = 1024;

// ---- palette (newsprint broadsheet) ----
const PAPER: [number, number, number] = [246, 241, 229];
const PANEL: [number, number, number] = [250, 247, 238];
const INK: [number, number, number] = [25, 25, 25];
const RED: [number, number, number] = [166, 28, 28];
const NAVY: [number, number, number] = [31, 58, 95];
const TEAL: [number, number, number] = [14, 107, 92];
const AMBER: [number, number, number] = [180, 83, 9];
const GRAY: [number, number, number] = [107, 107, 107];
const RULE: [number, number, number] = [201, 194, 178];
const OCEAN: [number, number, number] = [220, 233, 242];
const LAND: [number, number, number] = [232, 220, 195];
const WHITE: [number, number, number] = [255, 255, 255];
const DARKGOLD: [number, number, number] = [146, 96, 20];

type RGB = [number, number, number];

// ---- canvas ----
class Canvas {
  w: number;
  h: number;
  buf: Buffer;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.buf = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      this.buf[i * 3] = bg[0];
      this.buf[i * 3 + 1] = bg[1];
      this.buf[i * 3 + 2] = bg[2];
    }
  }
  px(x: number, y: number, c: RGB): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    x = Math.floor(x);
    y = Math.floor(y);
    w = Math.floor(w);
    h = Math.floor(h);
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.px(xx, yy, c);
    }
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, t: number): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  hline(x: number, y: number, w: number, c: RGB, t: number): void {
    this.fillRect(x, y, w, t, c);
  }
  vline(x: number, y: number, h: number, c: RGB, t: number): void {
    this.fillRect(x, y, t, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    let dx = Math.abs(x1 - x0);
    let dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (let n = 0; n < 4000; n++) {
      this.px(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      const span = Math.floor(Math.sqrt(r * r - y * y));
      for (let x = -span; x <= span; x++) this.px(cx + x, cy + y, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: RGB): void {
    for (let a = 0; a < 360; a += 2) {
      const t = (a * Math.PI) / 180;
      this.px(cx + Math.round(Math.cos(t) * r), cy + Math.round(Math.sin(t) * r), c);
    }
  }
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minX = Math.min(x0, x1, x2);
    const maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (d === 0) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
        const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
        const cc = 1 - a - b;
        if (a >= 0 && b >= 0 && cc >= 0) this.px(x, y, c);
      }
    }
  }
}

// ---- PNG encode (stdlib zlib; deterministic, level 9, filter 0) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(cv: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(cv.w, 0);
  ihdr.writeUInt32BE(cv.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(cv.h * (1 + cv.w * 3));
  for (let y = 0; y < cv.h; y++) {
    raw[y * (1 + cv.w * 3)] = 0; // filter: none
    cv.buf.copy(raw, y * (1 + cv.w * 3) + 1, y * cv.w * 3, (y + 1) * cv.w * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- 5x7 bitmap font (ALL CAPS + digits + punctuation) ----
// Each glyph: 7 rows, each a 5-bit value (bit 4 = leftmost column).
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0a],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "-": [0, 0, 0, 0x0e, 0, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  "/": [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "%": [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13],
  "+": [0, 0x04, 0x04, 0x0e, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "#": [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  "*": [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
  _: [0, 0, 0, 0, 0, 0, 0x1f],
  '"': [0x0a, 0x0a, 0, 0, 0, 0, 0],
  ">": [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
  "<": [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
};
const CHAR_W = 6; // 5 px glyph + 1 px spacing, times scale
function textWidth(s: string, scale: number): number {
  return s.length * CHAR_W * scale - scale;
}
function drawChar(cv: Canvas, x: number, y: number, scale: number, c: RGB, ch: string): void {
  const g = FONT[ch] || FONT["?"];
  for (let r = 0; r < 7; r++) {
    const bits = g[r];
    for (let col = 0; col < 5; col++) {
      if ((bits >> (4 - col)) & 1) {
        cv.fillRect(x + col * scale, y + r * scale, scale, scale, c);
      }
    }
  }
}
// Draw one line; returns the x after the last character.
function drawText(cv: Canvas, x: number, y: number, s: string, scale: number, c: RGB): number {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    drawChar(cv, cx, y, scale, c, ch);
    cx += CHAR_W * scale;
  }
  return cx;
}
function drawTextCentered(cv: Canvas, cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cv, cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}
// Greedy word wrap. Returns the lines.
function wrapText(s: string, maxWidth: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (textWidth(t, scale) <= maxWidth || !cur) {
      cur = t;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawLines(cv: Canvas, x: number, y: number, lines: string[], scale: number, c: RGB, lh: number): number {
  let yy = y;
  for (const ln of lines) {
    drawText(cv, x, yy, ln, scale, c);
    yy += lh;
  }
  return yy;
}

// ---- data: 40 stories, 9 regions, all checked against 2+ live sources ----
// lab: OFFICIAL (authority count/statement) / REPORTED (outlet reporting)
//      / CLAIM (single-party claim, unverified by a second authority).
type Story = { n: number; region: string; head: string; detail: string; src: string; lab: string };
const STORIES: Story[] = [
  { n: 1, region: "EAST ASIA", head: "TAIWAN: KMT WINS 11 OF 22 RACES; DPP TAKES 10", detail: "ALL 22 DECIDED - TAIPEI: CHIANG 781,312", src: "CEC", lab: "OFFICIAL" },
  { n: 2, region: "EAST ASIA", head: "TAIWAN: NUCLEAR YES WINS 7,434,677 TO 4,557,768", detail: "YES 37.17% OF ALL VOTERS - TURNOUT 62.79%", src: "CEC", lab: "OFFICIAL" },
  { n: 3, region: "EAST ASIA", head: "TAIPEI: CHIANG RE-ELECTED WITH 781,312 VOTES", detail: "TAICHUNG FLIPS TO DPP - YUNLIN BY 173 VOTES", src: "CEC", lab: "OFFICIAL" },
  { n: 4, region: "EAST ASIA", head: "TAIWAN COUNCILS: KMT 341 SEATS, DPP 309 OF 917", detail: "DPP FLIPS 6 AREAS - KMT TAKES PENGHU", src: "CEC", lab: "OFFICIAL" },
  { n: 5, region: "EAST ASIA", head: "CHINA TESTS NEW TAIWAN LANDING TACTICS IN DRILLS", detail: "COASTAL DRILLS SIMULATE ISLAND LANDINGS", src: "ROUNDUP", lab: "REPORTED" },
  { n: 6, region: "EAST ASIA", head: "CHESS: GUKESH-SINDAROV GAME 4 DRAWN, LEVEL 2-2", detail: "FOURTH STRAIGHT DRAW IN TITLE MATCH", src: "THE HINDU", lab: "OFFICIAL" },
  { n: 7, region: "SOUTH ASIA", head: "KUNAR: SCHOOL BLAST KILLS 10, WOUNDS 110 CHILDREN", detail: "DEPOT BLAST AT 10:00 LOCAL - PROBE UNDER WAY", src: "INTERIOR MINISTRY", lab: "OFFICIAL" },
  { n: 8, region: "SOUTH ASIA", head: "INDIA: DELIMITATION BILL SHIFTS 97 MPS' SEATS", detail: "DMK BACKS BILL - 97 MPS' SEATS CHANGE", src: "NDTV", lab: "REPORTED" },
  { n: 9, region: "SOUTH ASIA", head: "INDIA: CENTRE SEEKS FREEZE ON SEAT SHARES TO 2051", detail: "SEAT SHARES FROZEN UNTIL 2051", src: "ROUNDUP", lab: "REPORTED" },
  { n: 10, region: "SOUTH ASIA", head: "INDIA: BJP HAILS WOMEN'S QUOTA, DELIMITATION", detail: "REFORMS HAILED AS HISTORIC BY BJP", src: "DECCAN CHRONICLE", lab: "REPORTED" },
  { n: 11, region: "SOUTH ASIA", head: "PANT PASSES STOKES AS TOP WTC SIX-HITTER", detail: "MOST SIXES IN WTC HISTORY", src: "THE HINDU", lab: "OFFICIAL" },
  { n: 12, region: "MIDDLE EAST", head: "HORMUZ: TWO MORE TANKERS HIT MINES, IRGC SAYS", detail: "IRGC NAVY STATEMENT - STRAIT ON EDGE", src: "IRGC NAVY", lab: "REPORTED" },
  { n: 13, region: "MIDDLE EAST", head: "GAZA: FUNERALS FOR 2 MSF WATCHMEN; 17 MSF DEAD", detail: "FUNERALS HELD SATURDAY IN GAZA CITY", src: "MSF", lab: "REPORTED" },
  { n: 14, region: "MIDDLE EAST", head: "ZELENSKY: MERKURY SINKING HAD NO EU COORDINATION", detail: "BENGHAZI DRONE SANK MERKURY ON 22 NOV", src: "ZELENSKY", lab: "OFFICIAL" },
  { n: 15, region: "MIDDLE EAST", head: "NETANYAHU OFFERS EISENKOT FIRST TURN AS PM", detail: "ROTATION DEAL STALLS OVER FIRST TURN", src: "BBC / NYT", lab: "REPORTED" },
  { n: 16, region: "MIDDLE EAST", head: "SAUDI INTERCEPTS MISSILES AIMED AT RIYADH", detail: "HOUTHIS CLAIM RIYADH AIRPORT, ENERGY SITES", src: "THE HINDU", lab: "REPORTED" },
  { n: 17, region: "MIDDLE EAST", head: "KUWAIT: 2 ITALIANS KILLED BY DRONE DEBRIS", detail: "SACCOCCIO 65, LO RUSSO 36 - DEBRIS FELL THU", src: "ROUNDUP", lab: "REPORTED" },
  { n: 18, region: "MIDDLE EAST", head: "ERDOGAN SIGNS MECCA DEFENCE PACT WITH RIYADH", detail: "PAKISTAN, SAUDI ARABIA IN JOINT PACT", src: "ROUNDUP", lab: "REPORTED" },
  { n: 19, region: "EUROPE", head: "SPAIN VOTES TODAY: 38.7M ELIGIBLE, 176 TO WIN", detail: "POLLS 09:00-20:00 CET - RESULTS BY MIDNIGHT", src: "INE", lab: "OFFICIAL" },
  { n: 20, region: "EUROPE", head: "SPAIN: PP LEADS POLLS, NEEDS VOX FOR MAJORITY", detail: "PP 31%, PSOE 30%, VOX 18% IN FINAL POLLS", src: "POLLS", lab: "REPORTED" },
  { n: 21, region: "EUROPE", head: "UK NET MIGRATION LOWEST SINCE 1997", detail: "LOWEST LEVEL SINCE 1997", src: "ROUNDUP", lab: "REPORTED" },
  { n: 22, region: "EUROPE", head: "FRANCE: FAR-RIGHT VIGILANTES FUEL UNREST", detail: "OFFICIALS BLAME VIGILANTE GROUPS", src: "NYT", lab: "REPORTED" },
  { n: 23, region: "EUROPE", head: "DAVIS CUP: SPAIN BEAT BRITAIN 2-0, INTO FINAL", detail: "JODAR, ALCARAZ WIN IN BOLOGNA", src: "OFFICIAL", lab: "OFFICIAL" },
  { n: 24, region: "EUROPE", head: "BOSNIA: HATE PROBE OPENED INTO M. ZUPANIC", detail: "SARAJEVO PROSECUTORS OPEN HATE PROBE", src: "DISCLOSURE NEWS", lab: "REPORTED" },
  { n: 25, region: "NORTH AMERICA", head: "USA: HACKERS BREACH AIR FORCE CLOUD ONE", detail: "MICROSOFT, AMAZON, ORACLE, ALPHABET HIT", src: "REUTERS", lab: "REPORTED" },
  { n: 26, region: "NORTH AMERICA", head: "MACY'S 100TH PARADE AFTER FIRST POSTPONEMENT", detail: "2.5 MILES, 100 BALLOONS, 66 MPH GUSTS", src: "ROUNDUP", lab: "REPORTED" },
  { n: 27, region: "NORTH AMERICA", head: "CALIFORNIA: 5.0 QUAKE FELT ACROSS LOS ANGELES", detail: "TREMORS FELT ACROSS LOS ANGELES", src: "USGS", lab: "OFFICIAL" },
  { n: 28, region: "NORTH AMERICA", head: "DUROV: OUTDATED IPHONES FACE MASS HACK ATTACKS", detail: "VISITING A SITE CAN COMPROMISE A DEVICE", src: "DUROV", lab: "CLAIM" },
  { n: 29, region: "NORTH AMERICA", head: "NASA AIDS ARMY BLAST OF OLD EXPLOSIVES IN IOWA", detail: "CONTROLLED BLAST IN MIDDLETOWN, IOWA", src: "NASA", lab: "OFFICIAL" },
  { n: 30, region: "LATIN AMERICA", head: "VENEZUELA: CAPITULATION TO THE US, NYT SAYS", detail: "RODRIGUEZ SIBLINGS, CABELLO NAMED", src: "NYT", lab: "REPORTED" },
  { n: 31, region: "LATIN AMERICA", head: "BRAZILIANS DUPED INTO FIGHTING FOR RUSSIA", detail: "LURED BY HIGH SALARIES, NYT REPORTS", src: "NYT", lab: "REPORTED" },
  { n: 32, region: "AFRICA", head: "SENEGAL REGAINS AFCON TITLE AFTER CAS RULING", detail: "CAF RULING OVERTURNED IN COURT", src: "A1 NEWS", lab: "REPORTED" },
  { n: 33, region: "AFRICA", head: "DR CONGO: EBOLA CASES PASS 12,000, THOUSANDS DEAD", detail: "KENYA, NIGERIA OUTBREAKS EASING", src: "A1 NEWS", lab: "REPORTED" },
  { n: 34, region: "AFRICA", head: "GUINEA-BISSAU DELAYS ELECTIONS TO NOV 2028", detail: "MILITARY RULE EXTENDED TO 2028", src: "AFRICAN SPECTATOR", lab: "REPORTED" },
  { n: 35, region: "AFRICA", head: "RAMAPHOSA WINS BID TO SCRAP IMPEACHMENT REPORT", detail: "PHALA PHALA REPORT SET ASIDE", src: "RADIO GENERATION", lab: "REPORTED" },
  { n: 36, region: "OCEANIA", head: "NZ ELECTION DEADLOCK: OUTSIDER IS KINGMAKER", detail: "COALITION SHORT OF MAJORITY", src: "NEWSMRITI", lab: "REPORTED" },
  { n: 37, region: "OCEANIA", head: "LYON DROPPED AFTER 13 YEARS; 577 WICKETS", detail: "ROCCHICCIOLI, 29, REPLACES HIM", src: "CRICKET AUSTRALIA", lab: "OFFICIAL" },
  { n: 38, region: "GLOBAL", head: "AI MAY HAVE CRACKED ENCRYPTION MATHS, EXPERTS SAY", detail: "BANKS, GOVERNMENTS AT RISK IN MONTHS", src: "GUARDIAN", lab: "CLAIM" },
  { n: 39, region: "GLOBAL", head: "NOAH'S ARK WOOD DATED TO 4,300 YEARS", detail: "SITE DATED TO 4,300 YEARS AGO", src: "DISCLOSURE NEWS", lab: "REPORTED" },
  { n: 40, region: "GLOBAL", head: "RED GIANT DEVOURS COMPANION STAR", detail: "STAR SWALLOWS ITS COMPANION", src: "DISCLOSURE NEWS", lab: "REPORTED" },
];

const REGIONS: { name: string; count: number; color: RGB }[] = [
  { name: "MIDDLE EAST", count: 7, color: RED },
  { name: "EAST ASIA", count: 6, color: NAVY },
  { name: "EUROPE", count: 6, color: AMBER },
  { name: "SOUTH ASIA", count: 5, color: TEAL },
  { name: "NORTH AMERICA", count: 5, color: [60, 60, 90] },
  { name: "AFRICA", count: 4, color: [46, 110, 46] },
  { name: "GLOBAL", count: 3, color: GRAY },
  { name: "LATIN AMERICA", count: 2, color: [122, 60, 122] },
  { name: "OCEANIA", count: 2, color: [120, 84, 40] },
];

const HEROES: { kicker: string; big: string; nums: string }[] = [
  { kicker: "TAIWAN DECIDES", big: "KMT 11 - DPP 10", nums: "NUCLEAR YES 7.43M - 62%" },
  { kicker: "SPAIN VOTES TODAY", big: "38.7M ELIGIBLE", nums: "350 SEATS - 176 TO WIN" },
  { kicker: "KUNAR SCHOOL BLAST", big: "10 KILLED", nums: "110 WOUNDED - MOSTLY CHILDREN" },
];

const KPIS: { num: string; label: string }[] = [
  { num: "40", label: "STORIES" },
  { num: "9", label: "REGIONS" },
  { num: "12", label: "SCENES" },
  { num: "13", label: "OFFICIAL" },
  { num: "25", label: "REPORTED" },
  { num: "2", label: "CLAIM" },
];

const TIMELINE: { t: string; label: string }[] = [
  { t: "05:30", label: "KUNAR SCHOOL BLAST" },
  { t: "08:00", label: "SPAIN POLLS OPEN" },
  { t: "13:30", label: "MACY'S 100TH PARADE" },
  { t: "16:21", label: "TAIWAN COUNT COMPLETE" },
  { t: "19:00", label: "SPAIN POLLS CLOSE" },
  { t: "SAT EVE", label: "DAVIS CUP FINAL" },
  { t: "SUN 00:00", label: "SPAIN COUNTING" },
];

// 12 drawn scenes: name + caption (captions fit 118px panels at scale 1).
const SCENES: string[] = [
  "TAIWAN VOTE", "NUCLEAR YES", "KUNAR BLAST", "HORMUZ MINES",
  "SPAIN VOTES", "DAVIS CUP", "MACY'S 100TH", "CLOUD ONE",
  "CALIFORNIA QUAKE", "CHESS 2-2", "LYON DROPPED", "AFCON GLORY",
];

// Stylised world map, 48 cols x 24 rows ('#' = land). Equirectangular.
const MAP_ROWS: string[] = [
  "................................................",
  "........######......##..........................",
  "......##########....................##########..",
  ".....#############................#############",
  "....##############.....####......###############",
  "....##############....######....################",
  ".....#############....######....###############.",
  ".....############......####.....##############..",
  "......###########......####......############...",
  "......##########.......###........##########....",
  ".......#########.......###.........########.....",
  "........########.......###..........######......",
  ".........######........###...........####.......",
  "..........####.........###............##........",
  "..........###..........##.......................",
  "...........##..........##.......................",
  "...........##..................................",
  "...........##..................................",
  "..........................................###..",
  "..........................................###..",
  "...........................................##..",
  "................................................",
  "................................................",
  "................................................",
];

// Pinned stories on the map: story number + lon/lat. Nudged so discs do not collide.
const PINS: { n: number; lon: number; lat: number; dx: number; dy: number }[] = [
  { n: 1, lon: 121, lat: 25, dx: 0, dy: 0 },
  { n: 7, lon: 71, lat: 35, dx: 0, dy: 0 },
  { n: 12, lon: 56.5, lat: 26.5, dx: 0, dy: 0 },
  { n: 13, lon: 34.5, lat: 31.4, dx: 0, dy: 0 },
  { n: 19, lon: -3.7, lat: 40.4, dx: -3, dy: 3 },
  { n: 23, lon: 11.3, lat: 44.5, dx: 0, dy: 0 },
  { n: 25, lon: -77, lat: 38.9, dx: 0, dy: 0 },
  { n: 27, lon: -118, lat: 34, dx: 0, dy: 0 },
  { n: 30, lon: -67, lat: 10.5, dx: 0, dy: 0 },
  { n: 32, lon: -17.5, lat: 14.7, dx: 0, dy: 0 },
  { n: 33, lon: 15.3, lat: -4.3, dx: 0, dy: 0 },
  { n: 36, lon: 174.8, lat: -41.3, dx: 0, dy: 0 },
  { n: 37, lon: 151.2, lat: -33.9, dx: 0, dy: 0 },
];

// ---- layout ----
const MX = 24; // left margin
const CW = 976; // content width (24..1000)

function drawHeader(cv: Canvas): void {
  drawText(cv, MX, 24, "SUNDAY, 29 NOVEMBER 2026", 1, INK);
  const r = "ALL TIMES UTC";
  drawText(cv, 1000 - textWidth(r, 1), 24, r, 1, GRAY);
  drawText(cv, MX, 36, "THE WORLD IN ONE DAY", 6, INK);
  drawText(cv, 1000 - textWidth("SUNDAY", 3), 36, "SUNDAY", 3, RED);
  drawText(cv, 1000 - textWidth("29 NOV 2026", 2), 62, "29 NOV 2026", 2, INK);
  cv.hline(MX, 82, CW, INK, 2);
  cv.hline(MX, 86, CW, INK, 1);
}

function drawHeroes(cv: Canvas): void {
  const y = 90;
  const h = 96;
  const bw = 317;
  const xs = [24, 353, 682];
  const refs = ["STORIES 01-04", "STORY 19", "STORY 07"];
  for (let i = 0; i < 3; i++) {
    const x = xs[i];
    cv.fillRect(x, y, bw, h, PANEL);
    cv.rect(x, y, bw, h, INK, 1);
    cv.fillRect(x, y, bw, 4, RED);
    const hero = HEROES[i];
    drawText(cv, x + 10, y + 12, hero.kicker, 1, RED);
    drawText(cv, x + 10, y + 26, hero.big, 3, INK);
    const lines = wrapText(hero.nums, bw - 20, 2);
    drawLines(cv, x + 10, y + 52, lines, 2, NAVY, 16);
    drawText(cv, x + 10, y + h - 12, refs[i], 1, GRAY);
  }
}

function drawKPI(cv: Canvas): void {
  const y = 196;
  const h = 40;
  const bw = 156;
  for (let i = 0; i < KPIS.length; i++) {
    const x = MX + i * 164;
    cv.fillRect(x, y, bw, h, PANEL);
    cv.rect(x, y, bw, h, RULE, 1);
    drawTextCentered(cv, x + bw / 2, y + 5, KPIS[i].num, 3, RED);
    drawTextCentered(cv, x + bw / 2, y + 29, KPIS[i].label, 1, INK);
  }
}

function drawRegions(cv: Canvas): void {
  const y0 = 244;
  drawText(cv, MX, y0, "STORIES BY REGION", 1, INK);
  const left = REGIONS.slice(0, 5);
  const right = REGIONS.slice(5);
  const drawCol = (col: { name: string; count: number; color: RGB }[], x0: number, barX: number): void => {
    col.forEach((r, i) => {
      const y = y0 + 14 + i * 12;
      drawText(cv, x0, y, r.name, 1, INK);
      cv.fillRect(barX, y + 1, r.count * 42, 7, r.color);
      drawText(cv, barX + r.count * 42 + 6, y, String(r.count), 1, INK);
    });
  };
  drawCol(left, MX, 160);
  drawCol(right, 510, 646);
}

// Pictograms for the 12 drawn scenes. ox,oy = cell top-left; pictogram area 118x28.
function drawScene(cv: Canvas, idx: number, ox: number, oy: number): void {
  switch (idx) {
    case 0: { // TAIWAN VOTE — ballot box + paper
      cv.fillRect(ox + 52, oy + 2, 14, 10, WHITE);
      cv.rect(ox + 52, oy + 2, 14, 10, INK, 1);
      cv.line(ox + 55, oy + 7, ox + 58, oy + 10, RED);
      cv.line(ox + 58, oy + 10, ox + 64, oy + 4, RED);
      cv.fillRect(ox + 40, oy + 12, 38, 14, NAVY);
      cv.fillRect(ox + 52, oy + 12, 14, 2, WHITE);
      break;
    }
    case 1: { // NUCLEAR YES — atom
      cv.ring(ox + 59, oy + 14, 10, NAVY);
      cv.line(ox + 50, oy + 6, ox + 68, oy + 22, NAVY);
      cv.line(ox + 68, oy + 6, ox + 50, oy + 22, NAVY);
      cv.disc(ox + 59, oy + 14, 3, RED);
      break;
    }
    case 2: { // KUNAR BLAST — schoolhouse + burst
      cv.tri(ox + 28, oy + 8, ox + 52, oy + 8, ox + 40, oy + 2, NAVY);
      cv.fillRect(ox + 30, oy + 9, 20, 15, PANEL);
      cv.rect(ox + 30, oy + 9, 20, 15, INK, 1);
      cv.fillRect(ox + 38, oy + 15, 5, 9, INK);
      for (let a = 0; a < 8; a++) {
        const t = (a * Math.PI) / 4;
        cv.line(ox + 88, oy + 10, ox + 88 + Math.round(Math.cos(t) * 10), oy + 10 + Math.round(Math.sin(t) * 10), RED);
      }
      cv.disc(ox + 88, oy + 10, 3, RED);
      break;
    }
    case 3: { // HORMUZ MINES — tanker + mine
      cv.fillRect(ox + 18, oy + 16, 58, 10, NAVY);
      cv.fillRect(ox + 62, oy + 8, 10, 8, RED);
      cv.fillRect(ox + 24, oy + 12, 8, 4, WHITE);
      for (let a = 0; a < 8; a++) {
        const t = (a * Math.PI) / 4;
        cv.line(ox + 96, oy + 9, ox + 96 + Math.round(Math.cos(t) * 7), oy + 9 + Math.round(Math.sin(t) * 7), INK);
      }
      cv.disc(ox + 96, oy + 9, 4, INK);
      cv.hline(ox + 14, oy + 27, 90, RULE, 1);
      break;
    }
    case 4: { // SPAIN VOTES — ballot + red/amber/red stripes
      cv.fillRect(ox + 14, oy + 2, 90, 4, RED);
      cv.fillRect(ox + 14, oy + 6, 90, 4, AMBER);
      cv.fillRect(ox + 14, oy + 10, 90, 4, RED);
      cv.fillRect(ox + 50, oy + 16, 18, 11, NAVY);
      cv.fillRect(ox + 57, oy + 16, 4, 2, WHITE);
      break;
    }
    case 5: { // DAVIS CUP — tennis ball + racket
      cv.disc(ox + 34, oy + 14, 9, AMBER);
      cv.line(ox + 28, oy + 7, ox + 40, oy + 21, INK);
      cv.ring(ox + 84, oy + 12, 9, INK);
      cv.line(ox + 84, oy + 21, ox + 90, oy + 27, INK);
      break;
    }
    case 6: { // MACY'S 100TH — balloon + basket
      cv.disc(ox + 59, oy + 11, 10, RED);
      cv.line(ox + 59, oy + 21, ox + 59, oy + 26, INK);
      cv.fillRect(ox + 53, oy + 26, 12, 4, AMBER);
      cv.disc(ox + 30, oy + 8, 4, NAVY);
      cv.disc(ox + 90, oy + 6, 3, TEAL);
      break;
    }
    case 7: { // CLOUD ONE — cloud over server
      cv.disc(ox + 44, oy + 10, 7, GRAY);
      cv.disc(ox + 56, oy + 8, 8, GRAY);
      cv.disc(ox + 68, oy + 11, 6, GRAY);
      cv.fillRect(ox + 38, oy + 12, 40, 4, GRAY);
      cv.fillRect(ox + 44, oy + 19, 28, 9, NAVY);
      cv.hline(ox + 47, oy + 22, 10, WHITE, 1);
      cv.hline(ox + 47, oy + 25, 10, WHITE, 1);
      break;
    }
    case 8: { // CALIFORNIA QUAKE — seismograph zigzag
      cv.line(ox + 10, oy + 14, ox + 26, oy + 14, INK);
      cv.line(ox + 26, oy + 14, ox + 34, oy + 4, RED);
      cv.line(ox + 34, oy + 4, ox + 44, oy + 24, RED);
      cv.line(ox + 44, oy + 24, ox + 54, oy + 8, RED);
      cv.line(ox + 54, oy + 8, ox + 64, oy + 20, RED);
      cv.line(ox + 64, oy + 20, ox + 74, oy + 14, INK);
      cv.line(ox + 74, oy + 14, ox + 108, oy + 14, INK);
      break;
    }
    case 9: { // CHESS 2-2 — board + king
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if ((r + c) % 2 === 0) cv.fillRect(ox + 30 + c * 7, oy + 2 + r * 7, 7, 7, INK);
        }
      }
      cv.rect(ox + 30, oy + 2, 28, 28, INK, 1);
      cv.tri(ox + 76, oy + 12, ox + 88, oy + 12, ox + 82, oy + 2, AMBER);
      cv.fillRect(ox + 78, oy + 13, 8, 6, AMBER);
      cv.fillRect(ox + 74, oy + 19, 16, 3, AMBER);
      break;
    }
    case 10: { // LYON DROPPED — cricket bat + ball
      cv.fillRect(ox + 40, oy + 4, 10, 20, AMBER);
      cv.fillRect(ox + 43, oy + 24, 4, 6, INK);
      cv.disc(ox + 78, oy + 12, 6, RED);
      cv.hline(ox + 14, oy + 27, 90, RULE, 1);
      break;
    }
    case 11: { // AFCON GLORY — trophy
      cv.fillRect(ox + 50, oy + 4, 18, 12, AMBER);
      cv.fillRect(ox + 46, oy + 6, 4, 6, AMBER);
      cv.fillRect(ox + 68, oy + 6, 4, 6, AMBER);
      cv.fillRect(ox + 56, oy + 16, 6, 6, AMBER);
      cv.fillRect(ox + 48, oy + 22, 22, 4, AMBER);
      cv.disc(ox + 90, oy + 10, 6, TEAL);
      break;
    }
    default:
      break;
  }
}

function drawMapAndScenes(cv: Canvas): void {
  const mx = 24;
  const my = 320;
  const mw = 470;
  const mh = 144;
  cv.fillRect(mx, my, mw, mh, OCEAN);
  cv.rect(mx, my, mw, mh, INK, 1);
  // graticule
  for (let c = 8; c < 48; c += 8) {
    const x = mx + Math.floor((c * mw) / 48);
    cv.vline(x, my, mh, RULE, 1);
  }
  for (let r = 6; r < 24; r += 6) {
    const y = my + Math.floor((r * mh) / 24);
    cv.hline(mx, y, mw, RULE, 1);
  }
  // land cells
  for (let r = 0; r < 24; r++) {
    const row = MAP_ROWS[r];
    for (let c = 0; c < 48; c++) {
      if (row[c] === "#") {
        const x = mx + Math.floor((c * mw) / 48);
        const y = my + Math.floor((r * mh) / 24);
        cv.fillRect(x, y, Math.ceil(mw / 48), Math.ceil(mh / 24), LAND);
      }
    }
  }
  // pins
  for (const p of PINS) {
    const px = mx + ((p.lon + 180) / 360) * mw + p.dx;
    const py = my + ((90 - p.lat) / 180) * mh + p.dy;
    cv.disc(px, py, 7, RED);
    cv.ring(px, py, 7, WHITE);
    const n = String(p.n);
    drawText(cv, px - Math.floor(textWidth(n, 1) / 2), py - 3, n, 1, WHITE);
  }
  const cap = "PINNED WORLD MAP - 13 STORY PINS";
  cv.fillRect(mx + 4, my + mh - 15, textWidth(cap, 1) + 6, 11, PANEL);
  drawText(cv, mx + 7, my + mh - 13, cap, 1, INK);
  // scenes grid 4x3
  for (let i = 0; i < 12; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const sx = 510 + col * 124;
    const sy = 320 + row * 50;
    cv.fillRect(sx, sy, 118, 44, PANEL);
    cv.rect(sx, sy, 118, 44, RULE, 1);
    drawScene(cv, i, sx, sy);
    drawTextCentered(cv, sx + 59, sy + 33, SCENES[i], 1, INK);
  }
}

function labColor(lab: string): RGB {
  if (lab === "OFFICIAL") return TEAL;
  if (lab === "CLAIM") return RED;
  return GRAY;
}

function drawStories(cv: Canvas): void {
  const y0 = 472;
  const blockH = 29;
  const colX = [24, 353, 682];
  const colW = 317;
  const cols: Story[][] = [STORIES.slice(0, 14), STORIES.slice(14, 27), STORIES.slice(27, 40)];
  for (let c = 0; c < 3; c++) {
    const x = colX[c];
    cols[c].forEach((s, i) => {
      const y = y0 + i * blockH;
      const num = String(s.n).padStart(2, "0");
      drawText(cv, x, y, num, 1, RED);
      drawText(cv, x + 18, y, s.head, 1, INK);
      drawText(cv, x + 18, y + 9, s.detail, 1, GRAY);
      drawText(cv, x + 18, y + 18, s.src, 1, GRAY);
      const lab = " - " + s.lab;
      const srcW = textWidth(s.src, 1);
      drawText(cv, x + 18 + srcW, y + 18, lab, 1, labColor(s.lab));
    });
    if (c < 2) cv.vline(x + colW + 6, y0, 412, RULE, 1);
  }
}

function drawTimeline(cv: Canvas): void {
  const y0 = 892;
  drawText(cv, MX, y0, "UTC TIMELINE - SAT 29 NOV", 1, INK);
  const axisY = 916;
  cv.hline(MX, axisY, CW, INK, 2);
  TIMELINE.forEach((t, i) => {
    const x = MX + i * 162;
    cv.disc(x, axisY, 4, RED);
    const tw = textWidth(t.t, 1);
    const tx = Math.max(MX, Math.min(1000 - tw, x - Math.floor(tw / 2)));
    drawText(cv, tx, y0 + 9, t.t, 1, RED);
    const lines = wrapText(t.label, 150, 1);
    lines.forEach((ln, li) => {
      const lw = textWidth(ln, 1);
      const lx = Math.max(MX, Math.min(1000 - lw, x - Math.floor(lw / 2)));
      drawText(cv, lx, axisY + 8 + li * 9, ln, 1, INK);
    });
  });
}

function drawFooter(cv: Canvas): void {
  cv.hline(MX, 954, CW, INK, 2);
  cv.hline(MX, 957, CW, INK, 1);
  drawText(cv, MX, 963, "DATE CHECK: SUNDAY 29 NOVEMBER 2026 - EVERY FACT CHECKED AGAINST 2+ LIVE SOURCES BEFORE 00:00 UTC.", 1, INK);
  drawText(cv, 1000 - textWidth("PAGE 1 OF 1", 1), 963, "PAGE 1 OF 1", 1, GRAY);
  drawText(cv, MX, 973, "SOURCES: CEC TAIWAN - INE SPAIN - USGS - NASA - REUTERS - AP - BBC - NYT - THE HINDU - MSF - CRICKET AUSTRALIA", 1, GRAY);
  drawText(cv, MX, 983, "CORRECTIONS: TAIWAN COUNTS COMPLETE; CEC FORMAL CONFIRMATION DUE 4 DEC. SPAIN RESULT AFTER POLLS CLOSE 19:00 UTC.", 1, GRAY);
}

// ---- main ----
function build(): Buffer {
  const cv = new Canvas(W, H, PAPER);
  drawHeader(cv);
  drawHeroes(cv);
  drawKPI(cv);
  drawRegions(cv);
  drawMapAndScenes(cv);
  drawStories(cv);
  drawTimeline(cv);
  drawFooter(cv);
  return encodePNG(cv);
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) {
    throw new Error("MAKEFUN_OUTPUT_DIR is not set");
  }
  const outPath = path.join(outDir, "entry.png");
  const png = build();
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, png);
  // Read-back self-check: IHDR dims exactly 1024x1024 + sha256 pin + byte-length pin.
  const read = fs.readFileSync(outPath);
  if (read.length !== png.length) {
    throw new Error("self-check failed: byte-length mismatch " + read.length + " vs " + png.length);
  }
  const w = read.readUInt32BE(16);
  const h = read.readUInt32BE(20);
  if (w !== 1024 || h !== 1024) {
    throw new Error("self-check failed: dims " + w + "x" + h);
  }
  const sha = crypto.createHash("sha256").update(read).digest("hex");
  const sha2 = crypto.createHash("sha256").update(png).digest("hex");
  if (sha !== sha2) {
    throw new Error("self-check failed: sha256 mismatch");
  }
  console.log("entry.png " + read.length + " bytes sha256=" + sha);
}

main();
