import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { translate } from "@/lib/i18n";
import { FIL } from "@/lib/i18n/fil";

const SRC = join(import.meta.dirname, "..", "src");
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const path = join(dir, f);
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(f) ? [path] : [];
  });
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("Filipino translations", () => {
  it("translate() uses Filipino, fills placeholders and falls back to English", () => {
    assert.equal(translate("Say hi to {name}", { name: "Witty Fox" }, "fil"), "Mag-hi kay Witty Fox");
    assert.equal(translate("Say hi to {name}", { name: "Witty Fox" }, "en"), "Say hi to Witty Fox");
    assert.equal(translate("Some text nobody translated", undefined, "fil"), "Some text nobody translated");
  });

  it("keeps the same {placeholders} in every translation", () => {
    for (const [en, fil] of Object.entries(FIL)) assert.deepEqual(placeholders(fil), placeholders(en), en);
  });

  it("has a Filipino version of every t(\"...\") / translate(\"...\") text in the app", () => {
    const missing: string[] = [];
    // lib/i18n itself only has usage examples in comments.
    for (const file of files(SRC).filter((f) => !f.includes(join("lib", "i18n")))) {
      for (const m of readFileSync(file, "utf8").matchAll(/\b(?:t|translate)\(\s*"((?:[^"\\]|\\.)*)"/g)) {
        const key = JSON.parse(`"${m[1]}"`) as string;
        if (!(key in FIL)) missing.push(`${file.slice(SRC.length + 1)}: ${key}`);
      }
    }
    assert.deepEqual(missing, []);
  });
});
