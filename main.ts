// Rapid BTC Call Sprint — writes one 152-char BTC price call to $MAKEFUN_OUTPUT_DIR/entry.txt.
// Deterministic: no network, no clock, no randomness. Runs on Node 22.18+ (type stripping).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The call: one sentence, 152 chars. Target 21:00 WIB (= 14:00 UTC), 5 Dec 2026.
const CALL =
  "BTC $43,500 at 21:00 WIB, 5 Dec: the $59,466-to-$44,722 slide (-25%) broke $46,000 with no bounce, shelf $43,000-$44,000; wrong if BTC reclaims $46,000.";

// Gate + call parameters, grouped in one named block so the call's levels
// (gate window, called price, shelf, invalidation) live in a single place.
const CONFIG = {
  gateMin: 1,
  gateMax: 160,
  calledPrice: 43500,
  shelfLow: 43000,
  shelfHigh: 44000,
  invalidationLevel: 46000,
} as const;

// True when a price sits inside the named shelf (inclusive on both ends).
function isInShelf(price: number): boolean {
  return CONFIG.shelfLow <= price && price <= CONFIG.shelfHigh;
}

function fail(message: string): never {
  throw new Error(`entry gate failed: ${message}`);
}

// The falsifier sentence the call must carry: reclaiming this level kills it.
function invalidationSentence(): string {
  return `wrong if BTC reclaims $${CONFIG.invalidationLevel.toLocaleString("en-US")}`;
}

function checkCall(text: string): void {
  if (CONFIG.shelfLow >= CONFIG.shelfHigh) {
    fail(`shelf inverted: low $${CONFIG.shelfLow} not below high $${CONFIG.shelfHigh}`);
  }
  if (text.length < CONFIG.gateMin || text.length > CONFIG.gateMax) {
    fail(`length ${text.length} outside ${CONFIG.gateMin}-${CONFIG.gateMax}`);
  }
  if (text.trim().length === 0) fail("blank entry");
  if (text.includes("\n")) fail("must be a single line");
  if (!text.includes("$43,500")) fail("missing called price $43,500");
  if (!text.includes("21:00") || !text.includes("5 Dec")) {
    fail("missing target time/date");
  }
  if (!text.includes("$43,000-$44,000")) fail("missing shelf range");
  if (!isInShelf(CONFIG.calledPrice)) {
    fail("called price outside shelf");
  }
  if (!text.includes(invalidationSentence())) {
    fail("missing invalidation");
  }
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function main(): void {
  checkCall(CALL);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "output";
  if (outDir.trim().length === 0) {
    fail("MAKEFUN_OUTPUT_DIR is set but empty — refusing to write nowhere");
  }
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, CALL, "utf8");
  const back = readFileSync(outPath, "utf8");
  if (back !== CALL) fail("read-back mismatch");
  console.log(
    `wrote entry.txt: ${CALL.length} chars, ${wordCount(CALL)} words, called price $${CONFIG.calledPrice.toLocaleString("en-US")}, shelf $${CONFIG.shelfLow}-$${CONFIG.shelfHigh}, invalidation $${CONFIG.invalidationLevel.toLocaleString("en-US")}`,
  );
}

main();
