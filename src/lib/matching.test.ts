import { describe, expect, it } from "vitest";
import { findTopMatch } from "@/lib/matching";

describe("findTopMatch", () => {
  it("geeft exacte rank terug bij gelijke normalisatie", () => {
    const top = [{ word: "appel" }, { word: "peer" }];
    expect(findTopMatch("Appel", top)).toEqual({
      rank: 1,
      isFuzzy: false,
      matchedWord: "appel",
    });
  });

  it("geeft null terug bij lege top", () => {
    expect(findTopMatch("test", [])).toEqual({
      rank: null,
      isFuzzy: false,
      matchedWord: null,
    });
  });

  it("accepteert kleine typo binnen drempel", () => {
    const top = [{ word: "fiets" }];
    const r = findTopMatch("fietz", top);
    expect(r.rank).toBe(1);
    expect(r.isFuzzy).toBe(true);
    expect(r.matchedWord).toBe("fiets");
  });

  it("weigert match als afstand te groot is", () => {
    const top = [{ word: "compleet" }];
    const r = findTopMatch("xyz", top);
    expect(r.rank).toBeNull();
    expect(r.isFuzzy).toBe(false);
  });
});
