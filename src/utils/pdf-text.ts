import zlib from 'node:zlib';

/**
 * pdf-text.ts — ডাউনলোড হওয়া PDF receipt-এর ভেতরের লেখা বের করার helper।
 *
 * SauceDemo-এর "Generate PDF order" button যে file দেয় তাতে text গুলো
 * Flate (zlib) দিয়ে compress করা stream-এর ভেতরে, আর সেখানে hex string
 * হিসেবে লেখা — যেমন `[<537761> 10 <67>] TJ` মানে "Swag". তাই দুই ধাপ লাগে:
 * প্রথমে stream decompress, তারপর TJ/Tj operator-এর hex string decode.
 *
 * বাইরের কোনো PDF library ছাড়াই কাজ হয়, তাই project-এ extra dependency লাগে না।
 */

/** PDF buffer সত্যিই PDF কিনা — প্রথম বাইট গুলোতেই %PDF- থাকে। */
export function isPdf(buffer: Buffer): boolean {
  return buffer.subarray(0, 5).toString('latin1') === '%PDF-';
}

/** PDF-এর সব Flate stream খুলে একসাথে জোড়া দেয়। */
function inflateStreams(buffer: Buffer): string {
  const raw = buffer.toString('latin1');
  const parts: string[] = [];
  const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw)) !== null) {
    try {
      parts.push(zlib.inflateSync(Buffer.from(match[1], 'latin1')).toString('latin1'));
    } catch {
      // Compress করা নেই এমন stream — যেমন আছে তেমনই রাখা হয়
      parts.push(match[1]);
    }
  }
  return parts.join('\n');
}

/**
 * PDF থেকে পড়ার মতো text বের করে আনে।
 * TJ array আর Tj — দুই ধরনের text operator-ই handle করা হয়েছে।
 */
export function extractPdfText(buffer: Buffer): string {
  const content = inflateStreams(buffer);
  const chunks: string[] = [];

  // [<hex> <hex>] TJ — kerning সহ লেখা
  for (const m of content.matchAll(/\[([\s\S]*?)\]\s*TJ/g)) {
    const text = [...m[1].matchAll(/<([0-9A-Fa-f]+)>/g)]
      .map((h) => Buffer.from(h[1], 'hex').toString('latin1'))
      .join('');
    if (text.trim()) chunks.push(text);
  }

  // <hex> Tj — একক string
  for (const m of content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
    const text = Buffer.from(m[1], 'hex').toString('latin1');
    if (text.trim()) chunks.push(text);
  }

  // (plain) Tj — কিছু PDF writer hex ব্যবহার করে না
  for (const m of content.matchAll(/\(((?:\\.|[^()\\])*)\)\s*Tj/g)) {
    if (m[1].trim()) chunks.push(m[1]);
  }

  return chunks.join(' ');
}

/**
 * Receipt-এর text থেকে স্পেসগুলো স্বাভাবিক করে দেয়, যাতে
 * "$ | 29.99" এর মতো আলাদা টুকরো "$29.99" হিসেবে খুঁজে পাওয়া যায়।
 */
export function normalisePdfText(text: string): string {
  return text.replace(/\$\s+/g, '$').replace(/\s+/g, ' ').trim();
}
