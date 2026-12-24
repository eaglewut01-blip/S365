// A signature is kept as the pen strokes themselves ("M x y L x y ..." on a
// 600 x 260 sheet), not as a picture: it is a few kilobytes and stays sharp.
export const SIGNATURE_WIDTH = 600;
export const SIGNATURE_HEIGHT = 260;
export const SIGNATURE_MAX_LENGTH = 20000;

export function isSignature(value: string | null | undefined): value is string {
  return typeof value === "string" && value.length >= 30 && value.length <= SIGNATURE_MAX_LENGTH && /^[ML0-9 ]+$/.test(value);
}

// Only new PT confirmations need a drawn line. Keep old receipts readable.
// A pen lift never adds distance, even if the next dot is far away.
export function hasSignatureInk(path: string): boolean {
  if (!isSignature(path) || !path.startsWith("M")) return false;
  const token = /([ML])(\d{1,3}) (\d{1,3})/y;
  let x = 0, y = 0, length = 0, segments = 0, longest = 0, stroke = 0;
  while (token.lastIndex < path.length) {
    const match = token.exec(path);
    if (!match) return false;
    const nx = Number(match[2]), ny = Number(match[3]);
    if (nx > SIGNATURE_WIDTH || ny > SIGNATURE_HEIGHT) return false;
    if (match[1] === "M") {
      stroke = 0;
    } else {
      const distance = Math.hypot(nx - x, ny - y);
      if (distance >= 1) segments++;
      length += distance;
      stroke += distance;
      longest = Math.max(longest, stroke);
    }
    x = nx;
    y = ny;
  }
  return segments >= 3 && length >= 65 && longest >= 35;
}
