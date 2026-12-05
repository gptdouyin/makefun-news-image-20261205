// news-image-20261205: "Sum up 5 December's world news in one image".
// Node standard library only. Draws a 1024x1024 newspaper front page that sums up
// Saturday 5 December 2026, using a built-in 5x7 bitmap font, and writes it to
// /output/entry.png (MAKEFUN_OUTPUT_DIR outside the grader). Fully deterministic:
// no network, no clock, no randomness, so both grader runs write identical bytes.
//
// Stories (all first reported on 5 Dec 2026; sources in README.md / dossier.json):
//  1. U.S. F-16 crashes near the Strait of Hormuz; pilot rescued; U.S. destroys a
//     second Iranian sea drone suspected of laying mines (U.S. Central Command).
//  2. Saudi Arabia escalates its military response to Houthi attacks; Red Sea
//     shipping on edge; tanker attacked near Fujairah.
//  3. Russian missile hits the Oasis shopping centre in Kyiv: 4 killed, 12 wounded.
//     MI6 chief: 600,000+ Russian troops killed, 1.6M total casualties.
//  4. China's Tianwen-2 samples near-Earth asteroid Kamo'oalewa (2016 HO3).
//  5. U.S. sheds 6,000 jobs in November; unemployment 4.0%; markets fall
//     (Dow -0.8%, S&P -1.5%, Nasdaq -2.4%); OECD: world growth 3.2% in 2026.
//  6. Ebola outbreak tops 12,500 cases, 6,166 deaths (Africa CDC).
//  7. Christine Lagarde elected chair of the World Economic Forum.
//  8. Also: Gambia votes with marbles; militants seize hostages at a Pakistan mine;
//     Congo-Rwanda fighting resumes hours after a Washington peace deal;
//     South Korea to get nuclear submarines after U.S. approval;
//     Germany passes a military service law.

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---- palette ----
const PAPER = [247, 243, 232];
const INK = [24, 24, 28];
const NAVY = [20, 38, 74];
const NAVY2 = [30, 58, 110];
const RED = [178, 34, 34];
const BLUE = [36, 90, 160];
const SKY = [140, 190, 225];
const SEA = [28, 80, 130];
const GOLD = [196, 148, 40];
const GREY = [110, 110, 105];
const LIGHT = [232, 228, 216];
const WHITE = [255, 255, 255];
const GREEN = [46, 125, 70];

// ---- 5x7 bitmap font ('#' = on). All text is upper-case on purpose. ----
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '..#..', '.#...'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '..#..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '$': ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '"': ['.#.#.', '.#.#.', '.....', '.....', '.....', '.....', '.....'],
  '>': ['#....', '.#...', '..#..', '...#.', '..#..', '.#...', '#....'],
  '<': ['....#', '...#.', '..#..', '.#...', '..#..', '...#.', '....#'],
};
const BLANK = ['.....', '.....', '.....', '.....', '.....', '.....', '.....'];

// ---- canvas ----
const img = new Uint8Array(W * H * 3);
function fill(c: number[]) {
  for (let i = 0; i < W * H; i++) {
    img[i * 3] = c[0]; img[i * 3 + 1] = c[1]; img[i * 3 + 2] = c[2];
  }
}
function px(x: number, y: number, c: number[]) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: number[]) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
function hline(x: number, y: number, w: number, c: number[]) { rect(x, y, w, 2, c); }
function circle(cx: number, cy: number, r: number, c: number[]) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
  }
}
function ring(cx: number, cy: number, r: number, t: number, c: number[]) {
  for (let y = -r - t; y <= r + t; y++) for (let x = -r - t; x <= r + t; x++) {
    const d = Math.sqrt(x * x + y * y);
    if (d >= r - t && d <= r + t) px(cx + x, cy + y, c);
  }
}
function tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: number[]) {
  const minX = Math.max(0, Math.min(x1, x2, x3));
  const maxX = Math.min(W - 1, Math.max(x1, x2, x3));
  const minY = Math.max(0, Math.min(y1, y2, y3));
  const maxY = Math.min(H - 1, Math.max(y1, y2, y3));
  const d = (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const a = ((x - x3) * (y2 - y3) - (x2 - x3) * (y - y3)) / d;
    const b = ((x1 - x3) * (y - y3) - (x - x3) * (y1 - y3)) / d;
    if (a >= 0 && b >= 0 && a + b <= 1) px(x, y, c);
  }
}

