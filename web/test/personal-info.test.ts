import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { personalInfoIn } from "@/lib/personal-info";

describe("personal info warning", () => {
  it("spots phone numbers, emails, socials and addresses", () => {
    const cases: [string, string][] = [
      ["call me 0917 123 4567", "phone"],
      ["+63 (2) 8123-4567", "phone"],
      ["my email is jo.doe@gmail.com", "email"],
      ["add me on ig", "social"],
      ["ig: cool.cat_22", "social"],
      ["@juan_dela", "social"],
      ["I live at 12 Rizal street", "address"],
      ["brgy san jose", "address"],
    ];
    for (const [text, kind] of cases) assert.equal(personalInfoIn(text), kind, text);
  });

  it("stays quiet for everyday messages", () => {
    for (const text of ["I was born in 2003", "it's 3-2 now", "I have 2 cats", "email me later", "the score was 100-90", "fb lol"]) {
      assert.equal(personalInfoIn(text), null, text);
    }
  });
});
