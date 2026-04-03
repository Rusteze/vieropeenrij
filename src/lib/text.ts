import taalPolicy from "../../data/taal-policy.json";

const BELGIAN_TO_NL = taalPolicy.belgianToNl as Record<string, string>;

export function normalizeResponse(input: string): string {
  const normalized = input
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .slice(0, 50);
  return BELGIAN_TO_NL[normalized] ?? normalized;
}

export function isValidResponse(input: string): boolean {
  const normalized = normalizeResponse(input);
  return normalized.length > 0 && normalized.length <= 50;
}