// ---- text ----
function textWidth(s: string, scale: number) { return s.length * 6 * scale - scale; }
function drawChar(ch: string, x: number, y: number, scale: number, c: number[]) {
  const g = FONT[ch] ?? BLANK;
  for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
    if (g[r][col] === '#') rect(x + col * scale, y + r * scale, scale, scale, c);
  }
}
function drawText(s: string, x: number, y: number, scale: number, c: number[]) {
  for (let i = 0; i < s.length; i++) drawChar(s[i], x + i * 6 * scale, y, scale, c);
}
function drawTextCentered(s: string, cx: number, y: number, scale: number, c: number[]) {
  drawText(s, Math.round(cx - textWidth(s, scale) / 2), y, scale, c);
}
// Wrap words to fit maxW pixels; returns lines (already upper-cased by caller).
function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (textWidth(t, scale) <= maxW || !cur) cur = t;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(s: string, x: number, y: number, maxW: number, scale: number, c: number[], lh?: number) {
  const lines = wrap(s.toUpperCase(), maxW, scale);
  const lineH = lh ?? 7 * scale + 4;
  lines.forEach((ln, i) => drawText(ln, x, y + i * lineH, scale, c));
  return y + lines.length * lineH;
}

// ---- PNG encode (RGB, filter 0) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(img.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- layout ----
fill(PAPER);
const M = 24; // margin

// Masthead
rect(0, 0, W, 118, NAVY);
rect(0, 118, W, 4, GOLD);
drawTextCentered('THE WORLD TODAY', W / 2, 18, 8, WHITE);
drawTextCentered('SATURDAY 5 DECEMBER 2026  -  THE DAY IN ONE IMAGE', W / 2, 88, 3, SKY);

// Lead story: the Gulf (left, wide)
const LX = M, LW = 636;
rect(LX, 140, LW, 330, WHITE);
rect(LX, 140, LW, 330, NAVY); // placeholder border overwritten below (kept thin via inner fill)
rect(LX + 2, 142, LW - 4, 326, WHITE);
drawText('LEAD STORY - THE GULF', LX + 18, 158, 2, RED);
drawText('JET DOWN IN', LX + 18, 186, 6, INK);
drawText('THE GULF', LX + 18, 232, 6, INK);
hline(LX + 18, 282, 220, RED);
let ly = drawPara('U.S. F-16 crashes near the Strait of Hormuz - pilot rescued by a drone boat off Oman.', LX + 18, 296, LW - 36, 3, INK, 26);
ly = drawPara('U.S. forces also destroyed a second Iranian sea drone suspected of laying mines in the strait.', LX + 18, ly + 10, LW - 36, 2, [60, 60, 60], 18);
// Little scene: sea, sun, jet
rect(LX + 18, 430, 300, 24, SEA);
rect(LX + 18, 430, 300, 4, SKY);
circle(LX + 290, 438, 8, GOLD);
tri(LX + 60, 426, LX + 96, 440, LX + 60, 448, INK); // jet nose/body
tri(LX + 96, 440, LX + 128, 434, LX + 128, 448, INK);
rect(LX + 330, 430, 286, 24, LIGHT);
drawText('STRAIT OF HORMUZ', LX + 340, 436, 2, NAVY);

// Right column: two stacked stories
const RX = 684, RW = 316;
rect(RX, 140, RW, 160, WHITE);
rect(RX + 2, 142, RW - 4, 156, WHITE);
drawText('RIYADH HITS BACK', RX + 14, 156, 3, RED);
drawPara('Saudi Arabia escalates its military response to Houthi attacks. Red Sea shipping faces renewed uncertainty; a tanker was attacked near Fujairah.', RX + 14, 186, RW - 28, 2, INK, 18);

rect(RX, 316, RW, 154, NAVY);
drawText('KYIV UNDER FIRE', RX + 14, 332, 3, WHITE);
const ky = drawPara('A Russian missile hits a Kyiv shopping centre: 4 killed, 12 wounded.', RX + 14, 362, RW - 28, 2, WHITE, 18);
drawPara('MI6 chief: 600,000+ Russian troops killed.', RX + 14, ky + 8, RW - 28, 2, GOLD, 18);

