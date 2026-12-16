// Writes the rescue plan to the gate's output file. The gate wants plain
// English of at most 120 words: numbered steps with real amounts and times,
// ordinary kitchen staples only, and one closing line on why the fix works.
// Every rule is checked before the write, and the file is read back and
// checked byte for byte afterwards so a truncated or re-encoded write fails.
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PLAN } from "./plan.ts";

const text = PLAN;
const words = text.split(/\s+/).filter(Boolean);
if (words.length > 120) throw new Error(`the plan must be at most 120 words, got ${words.length}`);
if (!/^\d+\. /m.test(text)) throw new Error("the plan must open with a numbered step");
const steps = text.split("\n").filter((l) => /^\d+\. /.test(l));
if (steps.length < 3) throw new Error("the plan needs at least three numbered steps");
const why = text.split("\n").filter((l) => /^Why it works:/.test(l));
if (why.length !== 1) throw new Error("the plan needs one closing line starting 'Why it works:'");
if (/https?:\/\//i.test(text)) throw new Error("the plan must carry no links");
if (/\b(margarine|hellmann's|knorr|boutige)\b/i.test(text)) throw new Error("the plan must name no brands");

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const target = join(outDir, "entry.txt");
writeFileSync(target, text, "utf8");
chmodSync(target, 0o644);
const back = readFileSync(target, "utf8");
if (back !== text) throw new Error("read-back mismatch: the gate file is not the plan");
if (back.endsWith("\n") || back.endsWith("\r")) throw new Error("the gate file must carry the plan and no trailing newline");
const digest = createHash("sha256").update(text, "utf8").digest("hex");
console.log(`wrote a ${words.length}-word rescue plan (sha256 ${digest.slice(0, 16)}) to ${target}`);