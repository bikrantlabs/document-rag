export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/-\n(?=\w)/g, "") // re-join hyphenated words
    .replace(/(?<!\n)\n(?!\n)/g, " ") // single newline -> space
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n") // collapse extra blank lines
    .trim();
}
