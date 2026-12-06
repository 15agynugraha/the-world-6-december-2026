// "The World — Sunday 6 December 2026": one-day world news front page.
// Drawn entirely in code for make.fun bounty news-image-20261206 (news-image daily).
// Draws a 1024x1024 PNG entirely in code (Node 22, standard library only).
// No network, deterministic: two runs write byte-identical files.

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

// ---------- palette ----------
const PAPER: [number, number, number] = [245, 239, 227];
const INK: [number, number, number] = [24, 34, 51];
const MUTED: [number, number, number] = [86, 97, 114];
const NAVY: [number, number, number] = [22, 40, 63];
const RED: [number, number, number] = [200, 16, 46];
const CREAM: [number, number, number] = [245, 239, 227];
const TEAL: [number, number, number] = [14, 108, 106];
const AMBER: [number, number, number] = [158, 90, 0];
const PLUM: [number, number, number] = [110, 44, 124];
const GREEN: [number, number, number] = [36, 100, 58];
const STEEL: [number, number, number] = [70, 90, 120];

function put(x: number, y: number, c: [number, number, number], a: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 3;
  const b = a >= 1 ? 1 : a;
  px[i] = Math.round(px[i] * (1 - b) + c[0] * b);
  px[i + 1] = Math.round(px[i + 1] * (1 - b) + c[1] * b);
  px[i + 2] = Math.round(px[i + 2] * (1 - b) + c[2] * b);
}

function rect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy++)
    for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) put(xx, yy, c, 1);
}

function frame(x: number, y: number, w: number, h: number, t: number, c: [number, number, number]): void {
  rect(x, y, w, t, c);
  rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c);
  rect(x + w - t, y, t, h, c);
}

