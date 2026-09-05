import { describe, expect, it } from "vitest";
import { englishTitleParts, looksSpanish, shortEnglishTitle, splitBilingual } from "./bilingual";

describe("splitBilingual", () => {
  it("splits English then Spanish on a blank line", () => {
    expect(splitBilingual("A noun is a name.\n\nUn noun es un nombre.")).toEqual({
      en: "A noun is a name.",
      es: "Un noun es un nombre.",
    });
  });

  it("keeps a single language as English only", () => {
    expect(splitBilingual("Work this on paper.")).toEqual({
      en: "Work this on paper.",
      es: null,
    });
  });

  it("splits a short option on slash when the right side is Spanish", () => {
    expect(splitBilingual("a name / un nombre")).toEqual({
      en: "a name",
      es: "un nombre",
    });
    expect(splitBilingual("five / cinco")).toEqual({
      en: "five",
      es: "cinco",
    });
  });

  it("does not split two English phrases on a slash", () => {
    expect(splitBilingual("hot coffee / big car")).toEqual({
      en: "hot coffee / big car",
      es: null,
    });
  });

  it("splits a single newline when the next line is Spanish", () => {
    expect(
      splitBilingual("Name it out loud. That’s a noun.\nNombralo en voz alta. Eso es un sustantivo."),
    ).toEqual({
      en: "Name it out loud. That’s a noun.",
      es: "Nombralo en voz alta. Eso es un sustantivo.",
    });
  });
});

describe("shortEnglishTitle", () => {
  it("pulls the English name out of a numbered bilingual title", () => {
    expect(shortEnglishTitle("1 · Nouns / Sustantivos — names you can say")).toBe("Nouns");
    expect(shortEnglishTitle("9 · You are / Vos sos")).toBe("You are");
  });
});

describe("englishTitleParts", () => {
  it("splits the English and Spanish names and drops the numbered rest", () => {
    expect(englishTitleParts("1 · Nouns / Sustantivos — names you can say")).toEqual({
      en: "Nouns",
      es: "Sustantivos",
    });
    expect(englishTitleParts("1 · The pieces / Las piezas")).toEqual({
      en: "The pieces",
      es: "Las piezas",
    });
    expect(englishTitleParts("18 · Was / Were — yesterday / ayer")).toEqual({
      en: "Was / Were",
      es: null,
    });
  });
});

describe("looksSpanish", () => {
  it("detects accents and common Spanish words", () => {
    expect(looksSpanish("¿Cuál es un noun?")).toBe(true);
    expect(looksSpanish("un nombre")).toBe(true);
    expect(looksSpanish("Sustantivos")).toBe(true);
    expect(looksSpanish("big car")).toBe(false);
  });
});
