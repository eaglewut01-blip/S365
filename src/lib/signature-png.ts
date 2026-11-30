import { deflateSync } from "node:zlib";
import { SIGNATURE_HEIGHT, SIGNATURE_WIDTH, isSignature } from "@/lib/signature";

// Draws a stored signature (pen strokes) into a small PNG with dark ink on a
// clear background, for places that need a picture, such as an Excel file.
// Server only: no canvas is needed, the pixels are set here and compressed
// with zlib, which is all a PNG is.
export const SIGNATURE_PNG_WIDTH = 240;
export const SIGNATURE_PNG_HEIGHT = Math.round((SIGNATURE_HEIGHT / SIGNATURE_WIDTH) * SIGNATURE_PNG_WIDTH);

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Buffer): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

export function signaturePng(path: string | null | undefined): Buffer | null {
  if (!isSignature(path)) return null;
  const w = SIGNATURE_PNG_WIDTH;
  const h = SIGNATURE_PNG_HEIGHT;
  const scale = w / SIGNATURE_WIDTH;
  const alpha = new Uint8Array(w * h);
  const radius = 1.3;

  const dot = (x: number, y: number) => {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const px = Math.round(x) + dx;
        const py = Math.round(y) + dy;
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const d = Math.hypot(px - x, py - y);
        const a = Math.max(0, Math.min(1, radius + 0.5 - d)) * 255;
        if (a > alpha[py * w + px]) alpha[py * w + px] = a;
      }
    }
  };

  // "M x y L x y ..." -> strokes
  const tokens = path.trim().split(/(?=[ML])/);
  let last: [number, number] | null = null;
  for (const token of tokens) {
    const [cmd, ...nums] = token.trim().split(/[\s,]+/).filter(Boolean);
    const x = Number(cmd.slice(1) || nums.shift()) * scale;
    const y = Number(cmd.slice(1) ? nums[0] : nums.shift()) * scale;
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (cmd[0] === "M" || !last) {
      dot(x, y);
    } else {
      const steps = Math.max(1, Math.ceil(Math.hypot(x - last[0], y - last[1]) * 2));
      for (let i = 1; i <= steps; i++) dot(last[0] + ((x - last[0]) * i) / steps, last[1] + ((y - last[1]) * i) / steps);
    }
    last = [x, y];
  }

  // grey + alpha, 8 bits each; every row starts with filter type 0
  const raw = Buffer.alloc((w * 2 + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * 2 + 1);
    for (let x = 0; x < w; x++) {
      raw[row + 1 + x * 2] = 17;
      raw[row + 2 + x * 2] = alpha[y * w + x];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 4; // grey + alpha
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

// An imported signature is stored as a data URL already; give back its bytes.
export function dataUrlPng(image: string | null | undefined): Buffer | null {
  if (!image || !image.startsWith("data:image/png;base64,")) return null;
  return Buffer.from(image.slice("data:image/png;base64,".length), "base64");
}