// ---------- 5x7 glyph shapes (rows top to bottom) ----------
const GLYPHS: Record<string, string[]> = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','11110','10000','10000','10000','11111'],
  F: ['11111','10000','11110','10000','10000','10000','10000'],
  G: ['01111','10000','10000','10011','10001','10001','01111'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  J: ['00001','00001','00001','00001','10001','10001','01110'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','11011','10001'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00110','01000','10000','11111'],
  '3': ['11111','00010','00100','00010','00001','10001','01110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','11110','00001','00001','10001','01110'],
  '6': ['00110','01000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00010','01100'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  '.': ['00000','00000','00000','00000','00000','01100','01100'],
  ',': ['00000','00000','00000','00000','00110','00100','01000'],
  ':': ['00000','01100','01100','00000','01100','01100','00000'],
  ';': ['00000','01100','01100','00000','01100','00100','01000'],
  "'": ['00100','00100','01000','00000','00000','00000','00000'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '/': ['00001','00010','00010','00100','01000','01000','10000'],
  '·': ['00000','00000','00000','01100','00000','00000','00000'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
};

const ADVANCE = 6; // 5 glyph columns + 1 column gap, in glyph units

// Bilinear-smoothed glyph rendering: each glyph pixel becomes an s x s block
// with soft edges, so text stays clean when the judge scales the image down.
function drawText(text: string, x: number, y: number, s: number, color: [number, number, number]): void {
  let cx = x;
  for (const ch of text) {
    const g = GLYPHS[ch] ?? GLYPHS[' '];
    for (let oy = 0; oy < 7 * s; oy++) {
      const gy = (oy + 0.5) / s - 0.5;
      const j0 = Math.floor(gy), j1 = Math.min(6, Math.max(0, j0 + 1));
      const fy = Math.min(1, Math.max(0, gy - j0));
      const ja = Math.min(6, Math.max(0, j0)), jb = j1;
      for (let ox = 0; ox < 5 * s; ox++) {
        const gx = (ox + 0.5) / s - 0.5;
        const i0 = Math.floor(gx);
        const ia = Math.min(4, Math.max(0, i0)), ib = Math.min(4, Math.max(0, i0 + 1));
        const fx = Math.min(1, Math.max(0, gx - i0));
        const va = g[ja].charCodeAt(ia) === 48 ? 0 : 1;
        const vb = g[ja].charCodeAt(ib) === 48 ? 0 : 1;
        const vc = g[jb].charCodeAt(ia) === 48 ? 0 : 1;
        const vd = g[jb].charCodeAt(ib) === 48 ? 0 : 1;
        const a = (va * (1 - fx) + vb * fx) * (1 - fy) + (vc * (1 - fx) + vd * fx) * fy;
        if (a > 0.04) put(cx + ox, y + oy, color, a);
      }
    }
    cx += ADVANCE * s;
  }
}

function textWidth(text: string, s: number): number {
  return text.length * ADVANCE * s - s; // last glyph keeps no trailing gap
}

function drawCentered(text: string, cx: number, y: number, s: number, color: [number, number, number]): void {
  drawText(text, Math.round(cx - textWidth(text, s) / 2), y, s, color);
}

function drawRight(text: string, rx: number, y: number, s: number, color: [number, number, number]): void {
  drawText(text, rx - textWidth(text, s), y, s, color);
}

// ---------- story data: events of 5-6 December 2026, from wire reports ----------
interface Story {
  tag: string;
  color: [number, number, number];
  head: string[];
  detail: string[];
}

const stories: Story[] = [
  { tag: 'IRAN - USA', color: RED, head: ['WAR TALK', 'STILL DANGEROUS'], detail: ['TEHRAN AT DOHA FORUM:', 'TRUST MUST COME FIRST'] },
  { tag: 'SAUDI ARABIA', color: GREEN, head: ['MISSILE HITS', 'SAUDI PORT'], detail: ['HOUTHI HIT FARASAN PIER;', 'COALITION BOMBS SANAA'] },
  { tag: 'PAKISTAN', color: TEAL, head: ['8 KILLED AT', 'REKO DIQ MINE'], detail: ['MILITANT RAID ON CAMP;', 'BARRICK SUSPENDS WORK'] },
  { tag: 'CHINA', color: AMBER, head: ['TUNNEL FIRE', 'KILLS 26 IN CHINA'], detail: ['FUJIAN EXPRESSWAY;', 'FIVE HELD BY POLICE'] },
  { tag: 'UKRAINE', color: STEEL, head: ['RUSSIA POUNDS', 'UKRAINE GRID'], detail: ['40+ STRIKES IN 3 DAYS;', 'KREMLIN BALKS AT TALKS'] },
  { tag: 'GAMBIA', color: PLUM, head: ['GAMBIA COUNTS', 'ITS VOTES'], detail: ['BARROW LEADS EARLY', 'COUNT; NO RUN-OFF'] },
  { tag: 'NIGERIA', color: RED, head: ['PLATEAU TOLL', 'RISES TO 80'], detail: ['DEATH TOLL UP AS', 'OFFICIALS SPEAK OUT'] },
  { tag: 'UNITED STATES', color: NAVY, head: ['F-16 DOWN,', 'PILOT SAFE'], detail: ['DRONE BOAT RESCUE NEAR', 'STRAIT OF HORMUZ'] },
];

// ---------- layout ----------
rect(0, 0, W, H, PAPER);

// masthead band
rect(0, 0, W, 118, NAVY);
rect(0, 118, W, 6, RED);
drawText('THE WORLD', 44, 34, 7, CREAM);
drawRight('SUNDAY', 980, 30, 3, CREAM);
drawRight('6 DECEMBER 2026', 980, 66, 3, CREAM);

// story grid: 2 columns x 4 rows
const margin = 36;
const gutter = 14;
const gridTop = 148;
const gridBottom = 946;
const cardW = Math.floor((W - margin * 2 - gutter) / 2);
const cardH = Math.floor((gridBottom - gridTop - gutter * 3) / 4);

stories.forEach((story, idx) => {
  const col = idx % 2;
  const row = Math.floor(idx / 2);
  const x = margin + col * (cardW + gutter);
  const y = gridTop + row * (cardH + gutter);

  rect(x, y, cardW, cardH, [255, 252, 246]);
  frame(x, y, cardW, cardH, 2, [214, 205, 189]);
  rect(x, y, 7, cardH, story.color);

  // region tag chip
  const tagY = y + 18;
  const tagW = textWidth(story.tag, 2) + 16;
  rect(x + 22, tagY, tagW, 22, story.color);
  drawText(story.tag, x + 30, tagY + 5, 2, CREAM);

  // headline
  drawText(story.head[0], x + 22, y + 56, 4, INK);
  drawText(story.head[1], x + 22, y + 56 + 7 * 4 + 4, 4, INK);

  // rule + detail
  const ruleY = y + 56 + (7 * 4 + 4) + 7 * 4 + 6;
  rect(x + 22, ruleY, cardW - 44, 2, [214, 205, 189]);
  drawText(story.detail[0], x + 22, ruleY + 12, 3, MUTED);
  drawText(story.detail[1], x + 22, ruleY + 12 + 7 * 3 + 4, 3, MUTED);
});

// bottom bar: Doha Forum context line
rect(0, 966, W, 58, NAVY);
drawCentered('DOHA FORUM · 6,750 DELEGATES · 126 NATIONS', W / 2, 983, 3, CREAM);

// ---------- encode PNG ----------
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0; // filter: none
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
}

function crc32(buf: Buffer): number {
  let table = CRC_TABLE;
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type: truecolor
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, 'entry.png');
writeFileSync(outFile, png, { mode: 0o644 });
console.log(`wrote ${outFile}: ${png.length} bytes, ${W}x${H}`);
