// EMBER POST — Dawn Mail Run
// Entry point for the make.fun "Make the best flight game" bounty.
// The playable game is the static file game/index.html (offline, no network).
// Running this file with Node 22.18+ verifies the submission layout.
import { existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const required = ["game/index.html", "screenshots", "LICENSE", "README.md"];
let ok = true;
for (const rel of required) {
  const p = join(root, rel);
  const present = existsSync(p);
  console.log(`${present ? "ok  " : "MISS"} ${rel}${present && statSync(p).isFile() ? ` (${statSync(p).size} bytes)` : ""}`);
  if (!present) ok = false;
}
console.log("EMBER POST — Dawn Mail Run: open game/index.html in a desktop browser to play.");
if (!ok) process.exit(1);
