// Generates build/icon.png (512x512) with no dependencies, so the binary
// icon does not need to be committed. Draws a glowing planet with a ring.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const S = 1024;
const rgba = Buffer.alloc(S * S * 4);
for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const dx = (x - S / 2) / (S / 2);
    const dy = (y - S / 2) / (S / 2);
    const d = Math.sqrt(dx * dx + dy * dy);
    // deep space background with radial glow
    let r = 10 + Math.max(0, 40 * (1 - d));
    let g = 12 + Math.max(0, 30 * (1 - d));
    let b = 38 + Math.max(0, 70 * (1 - d));
    // planet sphere
    const pd = Math.sqrt(dx * dx + dy * dy);
    if (pd < 0.52) {
      const shade = 0.55 + 0.45 * Math.max(0, -dx * 0.7 - dy * 0.7 + 0.4);
      r = 90 * shade + 40; g = 120 * shade + 30; b = 235 * shade;
    }
    // tilted ring
    const ry = dy * 2.6 + dx * 0.55;
    const ring = Math.abs(Math.sqrt(dx * dx + ry * ry) - 0.78);
    if (ring < 0.045 && !(pd < 0.52 && dy < 0)) { r = 245; g = 200; b = 90; }
    // stars
    if (((x * 73856093) ^ (y * 19349663)) % 997 < 2 && pd >= 0.55) { r = g = b = 230; }
    rgba[i] = Math.min(255, r); rgba[i + 1] = Math.min(255, g);
    rgba[i + 2] = Math.min(255, b); rgba[i + 3] = 255;
  }
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crcTable = chunk.table || (chunk.table = Array.from({ length: 256 }, (_, n) => {
    let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0;
  }));
  let crc = 0xffffffff;
  for (const byte of body) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  const crcBuf = Buffer.alloc(4); crcBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([len, body, crcBuf]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const raw = Buffer.alloc(S * (S * 4 + 1));
for (let y = 0; y < S; y++) rgba.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4);
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(raw)),
  chunk("IEND", Buffer.alloc(0)),
]);
fs.mkdirSync(path.join(__dirname, "..", "build"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "..", "build", "icon.png"), png);
console.log("build/icon.png written", png.length, "bytes");
