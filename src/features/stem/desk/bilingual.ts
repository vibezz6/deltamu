/**
 * Split authored bilingual strings for the English desk.
 * Convention: English, then a blank line, then Spanish.
 * One-line options may use "English / español" when the right side is Spanish.
 */

export interface BilingualParts {
  en: string;
  es: string | null;
}

const SPANISH_WORD =
  /\b(el|la|los|las|un|una|es|son|cómo|cuál|qué|vos|tenés|acá|allá|aquí|nombre|hacer|adjetivo|verbo|sustantivo|inglés|español|comer|correr|cansado|oficio|maestro|baleada|carro|pulpería|cipote|cerca|lejos|primero|después|delante|muda|jota|pena|vergüenza|librería|biblioteca|ahorita|cinco|diez|cuatro|seis|nueve|lempira|él|ella|nosotros|ellos|ellas|tiene|tenemos|ayer|eran)\b/i;

export function looksSpanish(text: string): boolean {
  if (/[áéíóúñ¿¡]/i.test(text) || SPANISH_WORD.test(text)) return true;
  const tokens = text.toLowerCase().match(/[a-záéíóúñ]+/g) ?? [];
  return tokens.some((token) => {
    if (SPANISH_WORD.test(token)) return true;
    const stem = token.length > 4 && token.endsWith("s") ? token.slice(0, -1) : token;
    return stem !== token && SPANISH_WORD.test(stem);
  });
}

export function splitBilingual(text: string): BilingualParts {
  const trimmed = text.trim();
  if (!trimmed) return { en: "", es: null };

  const blocks = trimmed.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  if (blocks.length >= 2) {
    return { en: blocks[0], es: blocks.slice(1).join("\n\n") };
  }

  const lines = trimmed.split(/\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length >= 2) {
    const firstEs = lines.findIndex((line) => looksSpanish(line));
    if (firstEs > 0) {
      return {
        en: lines.slice(0, firstEs).join("\n"),
        es: lines.slice(firstEs).join("\n"),
      };
    }
  }

  const slash = trimmed.split(" / ");
  if (slash.length === 2 && looksSpanish(slash[1]) && slash[0].length < 90 && slash[1].length < 90) {
    return { en: slash[0].trim(), es: slash[1].trim() };
  }

  return { en: trimmed, es: null };
}

/** "1 · Nouns / Sustantivos — rest" → English name + Spanish name. */
export function englishTitleParts(title: string): { en: string; es: string | null } {
  const withoutNum = title.replace(/^\d+\s*·\s*/, "");
  const head = withoutNum.split(" — ")[0] ?? withoutNum;
  const slash = head.split(" / ");
  if (slash.length >= 2 && looksSpanish(slash.slice(1).join(" / "))) {
    return { en: slash[0].trim(), es: slash.slice(1).join(" / ").trim() };
  }
  return { en: head.trim() || title.trim(), es: null };
}

/** Desk header: "1 · Nouns / Sustantivos — rest" → "Nouns". */
export function shortEnglishTitle(title: string): string {
  return englishTitleParts(title).en;
}
