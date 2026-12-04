import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The crowd sim must be reproducible and run in Node, so its source may not
// touch unseeded randomness, wall clocks, timers or browser globals.
const SIM_DIR = fileURLToPath(new URL(".", import.meta.url));
const FORBIDDEN: RegExp[] = [
  /Math\.random/, /\bDate\.now\b/, /\bperformance\.now\b/, /\bnew Date\b/,
  /\bsetTimeout\b/, /\bsetInterval\b/, /\brequestAnimationFrame\b/,
  /\bwindow\b/, /\bdocument\b/, /\blocalStorage\b/,
];

// Comments may mention these words when explaining why they're banned.
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

const files = (readdirSync(SIM_DIR, { recursive: true }) as string[])
  .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));

describe("sim purity", () => {
  it("finds sim source files to check", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const f of files) {
    it(`${f} has no randomness, clocks, timers or browser globals`, () => {
      const code = stripComments(readFileSync(join(SIM_DIR, f), "utf8"));
      for (const re of FORBIDDEN) expect(code, `${f} matches ${re}`).not.toMatch(re);
    });
  }
});
