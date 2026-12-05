// Rapid BTC Call Sprint — writes one 152-char BTC price call to $MAKEFUN_OUTPUT_DIR/entry.txt.
// Deterministic: no network, no clock, no randomness. Runs on Node 22.18+ (type stripping).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The call, built from two halves: the setup (price, target, evidence, shelf)
// and the punch (the falsifier). Concatenated, it is one sentence, 152 chars.
const SETUP =
  "BTC $43,500 at 21:00 WIB, 5 Dec: the $59,466-to-$44,722 slide (-25%) broke $46,000 with no bounce, shelf $43,000-$44,000; ";
const PUNCH = "wrong if BTC reclaims $46,000.";
const CALL = SETUP + PUNCH;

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

// The shelf as it appears in the call text, e.g. "$43,000-$44,000".
function shelfRange(): string {
  return `$${CONFIG.shelfLow.toLocaleString("en-US")}-$${CONFIG.shelfHigh.toLocaleString("en-US")}`;
}

// True when a price sits inside the named shelf (inclusive on both ends).
function isInShelf(price: number): boolean {
  return CONFIG.shelfLow <= price && price <= CONFIG.shelfHigh;
}

function fail(message: string): never {
  throw new Error(`entry gate failed: ${message}`);
}

// Formats a whole-dollar amount the way the call prints it, e.g. 46000 -> "$46,000".
function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

// The falsifier sentence the call must carry: reclaiming this level kills it.
function invalidationSentence(): string {
  return `wrong if BTC reclaims ${formatUsd(CONFIG.invalidationLevel)}`;
}

function checkCall(text: string): void {
  if (CONFIG.shelfLow >= CONFIG.shelfHigh) {
    fail(`shelf inverted: low $${CONFIG.shelfLow} not below high $${CONFIG.shelfHigh}`);
  }
  if (CONFIG.invalidationLevel <= CONFIG.shelfHigh) {
    fail(`invalidation $${CONFIG.invalidationLevel} must sit above shelf high $${CONFIG.shelfHigh} — a reclaim inside the shelf falsifies nothing`);
  }
  if (!text.endsWith(PUNCH)) {
    fail("call must end with the invalidation punch");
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
  if (!text.includes(shelfRange())) fail(`missing shelf range ${shelfRange()}`);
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
    `wrote entry.txt: ${CALL.length} chars, ${wordCount(CALL)} words, called price ${formatUsd(CONFIG.calledPrice)}, shelf ${formatUsd(CONFIG.shelfLow)}-${formatUsd(CONFIG.shelfHigh)}, invalidation ${formatUsd(CONFIG.invalidationLevel)}`,
  );
}

main();
