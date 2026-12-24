"use client";

import { useTheme } from "@/lib/theme";

/** Turns the page over: a light side and a dark side. The new side is rolled on from the left. */
export function ThemeFlip() {
  const { theme, setTheme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const roll = () =>
    document.documentElement.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 620, easing: "cubic-bezier(0.6, 0, 0.25, 1)", pseudoElement: "::view-transition-new(root)" });
  return (
    <button type="button" className="flip" onClick={() => setTheme(next, roll)} aria-label={`Switch to the ${next} side`} title={`Switch to the ${next} side`}>
      <i aria-hidden="true" />
    </button>
  );
}
