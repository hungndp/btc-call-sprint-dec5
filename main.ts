// Rapid BTC Call Sprint — writes one 152-char BTC price call to $MAKEFUN_OUTPUT_DIR/entry.txt.
// Deterministic: no network, no clock, no randomness. Runs on Node 22.18+ (type stripping).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The call: one sentence, 152 chars. Target 21:00 WIB (= 14:00 UTC), 5 Dec 2026.
const CALL =
  "BTC $43,500 at 21:00 WIB, 5 Dec: the $59,466-to-$44,722 slide (-25%) broke $46,000 with no bounce, shelf $43,000-$44,000; wrong if BTC reclaims $46,000.";

const GATE_MIN = 1;
const GATE_MAX = 160;
const CALLED_PRICE = 43500;
const SHELF_LOW = 43000;
const SHELF_HIGH = 44000;

function fail(message: string): never {
  throw new Error(`entry gate failed: ${message}`);
}

function checkCall(text: string): void {
  if (text.length < GATE_MIN || text.length > GATE_MAX) {
    fail(`length ${text.length} outside ${GATE_MIN}-${GATE_MAX}`);
  }
  if (text.trim().length === 0) fail("blank entry");
  if (text.includes("\n")) fail("must be a single line");
  if (!text.includes("$43,500")) fail("missing called price $43,500");
  if (!text.includes("21:00") || !text.includes("5 Dec")) {
    fail("missing target time/date");
  }
  if (!text.includes("$43,000-$44,000")) fail("missing shelf range");
  if (!(SHELF_LOW <= CALLED_PRICE && CALLED_PRICE <= SHELF_HIGH)) {
    fail("called price outside shelf");
  }
  if (!text.includes("wrong if BTC reclaims $46,000")) {
    fail("missing invalidation");
  }
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function main(): void {
  checkCall(CALL);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, CALL, "utf8");
  const back = readFileSync(outPath, "utf8");
  if (back !== CALL) fail("read-back mismatch");
  console.log(
    `wrote entry.txt: ${CALL.length} chars, ${wordCount(CALL)} words, called price $43,500, shelf $43000-$44000, invalidation $46,000`,
  );
}

main();
