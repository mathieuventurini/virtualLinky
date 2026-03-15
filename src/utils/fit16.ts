const ACCENT_REGEX = /[\u0300-\u036f]/g;

export const normalizeLinkyText = (text: string): string =>
  text
    .normalize('NFD')
    .replace(ACCENT_REGEX, '')
    .toUpperCase();

export const fit16 = (input: string): string => {
  const normalized = normalizeLinkyText(input ?? '');
  if (normalized.length >= 16) {
    return normalized.slice(0, 16);
  }

  return normalized.padEnd(16, ' ');
};

export const fitLines = (lines: [string, string, string]): [string, string, string] => [
  fit16(lines[0]),
  fit16(lines[1]),
  fit16(lines[2])
];
