// EMBER POST hand-in program.
//
// Node 22, standard library only. It copies this repository's game/ and
// screenshots/ folders into the output directory and writes dossier.json
// there with the vendored make.fun library, which is the summary the judge
// reads. In the grader the output directory is /output; locally, point
// MAKEFUN_OUTPUT_DIR at a scratch folder instead:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game itself is plain static files: game/index.html plays offline in a
// desktop browser with no network request and no build step.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const repoDir = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps the scorer applies, mirrored here so a local run refuses exactly
// what the grader would refuse: at most 4 screenshots of 256 KiB each,
// at most 993 entries under game/, 48 MiB of game files in total, and
// no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyInto(sourceName: string): void {
  const from = join(repoDir, sourceName);
  const to = join(outputDir, sourceName);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) {
    cpSync(from, to, { recursive: true });
  }
}

// A quick sanity pass before handing in, so a missing page or screenshot
// fails here with a plain message instead of deep inside the dossier build.
// This only reads directory listings; buildDossier remains the authority.
import { readdirSync, statSync } from "node:fs";

function listNames(folder: string): string[] {
  try {
    return readdirSync(join(repoDir, folder)).sort();
  } catch {
    return [];
  }
}

function checkEntryShape(): string[] {
  const problems: string[] = [];
  const gameFiles = listNames("game");
  if (!gameFiles.includes("index.html")) {
    problems.push("game/index.html is missing (the page a browser opens)");
  }
  const shots = listNames("screenshots").filter((name) => !name.startsWith("."));
  if (shots.length < 3 || shots.length > 4) {
    problems.push("screenshots/ holds " + shots.length + " files (the entry needs 3 or 4)");
  }
  for (const name of shots) {
    if (!/\.(png|jpe?g)$/i.test(name)) {
      problems.push("screenshots/" + name + " is not a PNG or JPEG");
      continue;
    }
    const bytes = statSync(join(repoDir, "screenshots", name)).size;
    if (bytes > 262144) {
      problems.push("screenshots/" + name + " is " + bytes + " bytes (max 262144)");
    }
  }
  return problems;
}

function handIn(): void {
  const problems = checkEntryShape();
  if (problems.length > 0) {
    for (const problem of problems) console.error("main.ts: " + problem);
    process.exitCode = 1;
    return;
  }
  mkdirSync(outputDir, { recursive: true });
  copyInto("game");
  copyInto("screenshots");

  try {
    const dossier = buildDossier(outputDir, caps);
    writeFileSync(join(outputDir, "dossier.json"), dossier);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // The grader keeps a run's output from the entrant, so this message is
    // for the local run: it names the first cap or rule the entry breaks.
    console.error("main.ts: no dossier.json written: " + err.message);
    console.error("Fix the entry, then run again with MAKEFUN_OUTPUT_DIR set.");
    process.exitCode = 1;
  }
}

handIn();