// Middle row: three panels
const MY = 492, MH = 248, MW = 312, GAP = 16;
function panel(x: number, kicker: string, kc: number[], headline: string, body: string) {
  rect(x, MY, MW, MH, WHITE);
  rect(x + 2, MY + 2, MW - 4, MH - 4, WHITE);
  drawText(kicker, x + 14, MY + 16, 2, kc);
  drawPara(headline, x + 14, MY + 40, MW - 28, 3, INK, 26);
  return x + 14;
}
panel(M, 'SPACE', BLUE, 'CHINA SAMPLES AN ASTEROID', '');
drawPara("Tianwen-2 samples asteroid Kamo'oalewa (2016 HO3) - the smallest body ever sampled.", M + 14, 600, MW - 28, 2, INK, 18);
circle(M + 60, 716, 16, [150, 150, 150]);
circle(M + 54, 710, 4, [110, 110, 110]);
circle(M + 68, 720, 3, [110, 110, 110]);
tri(M + 130, 716, M + 164, 706, M + 164, 726, NAVY);
drawText('KAMO\'OALEWA', M + 176, 710, 2, GREY);

panel(M + MW + GAP, 'ECONOMY', GREEN, 'JOBS MISS, MARKETS FALL', '');
const ec = drawPara('U.S. sheds 6,000 jobs in November; jobless rate 4.0%. OECD: world growth 3.2% in 2026.', M + MW + GAP + 14, 600, MW - 28, 2, INK, 18);
drawText('DOW -0.8%  S&P -1.5%', M + MW + GAP + 14, ec + 8, 2, RED);
drawText('NASDAQ -2.4%', M + MW + GAP + 14, ec + 30, 2, RED);

panel(M + 2 * (MW + GAP), 'HEALTH', RED, 'EBOLA PASSES 12,500', '');
const he = drawPara('Africa CDC: Ebola cases top 12,500, with 6,166 deaths.', M + 2 * (MW + GAP) + 14, 600, MW - 28, 2, INK, 18);
const he2 = drawPara('Containment holds in Nigeria and Kenya.', M + 2 * (MW + GAP) + 14, he + 6, MW - 28, 2, INK, 18);
drawText('U.S. MEASLES: 6,943 CASES', M + 2 * (MW + GAP) + 14, he2 + 8, 2, RED);

// Bottom row: WEF + also today
const BY = 758, BH = 182;
rect(M, BY, 420, BH, NAVY2);
drawText('LAGARDE TO LEAD WEF', M + 16, BY + 16, 3, WHITE);
drawPara('Christine Lagarde, outgoing ECB president, is elected chair of the World Economic Forum, starting around March 2027.', M + 16, BY + 52, 388, 2, WHITE, 18);
drawText('DAVOS 2027', M + 16, BY + 140, 2, GOLD);

rect(M + 436, BY, 540, BH, WHITE);
rect(M + 438, BY + 2, 536, BH - 4, WHITE);
drawText('ALSO TODAY', M + 452, BY + 16, 3, RED);
drawText('GAMBIA VOTES WITH MARBLES', M + 452, BY + 48, 2, INK);
drawText('HOSTAGES SEIZED AT PAKISTAN MINE', M + 452, BY + 74, 2, INK);
drawText('CONGO-RWANDA FIGHTING RESUMES', M + 452, BY + 100, 2, INK);
drawText('SOUTH KOREA TO GET NUCLEAR SUBS', M + 452, BY + 126, 2, INK);
drawText('GERMANY PASSES MILITARY SERVICE LAW', M + 452, BY + 152, 2, INK);

// Footer
hline(M, 956, W - 2 * M, GREY);
drawTextCentered('SOURCES: REUTERS - XINHUA - SCMP - BBC - AP', W / 2, 964, 2, GREY);
drawTextCentered('COMPILED FROM REPORTS OF 5 DECEMBER 2026', W / 2, 984, 2, GREY);

// ---- write output ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
console.error(`entry.png ${png.length} bytes, ${W}x${H}`);
