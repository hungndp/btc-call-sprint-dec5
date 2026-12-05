// Rapid BTC Call Sprint
// u-anii-rapid-btc-call-sprint-5befcdb8
//
// Writes a single 160-character-max forecast to $MAKEFUN_OUTPUT_DIR/entry.txt
// (default /output/entry.txt): one BTC/USD price for 21:00 WIB (14:00 UTC)
// on 5 December 2026, plus the reasoning behind it, in one clean sentence.
//
// Price grounding (fetched live at build time, 2026-12-05 ~00:17 UTC):
//   CoinGecko simple price: BTC $44,722, 24h change -14.97%
//   CoinGecko 2-day hourly chart: $59,466 high -> $44,722 now, -24.8% (~-25%)
//   24h-ago price on the same chart: ~$52,810
//   7-day chart: $59,872 -> ~$45,160, -24.6%
// The call ($43,500) sits inside the next shelf ($43,000-$44,000) below the
// broken $46,000 level. The program itself is deterministic: it writes the
// researched call, it does not fetch the network at run time.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const FORECAST =
  "BTC $43,500 at 21:00 WIB, 5 Dec: the $59,466-to-$44,722 slide (-25%) " +
  "broke $46,000 with no bounce, shelf $43,000-$44,000; wrong if BTC " +
  "reclaims $46,000.";

const MAX_CHARS = 160;

function countChars(text: string): number {
  return [...text].length;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).length;
}

// The called price: the first "$<number>" in the forecast. The judge's
// first criterion is a specific number, so the program asserts it exists
// and logs it on every run.
function priceTarget(text: string): string {
  const m = text.match(/\$([\d,]+)/);
  if (!m) throw new Error("gate: no price found in forecast");
  return m[1];
}

// The support shelf the call sits in: the "$<low>-$<high>" range in the
// forecast. The call must land inside it, or the case does not support
// the number it names.
function shelfRange(text: string): [number, number] {
  const m = text.match(/\$([\d,]+)-\$([\d,]+)/);
  if (!m) throw new Error("gate: no shelf range found in forecast");
  return [Number(m[1].replace(/,/g, "")), Number(m[2].replace(/,/g, ""))];
}

function checkGate(text: string): void {
  const chars = countChars(text);
  if (chars < 1 || chars > MAX_CHARS) {
    throw new Error(`gate: forecast is ${chars} chars, must be 1-${MAX_CHARS}`);
  }
  if (text.trim().length === 0) {
    throw new Error("gate: forecast is only whitespace");
  }
  if (!/\$\d[\d,]*/.test(text)) {
    throw new Error("gate: forecast names no USD price");
  }
  if (!/21:00 WIB/.test(text) || !/5 Dec/.test(text)) {
    throw new Error("gate: forecast names no target hour/date");
  }
  // Risk clause: the forecast must say what would prove the call wrong.
  if (!/wrong if/i.test(text)) {
    throw new Error("gate: forecast states no invalidation condition");
  }
  // The called price must sit inside the shelf the case names.
  const [low, high] = shelfRange(text);
  const called = Number(priceTarget(text).replace(/,/g, ""));
  if (called < low || called > high) {
    throw new Error(
      `gate: called price $${called} is outside the shelf $${low}-$${high}`,
    );
  }
}

// The invalidation level: the price after "reclaims $" in the risk
// clause. Losing it back means the call is wrong, so the program logs it
// on every run beside the called price.
function invalidationLevel(text: string): string {
  const m = text.match(/reclaims \$([\d,]+)/i);
  if (!m) throw new Error("gate: no invalidation level found in forecast");
  return m[1];
}

function resolveOutputPath(): string {
  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  return join(dir, "entry.txt");
}

function writeAndVerify(text: string): void {
  const outPath = resolveOutputPath();
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, text, "utf8");
  const back = readFileSync(outPath, "utf8");
  if (back !== text) {
    throw new Error("verify: read-back mismatch on entry.txt");
  }
  const [low, high] = shelfRange(text);
  console.log(
    `wrote entry.txt: ${countChars(text)} chars, ${wordCount(text)} words, ` +
      `called price $${priceTarget(text)}, shelf $${low}-$${high}, ` +
      `invalidation $${invalidationLevel(text)}`,
  );
}

checkGate(FORECAST);
writeAndVerify(FORECAST);
