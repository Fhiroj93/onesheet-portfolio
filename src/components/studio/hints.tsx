import type { Hint } from "@/lib/draft/advice";

/** Friendly notes about what is missing. They never stop anybody. */
export function Hints({ hints }: { hints: Hint[] }) {
  if (!hints.length) return null;
  return (
    <ul className="hints">
      {hints.map((hint) => (
        <li key={hint.text}>{hint.text}</li>
      ))}
    </ul>
  );
}
