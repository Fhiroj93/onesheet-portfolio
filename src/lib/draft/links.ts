import { newId } from "./empty";
import type { ContactLink } from "./types";

/** Names for the addresses people put on a portfolio, so nobody has to type "LinkedIn" by hand. */
const PLACES: [RegExp, string][] = [
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)gitlab\.com$/, "GitLab"],
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)behance\.net$/, "Behance"],
  [/(^|\.)dribbble\.com$/, "Dribbble"],
  [/(^|\.)medium\.com$/, "Medium"],
  [/(^|\.)dev\.to$/, "DEV"],
  [/(^|\.)kaggle\.com$/, "Kaggle"],
  [/(^|\.)leetcode\.com$/, "LeetCode"],
  [/(^|\.)hackerrank\.com$/, "HackerRank"],
  [/(^|\.)codeforces\.com$/, "Codeforces"],
  [/(^|\.)stackoverflow\.com$/, "Stack Overflow"],
  [/(^|\.)(?:youtube\.com|youtu\.be)$/, "YouTube"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(?:twitter|x)\.com$/, "X"],
  [/(^|\.)figma\.com$/, "Figma"],
  [/(^|\.)notion\.(?:so|site)$/, "Notion"],
];

/** Adds "https://" to an address that was typed without it. */
export const withScheme = (address: string) => (/^[a-z][a-z\d+.-]*:/i.test(address.trim()) ? address.trim() : `https://${address.trim()}`);

export function placeOf(address: string): string | undefined {
  try {
    const { hostname } = new URL(withScheme(address));
    return PLACES.find(([host]) => host.test(hostname))?.[1] ?? (hostname.includes(".") ? hostname.replace(/^www\./, "") : undefined);
  } catch {
    return undefined;
  }
}

export function contactLink(address: string): ContactLink | null {
  const url = address.replace(/[.,;]+$/, "");
  const label = placeOf(url);
  return label ? { id: newId(), label, url: withScheme(url) } : null;
}
