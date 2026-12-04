function cleanText(str) {
  return str
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[…·\s.,!?;:，。！？；：、""''"']/g, '')
    .trim();
}

export function matchChineseMeaning(userInput, targetMeaning) {
  const input = cleanText(userInput || '');
  if (!input) return false;

  const segments = targetMeaning
    .split(/[；;，,、/]/)
    .map((s) => cleanText(s))
    .filter(Boolean);

  for (const seg of segments) {
    if (!seg) continue;
    if (input === seg) return true;
    if (input.length >= 2 && seg.includes(input)) return true;
    if (seg.length >= 2 && input.includes(seg)) return true;
  }

  return false;
}
